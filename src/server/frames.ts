import { FRAMES_BUCKET, framePath, getSupabaseAdmin } from './supabase';

export const POSES_PER_SEAT = 4;
const READ_URL_TTL_SECONDS = 300;

/** True when all four JPEGs for a seat exist in private storage. */
export async function seatHasAllFrames(
  code: string,
  seatIndex: number,
): Promise<boolean> {
  const { data, error } = await getSupabaseAdmin()
    .storage.from(FRAMES_BUCKET)
    .list(`sessions/${code}/${seatIndex}`);
  if (error) throw error;
  const names = new Set((data ?? []).map((object) => object.name));
  for (let pose = 0; pose < POSES_PER_SEAT; pose += 1) {
    if (!names.has(`${pose}.jpg`)) return false;
  }
  return true;
}

/** Short-lived signed read URLs for one seat's frames, in pose order. */
export async function signSeatFrames(
  code: string,
  seatIndex: number,
): Promise<string[]> {
  const paths = Array.from({ length: POSES_PER_SEAT }, (_, pose) =>
    framePath(code, seatIndex, pose),
  );
  const { data, error } = await getSupabaseAdmin()
    .storage.from(FRAMES_BUCKET)
    .createSignedUrls(paths, READ_URL_TTL_SECONDS);
  if (error) throw error;
  return data.map((entry) => {
    if (entry.error !== null || entry.signedUrl === null) {
      throw new Error(`Could not sign ${entry.path ?? 'frame'}`);
    }
    return entry.signedUrl;
  });
}

/** Records frame rows for a seat so expiry and audits can see them. */
export async function recordSeatFrames(
  sessionId: string,
  code: string,
  seatIndex: number,
): Promise<void> {
  const rows = Array.from({ length: POSES_PER_SEAT }, (_, pose) => ({
    session_id: sessionId,
    seat_index: seatIndex,
    pose_index: pose,
    storage_path: framePath(code, seatIndex, pose),
  }));
  const { error } = await getSupabaseAdmin()
    .from('frames')
    .upsert(rows, { onConflict: 'session_id,seat_index,pose_index' });
  if (error) throw error;
}
