import { z } from 'zod';

/** Nest log levels, from most to least verbose. */
export const LOG_LEVELS = [
  'verbose',
  'debug',
  'log',
  'warn',
  'error',
  'fatal',
] as const;

/**
 * Environment variables, validated by ConfigModule at startup: a bad value stops the app.
 * Every variable has a default; .env.example documents them.
 */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  SITE_URL: z.url().default('http://localhost:3000'),
  /** "/media" (served from the git-ignored media/ folder) or a CDN URL. */
  MEDIA_BASE_URL: z
    .string()
    .regex(
      /^(\/|https?:\/\/)/,
      'must be a path starting with "/" or an http(s) URL',
    )
    .default('/media'),
  LOG_LEVEL: z.enum(LOG_LEVELS).default('log'),
});

export type Env = z.infer<typeof envSchema>;
