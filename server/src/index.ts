import http from 'http';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { Server as SocketServer } from 'socket.io';
import { env } from './config/env.js';
import { verifyAccessToken } from './utils/tokens.js';
import { setSocketServer } from './services/realtime.service.js';
import { authRouter } from './routes/auth.routes.js';
import { publicRouter } from './routes/public.routes.js';
import { studentRouter } from './routes/student.routes.js';
import { instructorRouter } from './routes/instructor.routes.js';
import { adminRouter } from './routes/admin.routes.js';
import { parentRouter, supportRouter } from './routes/parent-support.routes.js';
import { commerceRouter, notificationRouter } from './routes/commerce-notif.routes.js';

const app = express();
const server = http.createServer(app);

const allowedOrigins = Array.from(
  new Set([
    env.CLIENT_URL,
    'http://localhost:5173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:5174',
  ])
);

const io = new SocketServer(server, {
  cors: { origin: allowedOrigins, credentials: true },
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    // Allow read-only public catalog broadcast listeners without joining private user rooms
    return next();
  }
  try {
    const payload = verifyAccessToken(token);
    socket.data.userId = payload.sub;
    next();
  } catch {
    next();
  }
});

io.on('connection', (socket) => {
  if (socket.data.userId) {
    socket.join(`user:${socket.data.userId}`);
  }
});

setSocketServer(io);

app.use(helmet());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '5mb' }));
app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 500,
    standardHeaders: true,
    legacyHeaders: false,
  })
);

app.get('/api/v1/health', (_req, res) => {
  res.json({ status: 'ok', brand: 'CODLY', timestamp: new Date().toISOString() });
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

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  console.error('[CODLY API Error]:', err);
  res.status(500).json({ error: err.message || 'Internal server error' });
});

server.listen(env.PORT, () => {
  console.log(`CODLY Unified LMS Server running on http://localhost:${env.PORT}`);
});
