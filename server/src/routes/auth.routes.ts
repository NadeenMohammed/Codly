import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { z } from 'zod';
import { RoleType } from '@prisma/client';
import { prisma } from '../config/prisma.js';
import { requireAuth } from '../middleware/rbac.middleware.js';
import { generateRefreshToken, hashToken, signAccessToken } from '../utils/tokens.js';
import { dispatchNotification, emitGlobal } from '../services/realtime.service.js';

export const authRouter = Router();

const registerSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(8),
  role: z.enum(['STUDENT', 'INSTRUCTOR', 'PARENT']).default('STUDENT'),
  preferredLanguage: z.enum(['en', 'ar']).default('en'),
});

authRouter.post('/register', async (req, res, next) => {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message });

    const { firstName, lastName, email, password, role, preferredLanguage } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (existing) return res.status(409).json({ error: 'Email already registered' });

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email: email.toLowerCase(),
          passwordHash,
          role: role as RoleType,
          approvalStatus: role === 'PARENT' ? 'APPROVED' : 'PENDING',
          preferredLanguage,
          emailVerifiedAt: new Date(),
          profile: { create: { firstName, lastName, displayName: `${firstName} ${lastName}` } },
          notificationPref: { create: {} },
          ...(role === 'INSTRUCTOR'
            ? {
                instructorProfile: {
                  create: {
                    headline: 'CODLY Educator',
                    biography: 'Passionate technology instructor on CODLY.',
                    expertise: ['Programming'],
                    applicationStatus: 'PENDING',
                  },
                },
              }
            : {}),
        },
        include: { profile: true, instructorProfile: true },
      });

      await dispatchNotification(tx, {
        userId: created.id,
        type: created.approvalStatus === 'PENDING' ? 'ACCOUNT_APPLICATION_RECEIVED' : 'WELCOME',
        titleEn: created.approvalStatus === 'PENDING' ? 'Application received' : 'Welcome to CODLY!',
        titleAr: created.approvalStatus === 'PENDING' ? 'تم استلام طلبك' : 'مرحباً بك في منصة كودلي!',
        bodyEn:
          created.approvalStatus === 'PENDING'
            ? 'Your account is awaiting admin approval. We will notify you when it is reviewed.'
            : 'Your account is active. Start exploring courses and learning paths.',
        bodyAr:
          created.approvalStatus === 'PENDING'
            ? 'حسابك بانتظار موافقة الإدارة. سنخبرك عند مراجعة الطلب.'
            : 'تم تفعيل حسابك بنجاح. ابدأ باستكشاف الدورات والمسارات التعليمية.',
        deepLink: created.approvalStatus === 'PENDING' ? '/login' : '/courses',
      });

      const admins = await tx.user.findMany({
        where: { role: { in: ['ADMIN', 'SUPER_ADMIN'] } },
        select: { id: true },
      });
      for (const admin of admins) {
        await dispatchNotification(tx, {
          userId: admin.id,
          type: 'NEW_ACCOUNT_REGISTERED',
          titleEn: `New ${role === 'INSTRUCTOR' ? 'Instructor' : 'Student'} Registered`,
          titleAr: `تسجيل ${role === 'INSTRUCTOR' ? 'مدرب' : 'طالب'} جديد`,
          bodyEn: `${firstName} ${lastName} (${email.toLowerCase()}) created an account.`,
          bodyAr: `قام ${firstName} ${lastName} (${email.toLowerCase()}) بإنشاء حساب جديد.`,
          deepLink: '/admin',
        });
      }

      await tx.auditLog.create({
        data: {
          actorId: created.id,
          action: 'USER_REGISTERED',
          entityType: 'User',
          entityId: created.id,
          metadata: { role, email: created.email },
        },
      });

      return created;
    });

    emitGlobal('platform:accounts_updated', { userId: user.id, role: user.role });

    const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    const refresh = generateRefreshToken();
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refresh.hash,
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    });

    res.status(201).json({
      pendingApproval: false,
      accessToken,
      refreshToken: refresh.raw,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus,
        preferredLanguage: user.preferredLanguage,
        preferredTheme: user.preferredTheme,
        profile: user.profile,
        instructorProfile: user.instructorProfile,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', async (req, res, next) => {
  try {
    const schema = z.object({ email: z.string().email(), password: z.string().min(1) });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Invalid credentials format' });

    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.toLowerCase() },
      include: { profile: true, instructorProfile: true },
    });

    if (!user || !user.passwordHash) return res.status(401).json({ error: 'Invalid email or password' });
    if (user.status !== 'ACTIVE') return res.status(403).json({ error: 'Your account is not active' });
    if (user.approvalStatus === 'REJECTED') {
      return res.status(403).json({ error: 'Your account application was not approved' });
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) return res.status(401).json({ error: 'Invalid email or password' });

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    const refresh = generateRefreshToken();
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refresh.hash,
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    });

    res.json({
      accessToken,
      refreshToken: refresh.raw,
      user: {
        id: user.id,
        email: user.email,
        role: user.role,
        approvalStatus: user.approvalStatus,
        preferredLanguage: user.preferredLanguage,
        preferredTheme: user.preferredTheme,
        profile: user.profile,
        instructorProfile: user.instructorProfile,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/refresh', async (req, res, next) => {
  try {
    const token = req.body.refreshToken;
    if (!token) return res.status(401).json({ error: 'Refresh token required' });
    const hashed = hashToken(token);
    const stored = await prisma.refreshToken.findUnique({ where: { tokenHash: hashed }, include: { user: true } });

    if (
      !stored ||
      stored.revokedAt ||
      stored.expiresAt < new Date() ||
      stored.user.status !== 'ACTIVE' ||
      stored.user.approvalStatus === 'REJECTED'
    ) {
      return res.status(401).json({ error: 'Invalid or expired refresh token' });
    }

    await prisma.refreshToken.update({ where: { id: stored.id }, data: { revokedAt: new Date() } });
    const nextRefresh = generateRefreshToken();
    await prisma.refreshToken.create({
      data: {
        userId: stored.userId,
        tokenHash: nextRefresh.hash,
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    });

    const accessToken = signAccessToken({
      sub: stored.user.id,
      email: stored.user.email,
      role: stored.user.role,
    });
    res.json({ accessToken, refreshToken: nextRefresh.raw });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/forgot-password', async (req, res, next) => {
  try {
    const email = z.string().email().parse(req.body.email).toLowerCase();
    const user = await prisma.user.findUnique({ where: { email } });
    if (user) {
      const raw = crypto.randomBytes(24).toString('hex');
      await prisma.user.update({
        where: { id: user.id },
        data: { resetTokenHash: hashToken(raw), resetTokenExpiresAt: new Date(Date.now() + 3600000) },
      });
    }
    res.json({ message: 'If that email exists in CODLY, password reset instructions have been sent.' });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/me', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      include: { profile: true, instructorProfile: true, notificationPref: true },
    });
    res.json({ user });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/profile', requireAuth, async (req, res, next) => {
  try {
    const { firstName, lastName, avatarUrl, bio, preferredLanguage, preferredTheme } = req.body;
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...(preferredLanguage ? { preferredLanguage } : {}),
        ...(preferredTheme ? { preferredTheme } : {}),
        profile: {
          update: {
            ...(firstName ? { firstName } : {}),
            ...(lastName ? { lastName } : {}),
            ...(avatarUrl !== undefined ? { avatarUrl } : {}),
            ...(bio !== undefined ? { bio } : {}),
          },
        },
      },
      include: { profile: true },
    });
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});
