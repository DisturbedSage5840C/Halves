import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getEnv } from './env';

export const FRAMES_BUCKET = 'frames';

let client: SupabaseClient | null = null;

/** Service-role client. Server only: it bypasses RLS by design. */
export function getSupabaseAdmin(): SupabaseClient {
  if (client !== null) return client;
  const env = getEnv();
  client = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

export function framePath(
  code: string,
  seatIndex: number,
  poseIndex: number,
): string {
  return `sessions/${code}/${seatIndex}/${poseIndex}.jpg`;
}
