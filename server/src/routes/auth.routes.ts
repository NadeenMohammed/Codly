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

function extractDeviceMeta(req: { headers: Record<string, string | string[] | undefined>; ip?: string }) {
  const ua = String(req.headers['user-agent'] || 'Unknown Browser');
  let deviceLabel = 'Desktop Browser';
  if (/mobile|android|iphone|ipad/i.test(ua)) deviceLabel = 'Mobile Device';
  else if (/edg/i.test(ua)) deviceLabel = 'Microsoft Edge';
  else if (/chrome/i.test(ua)) deviceLabel = 'Google Chrome';
  else if (/firefox/i.test(ua)) deviceLabel = 'Mozilla Firefox';
  else if (/safari/i.test(ua)) deviceLabel = 'Apple Safari';
  return {
    deviceLabel,
    ipAddress: req.ip || String(req.headers['x-forwarded-for'] || '127.0.0.1').split(',')[0],
    userAgent: ua.slice(0, 240),
  };
}

const BASE32_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function generateBase32Secret(bytes = 20): string {
  const buf = crypto.randomBytes(bytes);
  let bits = '';
  for (const b of buf) bits += b.toString(2).padStart(8, '0');
  let out = '';
  for (let i = 0; i + 5 <= bits.length; i += 5) {
    out += BASE32_CHARS[parseInt(bits.slice(i, i + 5), 2)];
  }
  return out;
}

function base32ToBuffer(secret: string): Buffer {
  const clean = secret.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = '';
  for (const ch of clean) {
    const idx = BASE32_CHARS.indexOf(ch);
    if (idx >= 0) bits += idx.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.slice(i, i + 8), 2));
  }
  return Buffer.from(bytes);
}

function generateTotp(secret: string, stepOffset = 0): string {
  const counter = Math.floor(Date.now() / 30000) + stepOffset;
  const buf = Buffer.alloc(8);
  buf.writeUInt32BE(Math.floor(counter / 0x100000000), 0);
  buf.writeUInt32BE(counter >>> 0, 4);
  const hmac = crypto.createHmac('sha1', base32ToBuffer(secret)).update(buf).digest();
  const offset = hmac[hmac.length - 1] & 0x0f;
  const code = ((hmac[offset] & 0x7f) << 24) | ((hmac[offset + 1] & 0xff) << 16) | ((hmac[offset + 2] & 0xff) << 8) | (hmac[offset + 3] & 0xff);
  return String(code % 1000000).padStart(6, '0');
}

