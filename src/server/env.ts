import { z } from 'zod';

const serverEnvSchema = z.object({
  SUPABASE_URL: z.url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
  SITE_URL: z.url().default('http://localhost:3000'),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cached: ServerEnv | null = null;

/**
 * Validates server-only secrets on first use and fails with a readable list of
 * the missing names. Never import this from client components.
 */
export function getEnv(): ServerEnv {
  if (cached !== null) return cached;
  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    const names = parsed.error.issues.map((issue) => issue.path.join('.'));
    throw new Error(`Missing or invalid server env: ${names.join(', ')}`);
  }
  cached = parsed.data;
  return cached;
}
