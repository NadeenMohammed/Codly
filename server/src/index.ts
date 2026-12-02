import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { Server as SocketServer } from 'socket.io';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { verifyAccessToken } from './utils/tokens.js';
import { setSocketServer, markUserOnline, markUserOffline, emitToUser } from './services/realtime.service.js';
import { authRouter } from './routes/auth.routes.js';
import { publicRouter } from './routes/public.routes.js';
import { studentRouter } from './routes/student.routes.js';
import { instructorRouter } from './routes/instructor.routes.js';
import { adminRouter } from './routes/admin.routes.js';
import { parentRouter, supportRouter } from './routes/parent-support.routes.js';
import { commerceRouter, notificationRouter } from './routes/commerce-notif.routes.js';
import { messagesRouter } from './routes/messages.routes.js';

const app = express();
const server = http.createServer(app);

const configuredOrigins = env.CLIENT_URL.split(',')
  .map((url) => url.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    ...configuredOrigins,
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
  ])
);

const corsOriginCheck = (origin: string | undefined, callback: (err: Error | null, allow?: boolean) => void) => {
  if (!origin) return callback(null, true);
  const normalized = origin.replace(/\/+$/, '');
  if (allowedOrigins.includes(normalized) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(normalized)) {
    return callback(null, true);
  }
  return callback(new Error(`Origin ${origin} not allowed by CORS`));
};

const io = new SocketServer(server, {
  cors: { origin: corsOriginCheck, credentials: true },
});

let realtimeInitialization: Promise<void> | undefined;

function ensureRealtimeReady() {
  if (!realtimeInitialization) {
    realtimeInitialization = (async () => {
      if (env.REDIS_URL) {
        try {
          const redisPkg = 'redis';
          const adapterPkg = '@socket.io/redis-adapter';
          const { createClient } = await import(redisPkg);
          const { createAdapter } = await import(adapterPkg);
          const publisher = createClient({ url: env.REDIS_URL });
          const subscriber = publisher.duplicate();
          publisher.on('error', (error: unknown) => console.error('[Redis publisher error]:', error));
          subscriber.on('error', (error: unknown) => console.error('[Redis subscriber error]:', error));
          await Promise.all([publisher.connect(), subscriber.connect()]);
          io.adapter(createAdapter(publisher, subscriber));
        } catch (err) {
          console.warn('[Realtime] Redis adapter unavailable, falling back to in-memory Socket.IO:', err);
        }
      }
      setSocketServer(io);
    })();
  }
  return realtimeInitialization;
}

io.use((socket, next) => {
  void ensureRealtimeReady()
    .then(() => {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next();
      }
      try {
        const payload = verifyAccessToken(token);
        socket.data.userId = payload.sub;
        next();
      } catch {
        next();
      }
    })
    .catch((error: unknown) => next(error instanceof Error ? error : new Error(String(error))));
});

io.on('connection', (socket) => {
  const uid = socket.data.userId as string | undefined;
  if (uid) {
    socket.join(`user:${uid}`);
    markUserOnline(uid, socket.id);

    socket.on('dm:typing', async (payload: { conversationId?: string; isTyping?: boolean }) => {
      try {
        if (!payload?.conversationId) return;
        const conv = await prisma.directConversation.findUnique({
          where: { id: String(payload.conversationId) },
          select: { id: true, instructorId: true, studentId: true },
        });
        if (!conv || (conv.instructorId !== uid && conv.studentId !== uid)) return;
        const recipientId = conv.instructorId === uid ? conv.studentId : conv.instructorId;
        emitToUser(recipientId, 'dm:typing', {
          conversationId: conv.id,
          userId: uid,
          isTyping: Boolean(payload.isTyping),
        });
      } catch {
        // Ignore invalid typing payload
      }
    });

    socket.on('disconnect', () => {
      markUserOffline(uid, socket.id);
    });
  }
});

app.use(helmet());
app.use(cors({ origin: corsOriginCheck, credentials: true }));
app.use(cookieParser());
app.use((_req, _res, next) => {
  void ensureRealtimeReady()
    .then(() => next())
    .catch((error: unknown) => next(error instanceof Error ? error : new Error(String(error))));
});
app.use(express.json({ limit: '150mb' }));
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get('/api/v1/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', brand: 'CODLY', database: 'mysql', timestamp: new Date().toISOString() });
  } catch (err) {
    console.error('[Healthcheck DB Error]:', err);
    res.status(503).json({ status: 'error', brand: 'CODLY', database: 'unavailable' });
  }
});

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/public', publicRouter);
app.use('/api/v1/student', studentRouter);
app.use('/api/v1/instructor', instructorRouter);
app.use('/api/v1/admin', adminRouter);
app.use('/api/v1/parent', parentRouter);
app.use('/api/v1/support', supportRouter);
app.use('/api/v1/commerce', commerceRouter);
app.use('/api/v1/notifications', notificationRouter);
app.use('/api/v1/messages', messagesRouter);

app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[CODLY API Error]:', err);

  if (err instanceof ZodError) {
    return res.status(400).json({
      error: err.issues[0]?.message || 'Invalid request data',
    });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        const target = Array.isArray(err.meta?.target) ? err.meta.target.join(', ') : String(err.meta?.target || 'field');
        return res.status(409).json({
          error: `A record with this ${target} already exists.`,
          code: err.code,
        });
      }
      case 'P2025':
        return res.status(404).json({
          error: 'The requested record was not found.',
          code: err.code,
        });
      case 'P2003':
        return res.status(400).json({
          error: 'Invalid reference: related record does not exist.',
          code: err.code,
        });
      case 'P2000':
        return res.status(400).json({
          error: 'One of the provided values exceeds the maximum allowed length.',
          code: err.code,
        });
      case 'P2024':
        return res.status(503).json({
          error: 'Database connection pool timeout. Please try again shortly.',
          code: err.code,
        });
      default:
        return res.status(400).json({
          error: 'Database request error. Please verify your input.',
          code: err.code,
        });
    }
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    return res.status(400).json({ error: 'Invalid database query parameters.' });
  }

  if (
    err instanceof Prisma.PrismaClientInitializationError ||
    err instanceof Prisma.PrismaClientRustPanicError
  ) {
    return res.status(503).json({
      error: 'Database service is temporarily unavailable. Please try again.',
    });
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  res.status(500).json({ error: message });
});

if (process.env.VERCEL !== '1') {
  server.listen(env.PORT, () => {
    console.log(`CODLY Unified LMS Server running on http://localhost:${env.PORT}`);
  });
}

export default app;
