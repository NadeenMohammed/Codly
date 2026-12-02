import crypto from 'crypto';
import { prisma } from '../config/prisma.js';
import { dispatchNotification, emitGlobal } from './realtime.service.js';

export async function syncCourseProgressAndCertificate(userId: string, courseId: string) {
  return prisma.$transaction(async (tx) => {
    const [requiredLessons, settings] = await Promise.all([
      tx.lesson.findMany({
        where: { section: { courseId }, isRequired: true },
        select: { id: true },
      }),
      tx.platformSettings.findUnique({ where: { id: 'default' } }),
    ]);

    const completedCount = await tx.lessonProgress.count({
      where: {
        userId,
        lessonId: { in: requiredLessons.map((l) => l.id) },
        isCompleted: true,
      },
    });

    const total = requiredLessons.length;
    const progressPct = total === 0 ? 100 : Math.round((completedCount / total) * 1000) / 10;
    const minRequired = settings?.certMinProgressPct ?? 100;
    const isCompleted = progressPct >= minRequired;

    const enrollment = await tx.enrollment.update({
      where: { userId_courseId: { userId, courseId } },
      data: {
        progressPct,
        completedAt: progressPct >= 100 ? new Date() : null,
        lastAccessedAt: new Date(),
      },
      include: { course: true },
    });

    let certificate = null;
    if (isCompleted) {
      certificate = await tx.certificate.findUnique({
        where: { userId_courseId_type: { userId, courseId, type: 'COMPLETION' } },
      });

      if (!certificate) {
        const certificateCode = `CODLY-${new Date().getFullYear()}-${crypto
          .randomBytes(3)
          .toString('hex')
          .toUpperCase()}`;

        certificate = await tx.certificate.create({
          data: {
            userId,
            courseId,
            certificateCode,
            type: 'COMPLETION',
            scorePct: progressPct,
            metadata: {
              academyNameEn: settings?.academyNameEn ?? 'CODLY Academy',
              academyNameAr: settings?.academyNameAr ?? 'أكاديمية كودلي',
            },
          },
        });

        await dispatchNotification(tx, {
          userId,
          type: 'CERTIFICATE_ISSUED',
          titleEn: 'Completion Certificate Unlocked!',
          titleAr: 'تم إصدار شهادة إتمام الدورة!',
          bodyEn: `Congratulations! You completed ${enrollment.course.titleEn}. Certificate ID: ${certificateCode}`,
          bodyAr: `تهانينا! لقد أتممت دورة ${enrollment.course.titleAr}. رقم الشهادة: ${certificateCode}`,
          deepLink: `/verify/${certificateCode}`,
        });
      }
    }

    return { enrollment, certificate };
  });
}

export async function issueTypedCertificate(params: {
  userId: string;
  courseId: string;
  type: 'COMPLETION' | 'ATTENDANCE' | 'EXAM_PASS';
  scorePct?: number;
}) {
  const { userId, courseId, type, scorePct } = params;
  const existing = await prisma.certificate.findUnique({
    where: { userId_courseId_type: { userId, courseId, type } },
  });
  if (existing) return existing;

  const [course, settings] = await Promise.all([
    prisma.course.findUnique({ where: { id: courseId } }),
    prisma.platformSettings.findUnique({ where: { id: 'default' } }),
  ]);
  if (!course) return null;

  const prefix = type === 'ATTENDANCE' ? 'ATT' : type === 'EXAM_PASS' ? 'EXM' : 'CODLY';
  const certificateCode = `${prefix}-${new Date().getFullYear()}-${crypto
    .randomBytes(3)
    .toString('hex')
    .toUpperCase()}`;

  const cert = await prisma.certificate.create({
    data: {
      userId,
      courseId,
      certificateCode,
      type,
      scorePct: scorePct ?? null,
      metadata: {
        academyNameEn: settings?.academyNameEn ?? 'CODLY Academy',
        academyNameAr: settings?.academyNameAr ?? 'أكاديمية كودلي',
      },
    },
  });

  const typeLabelEn =
    type === 'ATTENDANCE' ? 'Attendance Certificate' : type === 'EXAM_PASS' ? 'Exam Excellence Certificate' : 'Completion Certificate';
  const typeLabelAr =
    type === 'ATTENDANCE' ? 'شهادة حضور' : type === 'EXAM_PASS' ? 'شهادة اجتياز الاختبار' : 'شهادة إتمام';

  await dispatchNotification(prisma, {
    userId,
    type: 'CERTIFICATE_ISSUED',
    titleEn: `${typeLabelEn} Issued!`,
    titleAr: `تم إصدار ${typeLabelAr}!`,
    bodyEn: `Your ${typeLabelEn} for ${course.titleEn} is ready. Serial: ${certificateCode}`,
    bodyAr: `شهادتك (${typeLabelAr}) لدورة ${course.titleAr} جاهزة. الرقم التسلسلي: ${certificateCode}`,
    deepLink: `/verify/${certificateCode}`,
  });

  return cert;
}

