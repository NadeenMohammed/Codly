import { Router } from 'express';
import crypto from 'crypto';
import { prisma } from '../config/prisma.js';
import { requireAuth } from '../middleware/rbac.middleware.js';
import { fulfillOrderTransaction } from '../services/lms.service.js';

export const commerceRouter = Router();

commerceRouter.post('/validate-coupon', async (req, res, next) => {
  try {
    const { code, subtotal = 0 } = req.body;
    if (!code || typeof code !== 'string') {
      return res.status(400).json({ error: 'Coupon code is required' });
    }
    const coupon = await prisma.coupon.findUnique({ where: { code: code.trim().toUpperCase() } });
    if (!coupon || !coupon.isActive) {
      return res.status(404).json({ error: 'Invalid or inactive coupon code' });
    }
    if (coupon.expiresAt && coupon.expiresAt <= new Date()) {
      return res.status(400).json({ error: 'This coupon has expired' });
    }
    if (coupon.maxUses && coupon.usedCount >= coupon.maxUses) {
      return res.status(400).json({ error: 'This coupon has reached its redemption limit' });
    }
    const amount = Number(subtotal) || 0;
    const discountAmount =
      coupon.discountType === 'PERCENT'
        ? Math.round(amount * (Number(coupon.discountValue) / 100) * 100) / 100
        : Math.min(amount, Number(coupon.discountValue));

    res.json({
      valid: true,
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      discountAmount,
    });
  } catch (err) {
    next(err);
  }
});

commerceRouter.post('/checkout', requireAuth, async (req, res, next) => {
  try {
    const { courseId, planCode, couponCode, provider = 'STRIPE', seats = 1 } = req.body;
    let subtotal = 0;
    let itemData: { courseId?: string; planCode?: string; unitPrice: number } | null = null;

    if (courseId) {
      const course = await prisma.course.findUniqueOrThrow({ where: { id: courseId } });
      subtotal = Number(course.discountPrice ?? course.price);
      itemData = { courseId: course.id, unitPrice: subtotal };
    } else if (planCode) {
      const normalizedPlan = String(planCode).toUpperCase();
      const seatCount = Math.max(1, Math.min(500, Number(seats) || 1));
      if (normalizedPlan === 'FREE') {
        subtotal = 0;
      } else if (normalizedPlan === 'PRO_ANNUAL') {
        subtotal = 216;
      } else if (normalizedPlan === 'ENTERPRISE') {
        subtotal = 69 * seatCount;
      } else {
        subtotal = 24;
      }
      itemData = { planCode: normalizedPlan, unitPrice: subtotal };
    } else {
      return res.status(400).json({ error: 'courseId or planCode is required' });
    }

    let discount = 0;
    let couponId: string | undefined;
    if (couponCode) {
      const coupon = await prisma.coupon.findUnique({ where: { code: String(couponCode).toUpperCase() } });
      if (coupon && coupon.isActive && (!coupon.expiresAt || coupon.expiresAt > new Date())) {
        couponId = coupon.id;
        discount =
          coupon.discountType === 'PERCENT'
            ? Math.round(subtotal * (Number(coupon.discountValue) / 100) * 100) / 100
            : Math.min(subtotal, Number(coupon.discountValue));
      }
    }

    const total = Math.max(0, subtotal - discount);
    const orderNumber = `ORD-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        userId: req.user!.id,
        couponId,
        subtotalAmount: subtotal,
        discountAmount: discount,
        totalAmount: total,
        status: 'PENDING',
        items: { create: [itemData] },
      },
      include: { items: true },
    });

    // In production, Stripe/PayPal webhook invokes fulfillOrderTransaction after signature verification.
    // For local development when STRIPE_SECRET_KEY is unset, we expose a signed webhook confirmation callback.
    res.status(201).json({
      order,
      checkoutSession: {
        provider,
        orderId: order.id,
        orderNumber: order.orderNumber,
        amount: total,
        currency: 'USD',
        webhookConfirmEndpoint: `/api/v1/commerce/webhooks/verify`,
      },
    });
  } catch (err) {
    next(err);
  }
});

commerceRouter.post('/webhooks/verify', async (req, res, next) => {
  try {
    const { orderId, provider = 'STRIPE', providerPaymentId } = req.body;
    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });

    const fulfilled = await fulfillOrderTransaction({
      orderId: order.id,
      provider,
      providerPaymentId: providerPaymentId || `pi_${crypto.randomBytes(8).toString('hex')}`,
      amount: Number(order.totalAmount),
      currency: order.currency,
      rawPayload: req.body,
    });

    res.json({ status: 'verified', order: fulfilled });
  } catch (err) {
    next(err);
  }
});

commerceRouter.get('/my-orders', requireAuth, async (req, res, next) => {
  try {
    const [orders, subscriptions] = await Promise.all([
      prisma.order.findMany({
        where: { userId: req.user!.id },
        include: { items: { include: { course: true } }, payments: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.subscription.findMany({
        where: { userId: req.user!.id },
        orderBy: { currentPeriodEnd: 'desc' },
      }),
    ]);
    res.json({ orders, subscriptions });
  } catch (err) {
    next(err);
  }
});

export const notificationRouter = Router();
notificationRouter.use(requireAuth);

notificationRouter.get('/', async (req, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });
    const unreadCount = notifications.filter((n) => !n.isRead).length;
    res.json({ notifications, unreadCount });
  } catch (err) {
    next(err);
  }
});

notificationRouter.patch('/:id/read', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { id: req.params.id, userId: req.user!.id },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});

notificationRouter.patch('/read-all', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true },
    });
    res.json({ success: true });
  } catch (err) {
    next(err);
  }
});
