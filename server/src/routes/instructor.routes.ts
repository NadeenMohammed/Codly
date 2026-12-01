import { Router } from 'express';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireCourseAccess, requireRoles } from '../middleware/rbac.middleware.js';
import { dispatchNotification, emitGlobal } from '../services/realtime.service.js';

export const instructorRouter = Router();
instructorRouter.use(requireAuth, requireRoles('INSTRUCTOR', 'TEACHING_ASSISTANT', 'ADMIN'));

instructorRouter.get('/dashboard', async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const whereCourse =
      req.user!.role === 'TEACHING_ASSISTANT'
        ? { teachingAssistants: { some: { userId } } }
        : { instructorId: userId };

    const [courses, pendingSubmissions, gradedSubmissions, liveSessions, reviews] = await Promise.all([
      prisma.course.findMany({
        where: whereCourse,
        include: {
          category: true,
          instructor: { include: { profile: true } },
          sections: { include: { lessons: true }, orderBy: { position: 'asc' } },
          _count: { select: { enrollments: true, reviews: true } },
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
        include: { course: true, _count: { select: { attendances: true } } },
        orderBy: { startsAt: 'asc' },
      }),
      prisma.review.findMany({
        where: { course: whereCourse },
        select: { rating: true },
      }),
    ]);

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
      },
      courses,
      pendingSubmissions,
      gradedSubmissions,
      liveSessions,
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
