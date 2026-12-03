import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import {
  computeCourseRating,
  computePublicPlatformStats,
  enrichCourseWithStats,
  getActivePromoBanner,
} from '../services/stats.service.js';

export const publicRouter = Router();

publicRouter.get('/home', async (_req, res, next) => {
  try {
    const [publishedCoursesRaw, rawCategories, learningPaths, instructorsRaw, blogPosts, stats, promoBanner] =
      await Promise.all([
        prisma.course.findMany({
          where: { status: 'PUBLISHED' },
          orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
          include: {
            category: true,
            instructor: { include: { profile: true, instructorProfile: true } },
            reviews: { where: { isVisible: true }, select: { rating: true, isVisible: true } },
            sections: { include: { lessons: { select: { durationSeconds: true } } } },
            _count: { select: { enrollments: true, reviews: true, sections: true } },
          },
        }),
        prisma.category.findMany({
          include: {
            courses: {
              where: { status: 'PUBLISHED' },
              orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
              select: {
                id: true,
                slug: true,
                titleEn: true,
                titleAr: true,
                level: true,
                price: true,
                discountPrice: true,
                isFree: true,
                publishedAt: true,
                createdAt: true,
                instructor: {
                  select: {
                    profile: { select: { firstName: true, lastName: true, displayName: true } },
                  },
                },
              },
            },
          },
        }),
        prisma.learningPath.findMany({
          include: { courses: { include: { course: true }, orderBy: { position: 'asc' } } },
        }),
        prisma.user.findMany({
          where: { role: 'INSTRUCTOR', status: 'ACTIVE', approvalStatus: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
          take: 24,
          select: {
            id: true,
            email: true,
            createdAt: true,
            profile: true,
            instructorProfile: true,
            coursesCreated: {
              where: { status: 'PUBLISHED' },
              include: {
                reviews: { where: { isVisible: true }, select: { rating: true, isVisible: true } },
                _count: { select: { enrollments: true } },
              },
            },
          },
        }),
        prisma.blogPost.findMany({
          where: { isPublished: true },
          take: 3,
          orderBy: { publishedAt: 'desc' },
          include: { author: { include: { profile: true } } },
        }),
        computePublicPlatformStats(),
        getActivePromoBanner(),
      ]);

    const publishedCourses = publishedCoursesRaw.map((c) => enrichCourseWithStats(c));

    const instructors = instructorsRaw.map((inst) => {
      const allReviews = inst.coursesCreated.flatMap((c) => c.reviews);
      const { rating: avgRating, reviewCount: totalReviews } = computeCourseRating(allReviews);
      const totalLearners = inst.coursesCreated.reduce((s, c) => s + c._count.enrollments, 0);
      return {
        ...inst,
        stats: {
          publishedCourses: inst.coursesCreated.length,
          totalLearners,
          totalReviews,
          avgRating,
        },
        _count: { coursesCreated: inst.coursesCreated.length },
      };
    });

    const categories = rawCategories.map((cat) => ({
      ...cat,
      publishedCourseCount: cat.courses.length,
      _count: { courses: cat.courses.length },
    }));

    res.json({
      featuredCourses: publishedCourses,
      publishedCourses,
      categories,
      learningPaths,
      instructors,
      blogPosts,
      stats,
      promoBanner,
    });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/courses', async (req, res, next) => {
  try {
    const { q, category, level, free } = req.query;
    const [courses, categories] = await Promise.all([
      prisma.course.findMany({
        where: {
          status: 'PUBLISHED',
          ...(typeof q === 'string' && q.trim()
            ? {
                OR: [
                  { titleEn: { contains: q } },
                  { titleAr: { contains: q } },
                  { descriptionEn: { contains: q } },
                ],
              }
            : {}),
          ...(typeof category === 'string' && category ? { category: { slug: category } } : {}),
          ...(typeof level === 'string' && level ? { level: level as never } : {}),
          ...(free === 'true' ? { isFree: true } : {}),
        },
        include: {
          category: true,
          instructor: { include: { profile: true, instructorProfile: true } },
          reviews: { where: { isVisible: true }, select: { rating: true, isVisible: true } },
          sections: { include: { lessons: { select: { durationSeconds: true } } } },
          _count: { select: { enrollments: true, sections: true, reviews: true } },
        },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.category.findMany({ orderBy: { nameEn: 'asc' } }),
    ]);
    res.json({ courses: courses.map((c) => enrichCourseWithStats(c)), categories });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/courses/:slug', async (req, res, next) => {
  try {
    const course = await prisma.course.findUnique({
      where: { slug: req.params.slug },
      include: {
        category: true,
        instructor: { include: { profile: true, instructorProfile: true } },
        sections: {
          orderBy: { position: 'asc' },
          include: {
            lessons: {
              orderBy: { position: 'asc' },
              select: {
                id: true,
                titleEn: true,
                titleAr: true,
                type: true,
                durationSeconds: true,
                isFreePreview: true,
                videoUrl: true,
                position: true,
              },
            },
          },
        },
        reviews: {
          where: { isVisible: true },
          include: { user: { include: { profile: true } } },
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { enrollments: true, reviews: true } },
      },
    });
    if (!course) return res.status(404).json({ error: 'Course not found' });
    // Expose videoUrl only on free-preview lessons (or the first lesson) on the public page
    const safeSections = course.sections.map((sec, sIdx) => ({
      ...sec,
      lessons: sec.lessons.map((les, lIdx) => ({
        ...les,
        videoUrl: les.isFreePreview || (sIdx === 0 && lIdx === 0) ? les.videoUrl : null,
      })),
    }));
    res.json({ course: enrichCourseWithStats({ ...course, sections: safeSections }) });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/verify/:code', async (req, res, next) => {
  try {
    const [cert, settings] = await Promise.all([
      prisma.certificate.findUnique({
        where: { certificateCode: req.params.code.toUpperCase() },
        include: {
          user: { include: { profile: true } },
          course: { include: { instructor: { include: { profile: true } } } },
        },
      }),
      prisma.platformSettings.findUnique({ where: { id: 'default' } }),
    ]);
    if (!cert) return res.status(404).json({ error: 'Certificate ID not found' });
    res.json({ certificate: cert, platformSettings: settings });
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/newsletter', async (req, res, next) => {
  try {
    const email = z.string().email().parse(req.body.email).toLowerCase();
    const language = req.body.language === 'ar' ? 'ar' : 'en';
    await prisma.newsletterSubscriber.upsert({
      where: { email },
      create: { email, language },
      update: { language },
    });
    res.status(201).json({ message: 'Subscribed to CODLY newsletter' });
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/contact', async (req, res, next) => {
  try {
    const schema = z.object({
      name: z.string().min(2),
      email: z.string().email(),
      phone: z.string().optional(),
      company: z.string().optional(),
      subject: z.string().min(3),
      message: z.string().min(10),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

    await Promise.all([
      prisma.crmLead.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          phone: parsed.data.phone || null,
          company: parsed.data.company || null,
          topic: parsed.data.subject,
          notes: parsed.data.message,
          source: 'CONTACT_FORM',
          status: 'NEW',
        },
      }),
      prisma.auditLog.create({
        data: {
          action: 'PUBLIC_CONTACT_FORM',
          entityType: 'ContactInquiry',
          entityId: parsed.data.email,
          metadata: parsed.data,
        },
      }),
    ]);
    res.status(201).json({ message: 'Your inquiry has been received by CODLY Support.' });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/settings', async (_req, res, next) => {
  try {
    const settings = await prisma.platformSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default' },
      update: {},
    });
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/promo-banner', async (_req, res, next) => {
  try {
    const banner = await getActivePromoBanner();
    res.json({ banner });
  } catch (err) {
    next(err);
  }
});

publicRouter.post('/ai-assistant', async (req, res, next) => {
  try {
    const message = String(req.body.message || '').trim();
    const language = req.body.language === 'ar' ? 'ar' : 'en';
    if (!message) return res.status(400).json({ error: 'Message is required' });

    const [courses, categories, settings] = await Promise.all([
      prisma.course.findMany({
        where: { status: 'PUBLISHED' },
        select: { slug: true, titleEn: true, titleAr: true, level: true, price: true, isFree: true },
        take: 8,
      }),
      prisma.category.findMany({ select: { nameEn: true, nameAr: true } }),
      prisma.platformSettings.findUnique({ where: { id: 'default' } }),
    ]);

    const q = message.toLowerCase();
    const matched = courses.filter(
      (c) =>
        c.titleEn.toLowerCase().includes(q) ||
        c.titleAr.toLowerCase().includes(q) ||
        q.split(/\s+/).some((w) => w.length > 2 && (c.titleEn.toLowerCase().includes(w) || c.titleAr.toLowerCase().includes(w)))
    );

    let reply = '';
    if (q.includes('cert') || q.includes('شهاد') || q.includes('qr')) {
      reply =
        language === 'ar'
          ? `تصدر ${settings?.academyNameAr || 'أكاديمية كودلي'} شهادات إلكترونية موثقة برمز QR ورقم تسلسلي تلقائياً عند إتمام ${settings?.certMinProgressPct ?? 100}% من الدورة، أو عند اجتياز الاختبار بنسبة ${settings?.certMinExamScorePct ?? 70}% فأكثر، أو تحقيق نسبة حضور ${settings?.certMinAttendancePct ?? 75}%. يمكنك التحقق من أي شهادة عبر صفحة /verify.`
          : `${settings?.academyNameEn || 'CODLY Academy'} automatically issues QR-verified electronic certificates with serial numbers for Course Completion (${settings?.certMinProgressPct ?? 100}% progress), Exam Excellence (${settings?.certMinExamScorePct ?? 70}%+ score), and Live Attendance (${settings?.certMinAttendancePct ?? 75}%+). Verify any serial at /verify.`;
    } else if (q.includes('pdpl') || q.includes('nelc') || q.includes('سعود') || q.includes('حماي') || q.includes('2fa') || q.includes('امان') || q.includes('أمان')) {
      reply =
        language === 'ar'
          ? 'منصة كودلي تدعم متطلبات نظام حماية البيانات الشخصية السعودي (PDPL) وجاهزية المركز الوطني للتعليم الإلكتروني (NELC)، مع تشفير كلمات المرور، المصادقة الثنائية (2FA)، إدارة الأجهزة والجلسات النشطة، سجل العمليات الكامل، وحماية الفيديوهات من التحميل غير المصرح به.'
          : 'CODLY complies with Saudi PDPL data protection standards and NELC readiness guidelines, featuring password & token encryption, 2FA (TOTP), active device/session revocation, full Audit Logs, PDPL data export, and video download protection.';
    } else if (q.includes('price') || q.includes('plan') || q.includes('سعر') || q.includes('اشتراك') || q.includes('باقات')) {
      reply =
        language === 'ar'
          ? 'نوفر دورات مجانية ومدفوعة، بالإضافة إلى باقات اشتراك شهرية وسنوية للمتعلمين والأكاديميات. يمكنك استعراض الباقات في صفحة /pricing أو استخدام كوبونات الخصم عند الدفع.'
          : 'We offer free and paid courses alongside flexible monthly/annual subscriptions for learners and academies. Check /pricing for plans or apply coupon codes at checkout.';
    } else if (matched.length > 0) {
      const list = matched
        .slice(0, 3)
        .map((c) => `• ${language === 'ar' ? c.titleAr : c.titleEn} (${c.isFree ? (language === 'ar' ? 'مجاني' : 'Free') : `$${c.price}`}) — /courses/${c.slug}`)
        .join('\n');
      reply =
        language === 'ar'
          ? `وجدت هذه الدورات المناسبة لطلبك في قاعدة بيانات كودلي:\n${list}`
          : `I found these matching courses in CODLY:\n${list}`;
    } else {
      const topCourses = courses
        .slice(0, 3)
        .map((c) => `• ${language === 'ar' ? c.titleAr : c.titleEn}`)
        .join('\n');
      const cats = categories.map((c) => (language === 'ar' ? c.nameAr : c.nameEn)).join('، ');
      reply =
        language === 'ar'
          ? `أهلاً بك في مساعد كودلي الذكي! لدينا حالياً ${courses.length} دورات منشورة في تخصصات: ${cats}.\nأبرز الدورات:\n${topCourses}\nاسألني عن أي دورة، الشهادات، الاختبارات، أو خطة التعلم المناسبة لك!`
          : `Welcome to the CODLY AI Learning Assistant! We currently have ${courses.length} published courses across ${cats}.\nFeatured courses:\n${topCourses}\nAsk me about any course, certificates, quizzes, pricing, or study recommendations!`;
    }

    res.json({
      reply,
      suggestedCourses: (matched.length > 0 ? matched : courses).slice(0, 3),
    });
  } catch (err) {
    next(err);
  }
});
