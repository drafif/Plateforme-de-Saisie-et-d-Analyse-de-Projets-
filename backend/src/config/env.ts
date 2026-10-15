import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();
process.env.TZ = 'UTC';

const EnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']),
  PORT: z.string().default('5000'),
  TZ: z.literal('UTC'),

  DATABASE_URL: z.string().min(1, 'DATABASE_URL est requis'),

  JWT_SECRET: z
    .string()
    .min(32, 'JWT_SECRET doit faire au moins 256 bits (32 caractères)'),
  JWT_EXPIRY: z.string().default('7d'),
  JWT_REFRESH_SECRET: z
    .string()
    .min(32, 'JWT_REFRESH_SECRET doit faire au moins 32 caractères'),
  JWT_REFRESH_EXPIRY: z.string().default('30d'),

  FRONTEND_URLS: z
    .string()
    .min(1, 'FRONTEND_URLS est requis')
    .transform((val) =>
      val
        .split(',')
        .map((url) => url.trim())
        .filter(Boolean)
    ),

  REDIS_URL: z.string().default('redis://localhost:6379'),
  /** Dev uniquement : MemoryStore si Redis indisponible (jamais en production). */
  REDIS_OPTIONAL: z
    .enum(['true', 'false'])
    .default('false')
    .transform((val) => val === 'true'),

  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASSWORD: z.string().optional(),
});

export const env = EnvSchema.parse(process.env);

export type Env = z.infer<typeof EnvSchema>;
