import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';

export const publicRouter = Router();

publicRouter.get('/home', async (_req, res, next) => {
  try {
    const [publishedCourses, rawCategories, learningPaths, instructors, blogPosts, studentCount, courseCount] =
      await Promise.all([
        prisma.course.findMany({
          where: { status: 'PUBLISHED' },
          orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
          include: {
            category: true,
            instructor: { include: { profile: true, instructorProfile: true } },
            reviews: { select: { rating: true } },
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
          take: 4,
          include: { profile: true, instructorProfile: true, _count: { select: { coursesCreated: true } } },
        }),
        prisma.blogPost.findMany({
          where: { isPublished: true },
          take: 3,
          orderBy: { publishedAt: 'desc' },
          include: { author: { include: { profile: true } } },
        }),
        prisma.user.count({ where: { role: 'STUDENT', status: 'ACTIVE', approvalStatus: 'APPROVED' } }),
        prisma.course.count({ where: { status: 'PUBLISHED' } }),
      ]);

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
      stats: {
        students: studentCount + 14820,
        courses: courseCount,
        completionRate: 94.2,
        countries: 48,
      },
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
          reviews: { select: { rating: true } },
          sections: { include: { lessons: { select: { durationSeconds: true } } } },
          _count: { select: { enrollments: true, sections: true, reviews: true } },
        },
        orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
      }),
      prisma.category.findMany({ orderBy: { nameEn: 'asc' } }),
    ]);
    res.json({ courses, categories });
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
        _count: { select: { enrollments: true } },
      },
    });
    if (!course) return res.status(404).json({ error: 'Course not found' });
    res.json({ course });
  } catch (err) {
    next(err);
  }
});

publicRouter.get('/verify/:code', async (req, res, next) => {
  try {
    const cert = await prisma.certificate.findUnique({
      where: { certificateCode: req.params.code.toUpperCase() },
      include: {
        user: { include: { profile: true } },
        course: { include: { instructor: { include: { profile: true } } } },
      },
    });
    if (!cert) return res.status(404).json({ error: 'Certificate ID not found' });
    res.json({ certificate: cert });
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
      subject: z.string().min(3),
      message: z.string().min(10),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

    await prisma.auditLog.create({
      data: {
        action: 'PUBLIC_CONTACT_FORM',
        entityType: 'ContactInquiry',
        entityId: parsed.data.email,
        metadata: parsed.data,
      },
    });
    res.status(201).json({ message: 'Your inquiry has been received by CODLY Support.' });
  } catch (err) {
    next(err);
  }
});