export async function fulfillOrderTransaction(params: {
  orderId: string;
  provider: string;
  providerPaymentId: string;
  amount: number;
  currency: string;
  rawPayload?: unknown;
}) {
  const result = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findUniqueOrThrow({
      where: { id: params.orderId },
      include: { items: { include: { course: true } }, user: true },
    });

    if (order.status === 'PAID') return order;

    await tx.payment.create({
      data: {
        orderId: order.id,
        userId: order.userId,
        provider: params.provider,
        providerPaymentId: params.providerPaymentId,
        amount: params.amount,
        currency: params.currency,
        status: 'COMPLETED',
        invoiceUrl: `/api/v1/payments/invoices/${order.orderNumber}`,
        rawWebhookPayload: (params.rawPayload ?? {}) as object,
      },
    });

    await tx.order.update({
      where: { id: order.id },
      data: { status: 'PAID' },
    });

    if (order.couponId) {
      await tx.coupon.update({
        where: { id: order.couponId },
        data: { usedCount: { increment: 1 } },
      });
    }

    for (const item of order.items) {
      if (item.courseId && item.course) {
        await tx.enrollment.upsert({
          where: { userId_courseId: { userId: order.userId, courseId: item.courseId } },
          create: { userId: order.userId, courseId: item.courseId },
          update: {},
        });

        await dispatchNotification(tx, {
          userId: order.userId,
          type: 'ENROLLMENT_CONFIRMED',
          titleEn: `Enrolled: ${item.course.titleEn}`,
          titleAr: `تم التسجيل: ${item.course.titleAr}`,
          bodyEn: 'Your payment is verified and your course is ready.',
          bodyAr: 'تم تأكيد عملية الدفع وأصبحت الدورة متاحة لك الآن.',
          deepLink: `/student/learn/${item.course.slug}`,
        });

        await dispatchNotification(tx, {
          userId: item.course.instructorId,
          type: 'NEW_ENROLLMENT',
          titleEn: 'New Student Enrolled',
          titleAr: 'تسجيل طالب جديد',
          bodyEn: `${order.user.email} enrolled in ${item.course.titleEn}.`,
          bodyAr: `انضم الطالب ${order.user.email} إلى دورتك ${item.course.titleAr}.`,
          deepLink: `/instructor/courses`,
        });
      } else if (item.planCode) {
        const days = item.planCode.includes('ANNUAL') ? 365 : 30;
        const now = new Date();
        const end = new Date(now.getTime() + days * 86400000);
        await tx.subscription.create({
          data: {
            userId: order.userId,
            planCode: item.planCode,
            provider: params.provider,
            providerSubscriptionId: `sub_${params.providerPaymentId}`,
            status: 'ACTIVE',
            currentPeriodStart: now,
            currentPeriodEnd: end,
          },
        });
      }
    }

    await tx.auditLog.create({
      data: {
        actorId: order.userId,
        action: 'ORDER_COMPLETED',
        entityType: 'Order',
        entityId: order.id,
        metadata: { orderNumber: order.orderNumber, amount: params.amount },
      },
    });

    return order;
  });

  emitGlobal('platform:metrics_updated', { type: 'NEW_SALE' });
  return result;
}

const LIVE_CHAT_TITLE = '__COURSE_LIVE_CHAT__';

export async function getCourseLiveChat(courseId: string) {
  const thread = await prisma.discussion.findFirst({
    where: { courseId, body: LIVE_CHAT_TITLE },
    include: {
      replies: {
        orderBy: { createdAt: 'asc' },
        include: { user: { select: { id: true, email: true, role: true, profile: true } } },
      },
    },
  });
  return thread?.replies ?? [];
}

export async function postCourseLiveChatMessage(params: {
  courseId: string;
  senderId: string;
  body: string;
}) {
  const { courseId, senderId, body } = params;
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: { enrollments: { select: { userId: true } } },
  });
  if (!course) return null;

  let thread = await prisma.discussion.findFirst({
    where: { courseId, body: LIVE_CHAT_TITLE },
  });
  if (!thread) {
    thread = await prisma.discussion.create({
      data: {
        courseId,
        userId: course.instructorId,
        body: LIVE_CHAT_TITLE,
      },
    });
  }

  const reply = await prisma.discussionReply.create({
    data: { discussionId: thread.id, userId: senderId, body },
    include: { user: { select: { id: true, email: true, role: true, profile: true } } },
  });

  const senderName = reply.user.profile?.displayName || reply.user.email;
  const isFromInstructor = senderId === course.instructorId || reply.user.role === 'INSTRUCTOR';

  if (isFromInstructor) {
    for (const enr of course.enrollments) {
      if (enr.userId === senderId) continue;
      await dispatchNotification(prisma, {
        userId: enr.userId,
        type: 'LIVE_CHAT_MESSAGE',
        titleEn: `Instructor Chat (${course.titleEn})`,
        titleAr: `رسالة جديدة من المدرب (${course.titleAr})`,
        bodyEn: `${senderName}: ${body.slice(0, 120)}`,
        bodyAr: `${senderName}: ${body.slice(0, 120)}`,
        deepLink: `/student/learn/${course.slug}`,
      });
    }
  } else {
    await dispatchNotification(prisma, {
      userId: course.instructorId,
      type: 'LIVE_CHAT_MESSAGE',
      titleEn: `Student Chat (${course.titleEn})`,
      titleAr: `رسالة دردشة من طالب (${course.titleAr})`,
      bodyEn: `${senderName}: ${body.slice(0, 120)}`,
      bodyAr: `${senderName}: ${body.slice(0, 120)}`,
      deepLink: `/instructor?section=students`,
    });
  }

  emitGlobal('chat:message', { courseId, reply });
  return reply;
}
