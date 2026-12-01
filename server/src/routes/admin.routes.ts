import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireRoles } from '../middleware/rbac.middleware.js';
import { dispatchNotification, emitGlobal } from '../services/realtime.service.js';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireRoles('ADMIN', 'SUPER_ADMIN'));

const createAccountSchema = z.object({
  role: z.enum(['INSTRUCTOR', 'STUDENT']),
  firstName: z.string().trim().min(2),
  lastName: z.string().trim().min(2),
  email: z.string().trim().email(),
  password: z.string().min(8),
  avatarUrl: z.string().trim().url().optional().or(z.literal('')),
  phone: z.string().trim().optional(),
  bio: z.string().trim().optional(),
  headline: z.string().trim().optional(),
  biography: z.string().trim().optional(),
  expertise: z.string().trim().optional(),
});

adminRouter.get('/overview', async (_req, res, next) => {
  try {
    const [
      totalUsers,
      totalStudents,
      totalInstructors,
      totalCourses,
      publishedCourses,
      pendingCourses,
      totalEnrollments,
      pendingAccounts,
      paymentsAgg,
      activeSubscriptions,
      openTickets,
      recentUsers,
      coursesList,
      recentOrders,
      auditLogs,
      coupons,
      blogPosts,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { role: 'STUDENT' } }),
      prisma.user.count({ where: { role: 'INSTRUCTOR' } }),
      prisma.course.count(),
      prisma.course.count({ where: { status: 'PUBLISHED' } }),
      prisma.course.count({ where: { status: 'PENDING_APPROVAL' } }),
      prisma.enrollment.count(),
      prisma.user.count({
        where: {
          role: { in: ['INSTRUCTOR', 'STUDENT'] },
          approvalStatus: 'PENDING',
        },
      }),
      prisma.payment.aggregate({ where: { status: 'COMPLETED' }, _sum: { amount: true } }),
      prisma.subscription.count({ where: { status: 'ACTIVE' } }),
      prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      prisma.user.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          approvalStatus: true,
          lastLoginAt: true,
          createdAt: true,
          profile: true,
          instructorProfile: true,
          _count: { select: { coursesCreated: true, enrollments: true, certificates: true } },
        },
      }),
      prisma.course.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          category: true,
          instructor: { select: { id: true, email: true, profile: true } },
          sections: {
            orderBy: { position: 'asc' },
            include: { lessons: { orderBy: { position: 'asc' } } },
          },
          _count: { select: { enrollments: true } },
        },
      }),
      prisma.order.findMany({
        take: 15,
        orderBy: { createdAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, profile: true } },
          payments: { select: { id: true, amount: true, currency: true, status: true, createdAt: true } },
        },
      }),
      prisma.auditLog.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { id: true, email: true, profile: true } } },
      }),
      prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.blogPost.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);

    res.json({
      stats: {
        totalUsers,
        totalStudents,
        totalInstructors,
        totalCourses,
        publishedCourses,
        pendingCourses,
        totalEnrollments,
        pendingAccounts,
        totalRevenue: Number(paymentsAgg._sum.amount ?? 0),
        activeSubscriptions,
        openTickets,
      },
      users: recentUsers,
      courses: coursesList,
      orders: recentOrders,
      auditLogs,
      coupons,
      blogPosts,
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/accounts', async (_req, res, next) => {
  try {
    const accounts = await prisma.user.findMany({
      where: { role: { in: ['INSTRUCTOR', 'STUDENT'] } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        approvalStatus: true,
        preferredLanguage: true,
        lastLoginAt: true,
        createdAt: true,
        profile: true,
        instructorProfile: true,
        _count: { select: { coursesCreated: true, enrollments: true, certificates: true } },
      },
    });

    res.json({
      instructors: accounts.filter((account) => account.role === 'INSTRUCTOR'),
      students: accounts.filter((account) => account.role === 'STUDENT'),
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/accounts/:userId', async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.params.userId.toString() },
      select: {
        id: true,
        email: true,
        role: true,
        status: true,
        approvalStatus: true,
        preferredLanguage: true,
        preferredTheme: true,
        lastLoginAt: true,
        createdAt: true,
        profile: true,
        instructorProfile: true,
        coursesCreated: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            titleEn: true,
            titleAr: true,
            status: true,
            price: true,
            createdAt: true,
            _count: { select: { enrollments: true } },
          },
        },
        enrollments: {
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            progressPct: true,
            createdAt: true,
            lastAccessedAt: true,
            completedAt: true,
            course: {
              select: {
                id: true,
                titleEn: true,
                titleAr: true,
                status: true,
                instructor: { select: { profile: { select: { displayName: true } } } },
              },
            },
          },
        },
        certificates: {
          orderBy: { issuedAt: 'desc' },
          select: {
            certificateCode: true,
            issuedAt: true,
            course: { select: { titleEn: true, titleAr: true } },
          },
        },
        _count: { select: { coursesCreated: true, enrollments: true, certificates: true, submissions: true } },
      },
    });
    if (!user || !['INSTRUCTOR', 'STUDENT'].includes(user.role)) {
      return res.status(404).json({ error: 'Instructor or student account not found' });
    }

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/accounts', async (req, res, next) => {
  try {
    const parsed = createAccountSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid account details' });
    }

    const input = parsed.data;
    const email = input.email.toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(input.password, 12);
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: input.role,
          status: 'ACTIVE',
          approvalStatus: 'APPROVED',
          emailVerifiedAt: new Date(),
          profile: {
            create: {
              firstName: input.firstName,
              lastName: input.lastName,
              displayName: `${input.firstName} ${input.lastName}`,
              avatarUrl: input.avatarUrl || undefined,
              phone: input.phone || undefined,
              bio: input.bio || undefined,
            },
          },
          notificationPref: { create: {} },
          ...(input.role === 'INSTRUCTOR'
            ? {
                instructorProfile: {
                  create: {
                    headline: input.headline || 'CODLY Educator',
                    biography: input.biography || input.bio || '',
                    expertise: input.expertise
                      ? input.expertise.split(',').map((item) => item.trim()).filter(Boolean)
                      : [],
                    isVerified: true,
                    applicationStatus: 'APPROVED',
                  },
                },
              }
            : {}),
        },
        select: {
          id: true,
          email: true,
          role: true,
          status: true,
          approvalStatus: true,
          createdAt: true,
          profile: true,
          instructorProfile: true,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: 'ADMIN_ACCOUNT_CREATED',
          entityType: 'User',
          entityId: created.id,
          metadata: { role: input.role },
        },
      });

      return created;
    });

    res.status(201).json({ user });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      return res.status(409).json({ error: 'Email already registered' });
    }
    next(err);
  }
});

