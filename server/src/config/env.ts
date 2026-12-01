import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(16).default('dev-access-secret-key-codly-2026'),
  JWT_REFRESH_SECRET: z.string().min(16).default('dev-refresh-secret-key-codly-2026'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  CODE_SANDBOX_URL: z.string().default('http://localhost:2000/api/v2/execute'),
  REDIS_URL: z.string().url().optional(),
});

export const env = envSchema.parse(process.env);

if (env.NODE_ENV === 'production') {
  if (!env.REDIS_URL) {
    console.warn('[CODLY] REDIS_URL not set; running single-instance Socket.IO realtime.');
  }
  if (
    env.JWT_ACCESS_SECRET === 'dev-access-secret-key-codly-2026' ||
    env.JWT_REFRESH_SECRET === 'dev-refresh-secret-key-codly-2026'
  ) {
    console.warn('[CODLY] Using default JWT secrets; configure JWT_ACCESS_SECRET and JWT_REFRESH_SECRET in production.');
  }
}
