import { z } from 'zod';

/**
 * Every environment variable the API needs, in one typed place.
 * If something is missing or the wrong shape, the app fails to boot
 * immediately with a clear error — instead of crashing later at random.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),

  // Database (Neon cloud Postgres — see README "No Docker" section)
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  DIRECT_DATABASE_URL: z.string().min(1, 'DIRECT_DATABASE_URL is required'),

  // Auth
  JWT_ACCESS_SECRET: z.string().min(16, 'JWT_ACCESS_SECRET must be at least 16 characters'),
  JWT_REFRESH_SECRET: z.string().min(16, 'JWT_REFRESH_SECRET must be at least 16 characters'),
  JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
  JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),

  // AI (Anthropic) — never exposed to the frontend, only used inside the AI module
  GENERAL_AI_API_KEY: z.string().optional(),
  AI_MODEL: z.string().default('claude-haiku-4-5-20251001'),

  // App / CORS
  CLIENT_URL: z.string().url().default('http://localhost:5173'),

  // Cities served by this deployment — the single source of truth consumed by
  // both the seed script and the frontend's city pickers (GET /config/cities),
  // so a citizen's case city and a volunteer's assignedCity are always drawn
  // from the same list and can actually match.
  CITIES: z.string().default('Karachi,Islamabad,Lahore,Rawalpindi,Faisalabad,Multan,Peshawar,Quetta,Hyderabad'),

  // File uploads (local disk — no S3/MinIO, see README "No Docker" section)
  UPLOAD_DIR: z.string().default('./uploads'),
  MAX_FILE_SIZE_MB: z.coerce.number().int().positive().default(10),
});

export type Env = z.infer<typeof envSchema>;

/**
 * Parses and validates process.env once at startup.
 * Throws (and stops the app) if anything required is missing/invalid.
 */
export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);

  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment variables:\n${problems}`);
  }

  return result.data;
}
