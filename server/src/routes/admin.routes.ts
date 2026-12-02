import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../config/prisma.js';
import { requireAuth, requireRoles } from '../middleware/rbac.middleware.js';
import { dispatchNotification, emitGlobal } from '../services/realtime.service.js';
import { issueTypedCertificate } from '../services/lms.service.js';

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
      certificates,
      attendances,
      quizAttempts,
      supportTickets,
      crmLeads,
      platformSettings,
      categories,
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
        take: 40,
        orderBy: { createdAt: 'desc' },
        include: { actor: { select: { id: true, email: true, profile: true } } },
      }),
      prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } }),
      prisma.blogPost.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }),
      prisma.certificate.findMany({
        take: 30,
        orderBy: { issuedAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, profile: true } },
          course: { select: { id: true, titleEn: true, titleAr: true } },
        },
      }),
      prisma.attendance.findMany({
        take: 30,
        orderBy: { attendedAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, profile: true } },
          session: { include: { course: { select: { id: true, titleEn: true, titleAr: true } } } },
        },
      }),
      prisma.quizAttempt.findMany({
        take: 30,
        orderBy: { startedAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, profile: true } },
          quiz: { include: { course: { select: { id: true, titleEn: true, titleAr: true } } } },
        },
      }),
      prisma.supportTicket.findMany({
        take: 30,
        orderBy: { updatedAt: 'desc' },
        include: {
          user: { select: { id: true, email: true, profile: true } },
          messages: { orderBy: { createdAt: 'asc' }, include: { sender: { select: { id: true, email: true, role: true, profile: true } } } },
        },
      }),
      prisma.crmLead.findMany({
        take: 40,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.platformSettings.upsert({
        where: { id: 'default' },
        create: { id: 'default' },
        update: {},
      }),
      prisma.category.findMany({
        orderBy: { nameEn: 'asc' },
        include: { _count: { select: { courses: true } } },
      }),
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
        certificatesCount: certificates.length,
        crmLeadsCount: crmLeads.length,
      },
      users: recentUsers,
      courses: coursesList,
      orders: recentOrders,
      auditLogs,
      coupons,
      blogPosts,
      certificates,
      attendances,
      quizAttempts,
      supportTickets,
      crmLeads,
      platformSettings,
      categories,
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

adminRouter.get('/settings', async (_req, res, next) => {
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

adminRouter.patch('/settings', async (req, res, next) => {
  try {
    const allowedFields = [
      'academyNameEn',
      'academyNameAr',
      'academyLogoUrl',
      'certMinProgressPct',
      'certMinExamScorePct',
      'certMinAttendancePct',
      'certFooterTextEn',
      'certFooterTextAr',
      'enableAiAssistant',
      'enableWhatsappAlerts',
      'enableVideoProtection',
      'pdplComplianceMode',
      'nelcIntegrationEnabled',
      'requireTwoFactorAdmin',
      'backupRetentionDays',
    ] as const;

    const data: Record<string, unknown> = {};
    for (const key of allowedFields) {
      if (req.body[key] !== undefined) data[key] = req.body[key];
    }

    const settings = await prisma.platformSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default', ...data },
      update: data,
    });

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'PLATFORM_SETTINGS_UPDATED',
        entityType: 'PlatformSettings',
        entityId: 'default',
        metadata: data as object,
      },
    });

    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/backup/export', async (req, res, next) => {
  try {
    const [users, categories, courses, enrollments, certificates, orders, coupons, crmLeads, settings] =
      await Promise.all([
        prisma.user.findMany({
          select: {
            id: true,
            email: true,
            role: true,
            status: true,
            approvalStatus: true,
            preferredLanguage: true,
            phone: true,
            twoFactorEnabled: true,
            createdAt: true,
            profile: true,
          },
        }),
        prisma.category.findMany(),
        prisma.course.findMany(),
        prisma.enrollment.findMany(),
        prisma.certificate.findMany(),
        prisma.order.findMany({ include: { payments: true } }),
        prisma.coupon.findMany(),
        prisma.crmLead.findMany(),
        prisma.platformSettings.findUnique({ where: { id: 'default' } }),
      ]);

    await prisma.platformSettings.upsert({
      where: { id: 'default' },
      create: { id: 'default', lastBackupAt: new Date() },
      update: { lastBackupAt: new Date() },
    });

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'SYSTEM_BACKUP_EXPORTED',
        entityType: 'PlatformSettings',
        entityId: 'default',
      },
    });

    res.json({
      exportedAt: new Date().toISOString(),
      platform: 'CODLY Professional LMS',
      settings,
      counts: {
        users: users.length,
        categories: categories.length,
        courses: courses.length,
        enrollments: enrollments.length,
        certificates: certificates.length,
        orders: orders.length,
        coupons: coupons.length,
        crmLeads: crmLeads.length,
      },
      data: { users, categories, courses, enrollments, certificates, orders, coupons, crmLeads },
    });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/certificates/issue', async (req, res, next) => {
  try {
    const { userId, courseId, type = 'COMPLETION', scorePct } = req.body;
    if (!userId || !courseId) return res.status(400).json({ error: 'userId and courseId are required' });
    const certificate = await issueTypedCertificate({
      userId,
      courseId,
      type,
      scorePct: scorePct ? Number(scorePct) : undefined,
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'CERTIFICATE_MANUAL_ISSUED',
        entityType: 'Certificate',
        entityId: certificate?.id || 'unknown',
        metadata: { userId, courseId, type },
      },
    });
    res.status(201).json({ certificate });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/certificates/:certificateId', async (req, res, next) => {
  try {
    await prisma.certificate.delete({ where: { id: req.params.certificateId.toString() } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/categories', async (req, res, next) => {
  try {
    const { nameEn, nameAr, description = '', icon = 'Code2' } = req.body;
    if (!nameEn) return res.status(400).json({ error: 'Category name is required' });
    const slug = `${nameEn.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString().slice(-3)}`;
    const category = await prisma.category.create({
      data: { slug, nameEn, nameAr: nameAr || nameEn, description, icon },
    });
    res.status(201).json({ category });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/categories/:categoryId', async (req, res, next) => {
  try {
    await prisma.category.delete({ where: { id: req.params.categoryId.toString() } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/tickets/:ticketId', async (req, res, next) => {
  try {
    const ticketId = req.params.ticketId.toString();
    const { status, replyBody } = req.body;
    const ticket = await prisma.supportTicket.update({
      where: { id: ticketId },
      data: {
        ...(status ? { status } : {}),
        assignedTo: req.user!.id,
        ...(replyBody
          ? {
              messages: {
                create: {
                  senderId: req.user!.id,
                  body: replyBody,
                },
              },
            }
          : {}),
      },
      include: {
        user: { select: { id: true, email: true, profile: true } },
        messages: { orderBy: { createdAt: 'asc' }, include: { sender: { select: { id: true, email: true, role: true, profile: true } } } },
      },
    });

    await dispatchNotification(prisma, {
      userId: ticket.userId,
      type: 'SUPPORT_TICKET_UPDATED',
      titleEn: `Support Ticket Updated (${ticket.ticketCode})`,
      titleAr: `تحديث تذكرة الدعم (${ticket.ticketCode})`,
      bodyEn: replyBody || `Status changed to ${ticket.status}`,
      bodyAr: replyBody || `تم تحديث حالة التذكرة إلى ${ticket.status}`,
      deepLink: `/support`,
    });

    res.json({ ticket });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/crm/leads', async (req, res, next) => {
  try {
    const { name, email, phone, company, topic, source = 'MANUAL', status = 'NEW', notes } = req.body;
    if (!name || !email || !topic) return res.status(400).json({ error: 'Name, email, and topic are required' });
    const lead = await prisma.crmLead.create({
      data: { name, email, phone, company, topic, source, status, notes },
    });
    res.status(201).json({ lead });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/crm/leads/:leadId', async (req, res, next) => {
  try {
    const { status, notes } = req.body;
    const lead = await prisma.crmLead.update({
      where: { id: req.params.leadId.toString() },
      data: {
        ...(status ? { status } : {}),
        ...(notes !== undefined ? { notes } : {}),
      },
    });
    res.json({ lead });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/crm/leads/:leadId', async (req, res, next) => {
  try {
    await prisma.crmLead.delete({ where: { id: req.params.leadId.toString() } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/whatsapp/broadcast', async (req, res, next) => {
  try {
    const { target = 'ALL_STUDENTS', messageEn, messageAr } = req.body;
    if (!messageEn) return res.status(400).json({ error: 'Message content is required' });

    const roleFilter =
      target === 'ALL_STUDENTS'
        ? { role: 'STUDENT' as const }
        : target === 'ALL_INSTRUCTORS'
          ? { role: 'INSTRUCTOR' as const }
          : {};

    const users = await prisma.user.findMany({
      where: { status: 'ACTIVE', ...roleFilter },
      select: { id: true, phone: true, whatsappOptIn: true },
    });

    for (const u of users) {
      await dispatchNotification(prisma, {
        userId: u.id,
        type: 'WHATSAPP_ALERT',
        titleEn: 'CODLY WhatsApp & Portal Alert',
        titleAr: 'تنبيه واتساب والمنصة من كودلي',
        bodyEn: messageEn,
        bodyAr: messageAr || messageEn,
        deepLink: '/courses',
      });
    }

    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'WHATSAPP_BROADCAST_SENT',
        entityType: 'Notification',
        entityId: target,
        metadata: {
          recipientsCount: users.length,
          whatsappOptInCount: users.filter((u) => u.whatsappOptIn || u.phone).length,
          messageEn,
        },
      },
    });

    res.status(201).json({
      dispatched: users.length,
      whatsappReachable: users.filter((u) => u.whatsappOptIn || u.phone).length,
    });
  } catch (err) {
    next(err);
  }
});

const promoBannerSchema = z.object({
  messageEn: z.string().trim().min(3),
  messageAr: z.string().trim().min(3),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  promoPrice: z.number().nonnegative().nullable().optional(),
  currency: z.string().trim().min(1).max(10).default('USD'),
  destinationUrl: z.string().trim().nullable().optional(),
  isEnabled: z.boolean().default(true),
  isDismissible: z.boolean().default(true),
});

adminRouter.get('/promo-banners', async (_req, res, next) => {
  try {
    const banners = await prisma.promoBanner.findMany({
      orderBy: { createdAt: 'desc' },
    });
    res.json({ banners });
  } catch (err) {
    next(err);
  }
});

adminRouter.post('/promo-banners', async (req, res, next) => {
  try {
    const parsed = promoBannerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });
    const start = new Date(parsed.data.startsAt);
    const end = new Date(parsed.data.endsAt);
    if (end <= start) return res.status(400).json({ error: 'End datetime must be after start datetime' });

    const banner = await prisma.promoBanner.create({
      data: {
        messageEn: parsed.data.messageEn,
        messageAr: parsed.data.messageAr,
        startsAt: start,
        endsAt: end,
        promoPrice: parsed.data.promoPrice ?? null,
        currency: parsed.data.currency,
        destinationUrl: parsed.data.destinationUrl || null,
        isEnabled: parsed.data.isEnabled,
        isDismissible: parsed.data.isDismissible,
      },
    });
    res.status(201).json({ banner });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/promo-banners/:bannerId', async (req, res, next) => {
  try {
    const bannerId = req.params.bannerId.toString();
    const { messageEn, messageAr, startsAt, endsAt, promoPrice, currency, destinationUrl, isEnabled, isDismissible } = req.body;
    const banner = await prisma.promoBanner.update({
      where: { id: bannerId },
      data: {
        ...(messageEn !== undefined ? { messageEn: String(messageEn) } : {}),
        ...(messageAr !== undefined ? { messageAr: String(messageAr) } : {}),
        ...(startsAt !== undefined ? { startsAt: new Date(startsAt) } : {}),
        ...(endsAt !== undefined ? { endsAt: new Date(endsAt) } : {}),
        ...(promoPrice !== undefined ? { promoPrice: promoPrice === null ? null : Number(promoPrice) } : {}),
        ...(currency !== undefined ? { currency: String(currency) } : {}),
        ...(destinationUrl !== undefined ? { destinationUrl: destinationUrl ? String(destinationUrl) : null } : {}),
        ...(typeof isEnabled === 'boolean' ? { isEnabled } : {}),
        ...(typeof isDismissible === 'boolean' ? { isDismissible } : {}),
      },
    });
    res.json({ banner });
  } catch (err) {
    next(err);
  }
});

adminRouter.delete('/promo-banners/:bannerId', async (req, res, next) => {
  try {
    await prisma.promoBanner.delete({ where: { id: req.params.bannerId.toString() } });
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});