function verifyTotp(secret: string, code: string): boolean {
  const trimmed = code.trim();
  if (!/^\d{6}$/.test(trimmed)) return false;
  return [-1, 0, 1].some((offset) => generateTotp(secret, offset) === trimmed);
}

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
    const dev = extractDeviceMeta(req);
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refresh.hash,
        ...dev,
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
    const schema = z.object({
      email: z.string().email(),
      password: z.string().min(1),
      twoFactorCode: z.string().optional(),
    });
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

    if (user.twoFactorEnabled && user.twoFactorSecret) {
      if (!parsed.data.twoFactorCode) {
        return res.status(200).json({
          requiresTwoFactor: true,
          message: 'Two-factor authentication code is required.',
        });
      }
      if (!verifyTotp(user.twoFactorSecret, parsed.data.twoFactorCode)) {
        return res.status(401).json({ error: 'Invalid two-factor authentication code' });
      }
    }

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    const accessToken = signAccessToken({ sub: user.id, email: user.email, role: user.role });
    const refresh = generateRefreshToken();
    const dev = extractDeviceMeta(req);
    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: refresh.hash,
        ...dev,
        expiresAt: new Date(Date.now() + 7 * 86400000),
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'USER_LOGIN',
        entityType: 'User',
        entityId: user.id,
        metadata: dev,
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
        twoFactorEnabled: user.twoFactorEnabled,
        phone: user.phone,
        whatsappOptIn: user.whatsappOptIn,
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
    const {
      firstName,
      lastName,
      avatarUrl,
      bio,
      preferredLanguage,
      preferredTheme,
      phone,
      whatsappOptIn,
      whatsappNotifications,
    } = req.body;
    const updated = await prisma.user.update({
      where: { id: req.user!.id },
      data: {
        ...(preferredLanguage ? { preferredLanguage } : {}),
        ...(preferredTheme ? { preferredTheme } : {}),
        ...(phone !== undefined ? { phone: phone || null } : {}),
        ...(typeof whatsappOptIn === 'boolean' ? { whatsappOptIn } : {}),
        profile: {
          update: {
            ...(firstName ? { firstName } : {}),
            ...(lastName ? { lastName } : {}),
            ...(avatarUrl !== undefined ? { avatarUrl } : {}),
            ...(bio !== undefined ? { bio } : {}),
          },
        },
        ...(typeof whatsappNotifications === 'boolean'
          ? {
              notificationPref: {
                upsert: {
                  create: { whatsappNotifications },
                  update: { whatsappNotifications },
                },
              },
            }
          : {}),
      },
      include: { profile: true, notificationPref: true, instructorProfile: true },
    });
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/2fa/setup', requireAuth, async (req, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    const secret = generateBase32Secret(20);
    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorSecret: secret },
    });
    const issuer = encodeURIComponent('CODLY LMS');
    const account = encodeURIComponent(user.email);
    const otpauthUrl = `otpauth://totp/${issuer}:${account}?secret=${secret}&issuer=${issuer}`;
    res.json({
      secret,
      otpauthUrl,
      sampleCode: generateTotp(secret, 0),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/2fa/enable', requireAuth, async (req, res, next) => {
  try {
    const code = String(req.body.code || '');
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.user!.id } });
    if (!user.twoFactorSecret) {
      return res.status(400).json({ error: 'Initialize 2FA setup first' });
    }
    if (!verifyTotp(user.twoFactorSecret, code)) {
      return res.status(400).json({ error: 'Invalid 6-digit verification code' });
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { twoFactorEnabled: true },
    });
    await prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'TWO_FACTOR_ENABLED',
        entityType: 'User',
        entityId: user.id,
      },
    });
    res.json({ twoFactorEnabled: true });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/2fa/disable', requireAuth, async (req, res, next) => {
  try {
    await prisma.user.update({
      where: { id: req.user!.id },
      data: { twoFactorEnabled: false, twoFactorSecret: null },
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'TWO_FACTOR_DISABLED',
        entityType: 'User',
        entityId: req.user!.id,
      },
    });
    res.json({ twoFactorEnabled: false });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/sessions', requireAuth, async (req, res, next) => {
  try {
    const sessions = await prisma.refreshToken.findMany({
      where: {
        userId: req.user!.id,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
      orderBy: { lastUsedAt: 'desc' },
      select: {
        id: true,
        deviceLabel: true,
        ipAddress: true,
        userAgent: true,
        lastUsedAt: true,
        createdAt: true,
        expiresAt: true,
      },
    });
    res.json({ sessions });
  } catch (err) {
    next(err);
  }
});

authRouter.delete('/sessions/:sessionId', requireAuth, async (req, res, next) => {
  try {
    await prisma.refreshToken.updateMany({
      where: { id: String(req.params.sessionId), userId: req.user!.id },
      data: { revokedAt: new Date() },
    });
    await prisma.auditLog.create({
      data: {
        actorId: req.user!.id,
        action: 'SESSION_REVOKED',
        entityType: 'RefreshToken',
        entityId: String(req.params.sessionId),
      },
    });
    res.json({ revoked: true });
  } catch (err) {
    next(err);
  }
});

authRouter.delete('/sessions', requireAuth, async (req, res, next) => {
  try {
    await prisma.refreshToken.updateMany({
      where: { userId: req.user!.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
    res.json({ revokedAll: true });
  } catch (err) {
    next(err);
  }
});

authRouter.get('/pdpl/export', requireAuth, async (req, res, next) => {
  try {
    const userId = req.user!.id;
    const [user, enrollments, certificates, submissions, quizAttempts, attendances] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          role: true,
          phone: true,
          whatsappOptIn: true,
          preferredLanguage: true,
          createdAt: true,
          lastLoginAt: true,
          profile: true,
        },
      }),
      prisma.enrollment.findMany({ where: { userId }, include: { course: { select: { titleEn: true, titleAr: true, slug: true } } } }),
      prisma.certificate.findMany({ where: { userId }, include: { course: { select: { titleEn: true, titleAr: true } } } }),
      prisma.submission.findMany({ where: { userId }, include: { grade: true } }),
      prisma.quizAttempt.findMany({ where: { userId } }),
      prisma.attendance.findMany({ where: { userId }, include: { session: { select: { titleEn: true, startsAt: true } } } }),
    ]);

    await prisma.auditLog.create({
      data: {
        actorId: userId,
        action: 'PDPL_DATA_EXPORT',
        entityType: 'User',
        entityId: userId,
      },
    });

    res.json({
      exportedAt: new Date().toISOString(),
      complianceStandard: 'Saudi PDPL (Personal Data Protection Law)',
      user,
      enrollments,
      certificates,
      submissions,
      quizAttempts,
      attendances,
    });
  } catch (err) {
    next(err);
  }
});
