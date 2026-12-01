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
});

export const env = envSchema.parse(process.env);