adminRouter.patch('/accounts/:userId/approval', async (req, res, next) => {
  try {
    const parsed = z.object({ status: z.enum(['APPROVED', 'REJECTED']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Approval status must be APPROVED or REJECTED' });

    const userId = req.params.userId.toString();
    const account = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, role: true, instructorProfile: { select: { id: true } } },
    });
    if (!account || !['INSTRUCTOR', 'STUDENT'].includes(account.role)) {
      return res.status(404).json({ error: 'Instructor or student account not found' });
    }
    if (account.role === 'INSTRUCTOR' && !account.instructorProfile) {
      return res.status(409).json({ error: 'Instructor profile is missing' });
    }

    const status = parsed.data.status;
    const user = await prisma.$transaction(async (tx) => {
      if (account.role === 'INSTRUCTOR') {
        await tx.instructorProfile.update({
          where: { userId },
          data: { applicationStatus: status, isVerified: status === 'APPROVED' },
        });
      }

      const updated = await tx.user.update({
        where: { id: userId },
        data: { approvalStatus: status },
        select: { id: true, email: true, role: true, approvalStatus: true },
      });
      await tx.auditLog.create({
        data: {
          actorId: req.user!.id,
          action: `ADMIN_ACCOUNT_${status}`,
          entityType: 'User',
          entityId: userId,
          metadata: { role: account.role },
        },
      });
      await dispatchNotification(tx, {
        userId,
        type: status === 'APPROVED' ? 'ACCOUNT_APPROVED' : 'ACCOUNT_REJECTED',
        titleEn: status === 'APPROVED' ? 'CODLY account approved' : 'CODLY application update',
        titleAr: status === 'APPROVED' ? 'تمت الموافقة على حساب كودلي' : 'تحديث بخصوص طلب كودلي',
        bodyEn:
          status === 'APPROVED'
            ? 'Your account is approved. You can now sign in to CODLY.'
            : 'Your CODLY account application was not approved.',
        bodyAr:
          status === 'APPROVED'
            ? 'تمت الموافقة على حسابك. يمكنك الآن تسجيل الدخول إلى كودلي.'
            : 'لم تتم الموافقة على طلب حسابك في كودلي.',
        deepLink: '/login',
      });

      return updated;
    });

    emitGlobal('platform:accounts_updated', { userId, status });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:userId/status', async (req, res, next) => {
  try {
    const parsed = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED']) }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Account status must be ACTIVE or SUSPENDED' });
    const { status } = parsed.data;
    const user = await prisma.user.update({
      where: { id: req.params.userId },
      data: { status },
      select: { id: true, email: true, role: true, status: true, approvalStatus: true, createdAt: true },
    });

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'ADMIN_USER_UPDATED',
        entityType: 'User',
        entityId: user.id,
        metadata: { status },
      },
    });

    res.json({ user });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/courses/:courseId/review', async (req, res, next) => {
  try {
    const { status, rejectionReason, isFeatured } = req.body;
    const course = await prisma.course.update({
      where: { id: req.params.courseId },
      data: {
        ...(status ? { status } : {}),
        ...(status === 'PUBLISHED' ? { publishedAt: new Date(), rejectionReason: null } : {}),
        ...(rejectionReason !== undefined ? { rejectionReason } : {}),
        ...(typeof isFeatured === 'boolean' ? { isFeatured } : {}),
      },
    });

    if (status === 'PUBLISHED' || status === 'REJECTED') {
      await dispatchNotification(prisma, {
        userId: course.instructorId,
        type: status === 'PUBLISHED' ? 'COURSE_APPROVED' : 'COURSE_REJECTED',
        titleEn: status === 'PUBLISHED' ? 'Course Approved & Published!' : 'Course Revision Requested',
        titleAr: status === 'PUBLISHED' ? 'تمت الموافقة على دورتك ونشرها!' : 'مطلوب تعديلات على دورتك',
        bodyEn:
          status === 'PUBLISHED'
            ? `"${course.titleEn}" is now live in the CODLY catalog.`
            : `"${course.titleEn}" requires updates: ${rejectionReason || 'Review guidelines'}`,
        bodyAr:
          status === 'PUBLISHED'
            ? `دورتك "${course.titleAr}" متاحة الآن في كتالوج كودلي.`
            : `دورتك "${course.titleAr}" تحتاج إلى تعديل: ${rejectionReason || ''}`,
        deepLink: `/instructor`,
      });
      emitGlobal('catalog:updated', { courseId: course.id, status });
    }

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: `COURSE_${status || 'UPDATED'}`,
        entityType: 'Course',
        entityId: course.id,
      },
    });

    res.json({ course });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/coupons', async (req, res, next) => {
  try {
    const coupon = await prisma.coupon.create({
      data: {
        code: String(req.body.code).toUpperCase(),
        discountType: req.body.discountType || 'PERCENT',
        discountValue: Number(req.body.discountValue || 20),
        maxUses: req.body.maxUses ? Number(req.body.maxUses) : 100,
      },
    });
    res.status(201).json({ coupon });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/coupons/:couponId/toggle', async (req, res, next) => {
  try {
    const existing = await prisma.coupon.findUnique({ where: { id: req.params.couponId } });
    if (!existing) return res.status(404).json({ error: 'Coupon not found' });
    const coupon = await prisma.coupon.update({
      where: { id: existing.id },
      data: { isActive: !existing.isActive },
    });
    res.json({ coupon });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/blog', async (req, res, next) => {
  try {
    const { titleEn, titleAr, excerptEn, excerptAr, contentEn, contentAr } = req.body;
    const slug = `${titleEn.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-4)}`;
    const post = await prisma.blogPost.create({
      data: {
        slug,
        authorId: req.user!.id,
        titleEn,
        titleAr: titleAr || titleEn,
        excerptEn,
        excerptAr: excerptAr || excerptEn,
        contentEn,
        contentAr: contentAr || contentEn,
        isPublished: true,
        publishedAt: new Date(),
      },
    });
    res.status(201).json({ post });
  } catch (err) {
    next(err);
  }
});
