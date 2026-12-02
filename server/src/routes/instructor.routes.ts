import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireCourseAccess, requireRoles } from '../middleware/rbac.middleware.js';
import { dispatchNotification, emitGlobal } from '../services/realtime.service.js';
import { getCourseLiveChat, issueTypedCertificate, postCourseLiveChatMessage } from '../services/lms.service.js';

export const instructorRouter = Router();
instructorRouter.use(requireAuth, requireRoles('INSTRUCTOR', 'TEACHING_ASSISTANT', 'ADMIN'));

instructorRouter.get('/dashboard', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const whereCourse =
      req.user!.role === 'TEACHING_ASSISTANT'
        ? { teachingAssistants: { some: { userId } } }
        : { instructorId: userId };

    const [courses, pendingSubmissions, gradedSubmissions, liveSessions, reviews, quizzes, assignments, studentEnrollments, quizAttempts, completionCertificates] = await Promise.all([
      prisma.course.findMany({
        where: whereCourse,
        include: {
          category: true,
          instructor: { include: { profile: true } },
          sections: {
            include: { lessons: { include: { resources: true }, orderBy: { position: 'asc' } } },
            orderBy: { position: 'asc' },
          },
          _count: { select: { enrollments: true, reviews: true, quizzes: true, assignments: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.submission.findMany({
        where: { assignment: { course: whereCourse }, status: 'SUBMITTED' },
        include: {
          assignment: { include: { course: true } },
          user: { include: { profile: true } },
        },
        orderBy: { submittedAt: 'desc' },
      }),
      prisma.submission.findMany({
        where: { assignment: { course: whereCourse }, status: 'GRADED' },
        include: {
          assignment: { include: { course: true } },
          user: { include: { profile: true } },
          grade: true,
        },
        orderBy: { updatedAt: 'desc' },
      }),
      prisma.liveSession.findMany({
        where: { course: whereCourse },
        include: {
          course: true,
          attendances: { include: { user: { select: { id: true, email: true, profile: true } } } },
          _count: { select: { attendances: true } },
        },
        orderBy: { startsAt: 'asc' },
      }),
      prisma.review.findMany({
        where: { course: whereCourse },
        select: { rating: true },
      }),
      prisma.quiz.findMany({
        where: { course: whereCourse },
        include: {
          course: { select: { id: true, titleEn: true, titleAr: true } },
          questions: { include: { options: true }, orderBy: { position: 'asc' } },
          _count: { select: { attempts: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.assignment.findMany({
        where: { course: whereCourse },
        include: {
          course: { select: { id: true, titleEn: true, titleAr: true } },
          _count: { select: { submissions: true } },
        },
        orderBy: { dueDate: 'asc' },
      }),
      prisma.enrollment.findMany({
        where: { course: whereCourse },
        include: {
          course: { select: { id: true, slug: true, titleEn: true, titleAr: true } },
          user: {
            select: {
              id: true,
              email: true,
              profile: true,
              quizAttempts: {
                where: { quiz: { course: whereCourse } },
                select: { scorePct: true, passed: true, quizId: true },
              },
              submissions: {
                where: { assignment: { course: whereCourse } },
                include: { grade: true },
              },
              attendances: {
                where: { session: { course: whereCourse } },
                select: { status: true, sessionId: true },
              },
            },
          },
        },
        orderBy: { lastAccessedAt: 'desc' },
        take: 100,
      }),
      prisma.quizAttempt.findMany({
        where: { quiz: { course: whereCourse } },
        include: {
          user: { select: { id: true, email: true, profile: true } },
          quiz: { include: { course: { select: { id: true, titleEn: true, titleAr: true } } } },
        },
        orderBy: { startedAt: 'desc' },
        take: 50,
      }),
      prisma.certificate.findMany({
        where: { course: whereCourse, type: 'COMPLETION' },
        select: { userId: true, courseId: true, certificateCode: true, issuedAt: true },
      }),
    ]);

    const completedStudents = studentEnrollments
      .filter((enr) => enr.progressPct >= 100 || enr.completedAt !== null)
      .map((enr) => {
        const cert = completionCertificates.find((c) => c.userId === enr.userId && c.courseId === enr.courseId);
        return {
          enrollmentId: enr.id,
          userId: enr.userId,
          courseId: enr.courseId,
          progressPct: enr.progressPct,
          completedAt: enr.completedAt,
          user: enr.user,
          course: enr.course,
          certificate: cert || null,
        };
      });

    const totalEnrollments = courses.reduce((sum, c) => sum + c._count.enrollments, 0);
    const totalRevenue = courses.reduce((sum, c) => sum + Number(c.price) * c._count.enrollments * 0.7, 0);
    const avgRating =
      reviews.length > 0
        ? Math.round((reviews.reduce((s, r) => s + r.rating, 0) / reviews.length) * 10) / 10
        : 4.9;

    res.json({
      stats: {
        totalCourses: courses.length,
        totalStudents: totalEnrollments,
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        avgRating,
        pendingSubmissionsCount: pendingSubmissions.length,
        totalGraded: gradedSubmissions.length,
        quizzesCount: quizzes.length,
        assignmentsCount: assignments.length,
        liveSessionsCount: liveSessions.length,
        quizAttemptsCount: quizAttempts.length,
        completedStudentsCount: completedStudents.length,
      },
      courses,
      pendingSubmissions,
      gradedSubmissions,
      liveSessions,
      quizzes,
      assignments,
      studentEnrollments,
      quizAttempts,
      allSubmissions: [...pendingSubmissions, ...gradedSubmissions],
      completedStudents,
    });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/courses', requireRoles('INSTRUCTOR', 'ADMIN'), async (req, res, next) => {
  try {
    const {
      titleEn,
      titleAr,
      subtitleEn,
      subtitleAr,
      descriptionEn,
      descriptionAr,
      categoryId,
      level = 'BEGINNER',
      price = 0,
      discountPrice,
      isFree = false,
      objectivesEn = [],
      objectivesAr = [],
      thumbnailUrl,
      coursePdfs = [],
      sections = [],
    } = req.body;

    if (!titleEn || !String(titleEn).trim()) {
      return res.status(400).json({ error: 'Course English title is required' });
    }

    // Resolve category by id or slug, falling back to first category if needed
    let resolvedCategory = categoryId
      ? await prisma.category.findFirst({
          where: { OR: [{ id: String(categoryId) }, { slug: String(categoryId) }] },
        })
      : null;
    if (!resolvedCategory) {
      resolvedCategory = await prisma.category.findFirst();
    }
    if (!resolvedCategory) {
      return res.status(400).json({ error: 'No categories exist in the database' });
    }

    const numericPrice = isFree ? 0 : Math.max(0, Number(price) || 0);
    const numericDiscount =
      !isFree && discountPrice !== undefined && discountPrice !== '' && Number(discountPrice) > 0 && Number(discountPrice) < numericPrice
        ? Number(discountPrice)
        : null;
    const freeFlag = Boolean(isFree || numericPrice === 0);

    const cleanObjectivesEn = Array.isArray(objectivesEn)
      ? objectivesEn.map((s) => String(s).trim()).filter(Boolean)
      : [];
    const cleanObjectivesAr = Array.isArray(objectivesAr)
      ? objectivesAr.map((s) => String(s).trim()).filter(Boolean)
      : [];

    const validLessonTypes = new Set(['VIDEO', 'CODING', 'TEXT']);
    const incomingSections = Array.isArray(sections) && sections.length > 0 ? sections : [
      {
        titleEn: 'Getting Started',
        titleAr: 'البداية والمقدمة',
        lessons: [
          {
            titleEn: 'Course Overview & Setup',
            titleAr: 'نظرة عامة على الدورة',
            type: 'VIDEO',
            durationMinutes: 15,
            isFreePreview: true,
          },
        ],
      },
    ];

    const normalizedSections = incomingSections
      .filter((sec: any) => sec && String(sec.titleEn || '').trim())
      .map((sec: any, secIdx: number) => {
        const rawLessons = Array.isArray(sec.lessons) && sec.lessons.length > 0 ? sec.lessons : [
          { titleEn: 'Module Introduction', titleAr: 'مقدمة الوحدة', type: 'VIDEO', durationMinutes: 15, isFreePreview: secIdx === 0 },
        ];
        return {
          titleEn: String(sec.titleEn).trim(),
          titleAr: String(sec.titleAr || sec.titleEn).trim(),
          position: secIdx + 1,
          lessons: {
            create: rawLessons
              .filter((les: any) => les && String(les.titleEn || '').trim())
              .map((les: any, lesIdx: number) => ({
                titleEn: String(les.titleEn).trim(),
                titleAr: String(les.titleAr || les.titleEn).trim(),
                type: validLessonTypes.has(String(les.type).toUpperCase())
                  ? (String(les.type).toUpperCase() as 'VIDEO' | 'CODING' | 'TEXT')
                  : 'VIDEO',
                position: lesIdx + 1,
                durationSeconds: Math.max(60, Math.round((Number(les.durationMinutes) || 15) * 60)),
                isFreePreview: Boolean(les.isFreePreview ?? (secIdx === 0 && lesIdx === 0)),
                ...(les.videoUrl ? { videoUrl: String(les.videoUrl) } : {}),
                ...(secIdx === 0 && lesIdx === 0 && Array.isArray(coursePdfs) && coursePdfs.length > 0
                  ? {
                      resources: {
                        create: coursePdfs
                          .filter((p: any) => p && p.title && p.url)
                          .map((p: any) => ({
                            title: String(p.title),
                            url: String(p.url),
                            type: 'PDF',
                          })),
                      },
                    }
                  : {}),
              })),
          },
        };
      });

    const slug = `${String(titleEn)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '')}-${Date.now().toString().slice(-4)}`;

    const course = await prisma.course.create({
      data: {
        slug,
        instructorId: req.user!.id,
        categoryId: resolvedCategory.id,
        titleEn: String(titleEn).trim(),
        titleAr: String(titleAr || titleEn).trim(),
        subtitleEn: String(subtitleEn || '').trim(),
        subtitleAr: String(subtitleAr || subtitleEn || '').trim(),
        descriptionEn: String(descriptionEn || subtitleEn || titleEn).trim(),
        descriptionAr: String(descriptionAr || descriptionEn || subtitleAr || titleAr || titleEn).trim(),
        ...(thumbnailUrl ? { thumbnailUrl: String(thumbnailUrl) } : {}),
        level,
        price: numericPrice,
        discountPrice: numericDiscount,
        isFree: freeFlag,
        objectivesEn: cleanObjectivesEn,
        objectivesAr: cleanObjectivesAr.length > 0 ? cleanObjectivesAr : cleanObjectivesEn,
        status: 'PENDING_APPROVAL',
        sections: {
          create: normalizedSections,
        },
      },
      include: {
        category: true,
        instructor: { include: { profile: true } },
        sections: { include: { lessons: true }, orderBy: { position: 'asc' } },
        _count: { select: { enrollments: true, reviews: true } },
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'COURSE_SUBMITTED',
        entityType: 'Course',
        entityId: course.id,
        metadata: { titleEn: course.titleEn, instructor: course.instructor?.profile?.displayName },
      },
    });

    const admins = await prisma.user.findMany({ where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } } });
    for (const admin of admins) {
      await dispatchNotification(prisma, {
        userId: admin.id,
        type: 'COURSE_AWAITING_APPROVAL',
        titleEn: 'New Course Submitted for Review',
        titleAr: 'دورة جديدة بانتظار المراجعة',
        bodyEn: `${course.instructor?.profile?.displayName || 'An instructor'} submitted "${course.titleEn}" for approval.`,
        bodyAr: `قدم ${course.instructor?.profile?.displayName || 'مدرب'} دورة "${course.titleAr}" للمراجعة.`,
        deepLink: '/admin',
      });
    }

    emitGlobal('catalog:updated', { courseId: course.id, status: 'PENDING_APPROVAL' });
    res.status(201).json({ course });
  } catch (err) {
    next(err);
  }
});

instructorRouter.patch('/courses/:courseId', requireCourseAccess, async (req, res, next) => {
  try {
    const courseId = req.params.courseId.toString();
    const {
      titleEn,
      titleAr,
      subtitleEn,
      subtitleAr,
      descriptionEn,
      descriptionAr,
      categoryId,
      level,
      price,
      discountPrice,
      isFree,
      thumbnailUrl,
      objectivesEn,
      objectivesAr,
      coursePdfs,
      sections,
    } = req.body;

    const numericPrice = isFree ? 0 : price !== undefined ? Math.max(0, Number(price) || 0) : undefined;
    const numericDiscount =
      isFree
        ? null
        : discountPrice !== undefined && discountPrice !== '' && discountPrice !== null && Number(discountPrice) > 0
          ? Number(discountPrice)
          : discountPrice === '' || discountPrice === null
            ? null
            : undefined;

    const updated = await prisma.course.update({
      where: { id: courseId },
      data: {
        ...(titleEn ? { titleEn: String(titleEn).trim() } : {}),
        ...(titleAr ? { titleAr: String(titleAr).trim() } : {}),
        ...(subtitleEn !== undefined ? { subtitleEn: String(subtitleEn).trim() } : {}),
        ...(subtitleAr !== undefined ? { subtitleAr: String(subtitleAr).trim() } : {}),
        ...(descriptionEn !== undefined ? { descriptionEn: String(descriptionEn).trim() } : {}),
        ...(descriptionAr !== undefined ? { descriptionAr: String(descriptionAr).trim() } : {}),
        ...(categoryId ? { categoryId: String(categoryId) } : {}),
        ...(level ? { level } : {}),
        ...(numericPrice !== undefined ? { price: numericPrice } : {}),
        ...(numericDiscount !== undefined ? { discountPrice: numericDiscount } : {}),
        ...(isFree !== undefined ? { isFree: Boolean(isFree || numericPrice === 0) } : {}),
        ...(thumbnailUrl !== undefined ? { thumbnailUrl: thumbnailUrl ? String(thumbnailUrl) : null } : {}),
        ...(Array.isArray(objectivesEn) ? { objectivesEn } : {}),
        ...(Array.isArray(objectivesAr) ? { objectivesAr } : {}),
      },
    });

    if (Array.isArray(sections) && sections.length > 0) {
      await prisma.courseSection.deleteMany({ where: { courseId } });
      const validLessonTypes = new Set(['VIDEO', 'CODING', 'TEXT']);
      for (let sIdx = 0; sIdx < sections.length; sIdx++) {
        const sec = sections[sIdx];
        if (!sec || !String(sec.titleEn || '').trim()) continue;
        const rawLessons = Array.isArray(sec.lessons) && sec.lessons.length > 0 ? sec.lessons : [
          { titleEn: 'Module Introduction', titleAr: 'مقدمة الوحدة', type: 'VIDEO', durationMinutes: 15, isFreePreview: sIdx === 0 },
        ];
        await prisma.courseSection.create({
          data: {
            courseId,
            titleEn: String(sec.titleEn).trim(),
            titleAr: String(sec.titleAr || sec.titleEn).trim(),
            position: sIdx + 1,
            lessons: {
              create: rawLessons
                .filter((les: any) => les && String(les.titleEn || '').trim())
                .map((les: any, lIdx: number) => ({
                  titleEn: String(les.titleEn).trim(),
                  titleAr: String(les.titleAr || les.titleEn).trim(),
                  type: validLessonTypes.has(String(les.type).toUpperCase())
                    ? (String(les.type).toUpperCase() as 'VIDEO' | 'CODING' | 'TEXT')
                    : 'VIDEO',
                  position: lIdx + 1,
                  durationSeconds: Math.max(60, Math.round((Number(les.durationMinutes) || 15) * 60)),
                  isFreePreview: Boolean(les.isFreePreview),
                  ...(les.videoUrl ? { videoUrl: String(les.videoUrl) } : {}),
                  ...(sIdx === 0 && lIdx === 0 && Array.isArray(coursePdfs) && coursePdfs.length > 0
                    ? {
                        resources: {
                          create: coursePdfs
                            .filter((p: any) => p && p.title && p.url)
                            .map((p: any) => ({
                              title: String(p.title),
                              url: String(p.url),
                              type: 'PDF',
                            })),
                        },
                      }
                    : {}),
                })),
            },
          },
        });
      }
    }

    emitGlobal('catalog:updated', { courseId: updated.id, status: updated.status });
    res.json({ course: updated });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/courses/:courseId/sections', requireCourseAccess, async (req, res, next) => {
  try {
    const courseId = req.params.courseId.toString();
    const count = await prisma.courseSection.count({ where: { courseId } });
    const section = await prisma.courseSection.create({
      data: {
        courseId,
        titleEn: req.body.titleEn,
        titleAr: req.body.titleAr || req.body.titleEn,
        position: count + 1,
      },
    });
    res.status(201).json({ section });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/sections/:sectionId/lessons', async (req, res, next) => {
  try {
    const sectionId = req.params.sectionId.toString();
    const count = await prisma.lesson.count({ where: { sectionId } });
    const lesson = await prisma.lesson.create({
      data: {
        sectionId,
        titleEn: req.body.titleEn,
        titleAr: req.body.titleAr || req.body.titleEn,
        type: req.body.type || 'VIDEO',
        position: count + 1,
        durationSeconds: Number(req.body.durationSeconds || 600),
        isFreePreview: Boolean(req.body.isFreePreview),
        videoUrl: req.body.videoUrl,
        contentMarkdown: req.body.contentMarkdown,
        starterCode: req.body.starterCode,
        codeLanguage: req.body.codeLanguage,
      },
    });
    res.status(201).json({ lesson });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/courses/:courseId/assignments', requireCourseAccess, async (req, res, next) => {
  try {
    const assignment = await prisma.assignment.create({
      data: {
        courseId: req.params.courseId.toString(),
        titleEn: req.body.titleEn,
        titleAr: req.body.titleAr || req.body.titleEn,
        instructions: req.body.instructions,
        maxScore: Number(req.body.maxScore || 100),
        dueDate: new Date(req.body.dueDate || Date.now() + 7 * 86400000),
      },
      include: { course: { include: { enrollments: true } } },
    });

    for (const enr of assignment.course.enrollments) {
      await dispatchNotification(prisma, {
        userId: enr.userId,
        type: 'NEW_ASSIGNMENT',
        titleEn: `New Assignment: ${assignment.titleEn}`,
        titleAr: `واجب جديد: ${assignment.titleAr}`,
        bodyEn: `A new assignment has been posted in ${assignment.course.titleEn}.`,
        bodyAr: `تمت إضافة واجب جديد في دورة ${assignment.course.titleAr}.`,
        deepLink: `/student/learn/${assignment.course.slug}`,
      });
    }

    res.status(201).json({ assignment });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/submissions/:submissionId/grade', async (req, res, next) => {
  try {
    const { score, feedback, status = 'GRADED' } = req.body;
    const submission = await prisma.submission.update({
      where: {       id: req.params.submissionId.toString() },
      data: {
        status,
        grade: {
          upsert: {
            create: { graderId: req.user!.id, score: Number(score), feedback },
            update: { graderId: req.user!.id, score: Number(score), feedback, gradedAt: new Date() },
          },
        },
      },
      include: { assignment: { include: { course: true } } },
    });

    await dispatchNotification(prisma, {
      userId: submission.userId,
      type: 'ASSIGNMENT_GRADED',
      titleEn: `Assignment Graded: ${submission.assignment.titleEn}`,
      titleAr: `تم تقييم الواجب: ${submission.assignment.titleAr}`,
      bodyEn: `Score: ${score}/${submission.assignment.maxScore}. ${feedback || ''}`,
      bodyAr: `الدرجة: ${score}/${submission.assignment.maxScore}. ${feedback || ''}`,
      deepLink: `/student/learn/${submission.assignment.course.slug}`,
    });

    res.json({ submission });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/courses/:courseId/live-sessions', requireCourseAccess, async (req, res, next) => {
  try {
    const session = await prisma.liveSession.create({
      data: {
        courseId: req.params.courseId.toString(),
        titleEn: req.body.titleEn,
        titleAr: req.body.titleAr || req.body.titleEn,
        provider: req.body.provider || 'ZOOM',
        meetingUrl: req.body.meetingUrl || 'https://meet.jit.si/codly-live-classroom',
        startsAt: new Date(req.body.startsAt),
        durationMinutes: Number(req.body.durationMinutes || 60),
      },
      include: { course: { include: { enrollments: true } } },
    });

    for (const enr of session.course.enrollments) {
      await dispatchNotification(prisma, {
        userId: enr.userId,
        type: 'UPCOMING_LIVE_SESSION',
        titleEn: `Live Class Scheduled: ${session.titleEn}`,
        titleAr: `تمت جدولة حصة مباشرة: ${session.titleAr}`,
        bodyEn: `Starts on ${session.startsAt.toISOString()}`,
        bodyAr: `تبدأ في ${session.startsAt.toISOString()}`,
        deepLink: `/student`,
      });
    }

    res.status(201).json({ session });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/lessons/:lessonId/resources', async (req, res, next) => {
  try {
    const lessonId = req.params.lessonId.toString();
    const { title, fileUrl, url, fileType, type } = req.body;
    const finalUrl = url || fileUrl;
    const finalType = type || fileType || 'PDF';
    if (!title || !finalUrl) return res.status(400).json({ error: 'Title and url are required' });
    const resource = await prisma.lessonResource.create({
      data: { lessonId, title, url: finalUrl, type: finalType },
    });
    res.status(201).json({ resource });
  } catch (err) {
    next(err);
  }
});

instructorRouter.delete('/resources/:resourceId', async (req, res, next) => {
  try {
    await prisma.lessonResource.delete({ where: { id: req.params.resourceId.toString() } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/courses/:courseId/quizzes', requireCourseAccess, async (req, res, next) => {
  try {
    const courseId = req.params.courseId.toString();
    const {
      titleEn,
      titleAr,
      passingScorePct = 70,
      timeLimitMinutes = 20,
      questions = [],
    } = req.body;
    if (!titleEn || !Array.isArray(questions) || questions.length === 0) {
      return res.status(400).json({ error: 'Quiz title and at least one question are required' });
    }

    const quiz = await prisma.quiz.create({
      data: {
        courseId,
        titleEn,
        titleAr: titleAr || titleEn,
        passingScorePct: Number(passingScorePct),
        timeLimitMinutes: Number(timeLimitMinutes),
        questions: {
          create: questions.map((q: any, idx: number) => ({
            promptEn: q.promptEn,
            promptAr: q.promptAr || q.promptEn,
            type: q.type || 'MCQ',
            points: Number(q.points || 10),
            position: idx + 1,
            options: {
              create: (q.options || []).map((opt: any) => ({
                textEn: opt.textEn,
                textAr: opt.textAr || opt.textEn,
                isCorrect: Boolean(opt.isCorrect),
              })),
            },
          })),
        },
      },
      include: {
        questions: { include: { options: true } },
        course: { include: { enrollments: true } },
      },
    });

    for (const enr of quiz.course.enrollments) {
      await dispatchNotification(prisma, {
        userId: enr.userId,
        type: 'NEW_QUIZ',
        titleEn: `New Quiz/Exam: ${quiz.titleEn}`,
        titleAr: `اختبار جديد: ${quiz.titleAr}`,
        bodyEn: `A new assessment is available in ${quiz.course.titleEn}.`,
        bodyAr: `يتوفر اختبار جديد في دورة ${quiz.course.titleAr}.`,
        deepLink: `/student/learn/${quiz.course.slug}`,
      });
    }

    res.status(201).json({ quiz });
  } catch (err) {
    next(err);
  }
});

instructorRouter.get('/live-sessions/:sessionId/attendance', async (req, res, next) => {
  try {
    const sessionId = req.params.sessionId.toString();
    const session = await prisma.liveSession.findUnique({
      where: { id: sessionId },
      include: {
        course: {
          include: {
            enrollments: {
              include: { user: { select: { id: true, email: true, profile: true } } },
            },
          },
        },
        attendances: true,
      },
    });
    if (!session) return res.status(404).json({ error: 'Live session not found' });

    const roster = session.course.enrollments.map((enr) => {
      const rec = session.attendances.find((a) => a.userId === enr.userId);
      return {
        userId: enr.userId,
        email: enr.user.email,
        name: enr.user.profile?.displayName || `${enr.user.profile?.firstName || ''} ${enr.user.profile?.lastName || ''}`.trim() || enr.user.email,
        status: rec?.status || 'UNMARKED',
        attendedAt: rec?.attendedAt || null,
      };
    });

    res.json({ session, roster });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/live-sessions/:sessionId/attendance', async (req, res, next) => {
  try {
    const sessionId = req.params.sessionId.toString();
    const records: Array<{ userId: string; status: 'PRESENT' | 'ABSENT' | 'LATE' }> = req.body.records || [];
    const session = await prisma.liveSession.findUnique({
      where: { id: sessionId },
      include: { course: { include: { liveSessions: true } } },
    });
    if (!session) return res.status(404).json({ error: 'Live session not found' });

    const settings = await prisma.platformSettings.findUnique({ where: { id: 'default' } });
    const minAttPct = settings?.certMinAttendancePct ?? 75;
    const totalSessions = Math.max(1, session.course.liveSessions.length);

    for (const rec of records) {
      await prisma.attendance.upsert({
        where: { sessionId_userId: { sessionId, userId: rec.userId } },
        create: { sessionId, userId: rec.userId, status: rec.status },
        update: { status: rec.status, attendedAt: new Date() },
      });

      if (rec.status === 'PRESENT' || rec.status === 'LATE') {
        const presentCount = await prisma.attendance.count({
          where: {
            userId: rec.userId,
            session: { courseId: session.courseId },
            status: { in: ['PRESENT', 'LATE'] },
          },
        });
        const attPct = Math.round((presentCount / totalSessions) * 100);
        if (attPct >= minAttPct) {
          await issueTypedCertificate({
            userId: rec.userId,
            courseId: session.courseId,
            type: 'ATTENDANCE',
            scorePct: attPct,
          });
        }
      }
    }

    res.json({ updated: records.length });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/courses/:courseId/announcements', requireCourseAccess, async (req, res, next) => {
  try {
    const courseId = req.params.courseId.toString();
    const { titleEn, titleAr, bodyEn, bodyAr } = req.body;
    if (!titleEn || !bodyEn) return res.status(400).json({ error: 'Title and message body are required' });

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: { enrollments: true },
    });
    if (!course) return res.status(404).json({ error: 'Course not found' });

    for (const enr of course.enrollments) {
      await dispatchNotification(prisma, {
        userId: enr.userId,
        type: 'INSTRUCTOR_ANNOUNCEMENT',
        titleEn: `[${course.titleEn}] ${titleEn}`,
        titleAr: `[${course.titleAr}] ${titleAr || titleEn}`,
        bodyEn,
        bodyAr: bodyAr || bodyEn,
        deepLink: `/student/learn/${course.slug}`,
      });
    }

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'COURSE_ANNOUNCEMENT_SENT',
        entityType: 'Course',
        entityId: course.id,
        metadata: { recipients: course.enrollments.length, titleEn },
      },
    });

    res.status(201).json({ sentTo: course.enrollments.length });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/courses/:courseId/congratulate', requireCourseAccess, async (req, res, next) => {
  try {
    const courseId = req.params.courseId.toString();
    const { userId, messageEn, messageAr, issueCertificate = true } = req.body;
    if (!userId) return res.status(400).json({ error: 'userId is required' });

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) return res.status(404).json({ error: 'Course not found' });

    let certificate = null;
    if (issueCertificate) {
      certificate = await issueTypedCertificate({
        userId,
        courseId,
        type: 'COMPLETION',
        scorePct: 100,
      });
    }

    await dispatchNotification(prisma, {
      userId,
      type: 'CONGRATS_GRADUATION',
      titleEn: `Congratulations on Completing ${course.titleEn}!`,
      titleAr: `تهانينا على إتمام دورة ${course.titleAr}!`,
      bodyEn:
        messageEn ||
        `Your instructor congratulated you on finishing ${course.titleEn}${certificate ? `. Certificate ID: ${certificate.certificateCode}` : ''}.`,
      bodyAr:
        messageAr ||
        `يهنئك المدرب على إتمام دورة ${course.titleAr}${certificate ? `. رقم الشهادة: ${certificate.certificateCode}` : ''}.`,
      deepLink: certificate ? `/verify/${certificate.certificateCode}` : '/student?section=certificates',
    });

    res.status(201).json({ certificate, congratulated: true });
  } catch (err) {
    next(err);
  }
});

instructorRouter.get('/courses/:courseId/chat', requireCourseAccess, async (req, res, next) => {
  try {
    const messages = await getCourseLiveChat(req.params.courseId.toString());
    res.json({ messages });
  } catch (err) {
    next(err);
  }
});

instructorRouter.post('/courses/:courseId/chat', requireCourseAccess, async (req, res, next) => {
  try {
    const body = String(req.body.body || '').trim();
    if (!body) return res.status(400).json({ error: 'Message body is required' });
    const message = await postCourseLiveChatMessage({
      courseId: req.params.courseId.toString(),
      senderId: req.user!.id,
      body,
    });
    if (!message) return res.status(404).json({ error: 'Course not found' });
    res.status(201).json({ message });
  } catch (err) {
    next(err);
  }
});
