import { jsonError } from './http';
import { sessionCodeSchema } from './schemas';
import { getSupabaseAdmin } from './supabase';
import { parseBearerToken, tokenMatchesHash } from './tokens';

export interface SessionRow {
  id: string;
  code: string;
  mode: 'duo' | 'trio';
  seats: number;
  deck: string;
  look: string;
  audio: string | null;
  song_title: string | null;
  recipient_name: string | null;
  status: 'open' | 'complete' | 'expired';
  kept: boolean;
  created_at: string;
  expires_at: string;
}

export interface SeatRow {
  seat_index: number;
  token_hash: string;
  display_name: string | null;
  city: string | null;
  completed_at: string | null;
}

export interface SeatContext {
  session: SessionRow;
  seats: SeatRow[];
  caller: SeatRow;
}

export type SeatAuthResult =
  | { ok: true; context: SeatContext }
  | { ok: false; response: Response };

const SESSION_COLUMNS =
  'id, code, mode, seats, deck, look, audio, song_title, recipient_name, status, kept, created_at, expires_at';
const SEAT_COLUMNS = 'seat_index, token_hash, display_name, city, completed_at';

function isLive(session: SessionRow): boolean {
  if (session.status === 'expired') return false;
  // A kept session no longer follows its original expiry date.
  return session.kept || Date.parse(session.expires_at) > Date.now();
}

/** Loads a live (not expired) session by its share code, or null. */
export async function loadSession(code: string): Promise<SessionRow | null> {
  if (!sessionCodeSchema.safeParse(code).success) return null;
  const { data, error } = await getSupabaseAdmin()
    .from('sessions')
    .select(SESSION_COLUMNS)
    .eq('code', code)
    .maybeSingle<SessionRow>();
  if (error) throw error;
  return data !== null && isLive(data) ? data : null;
}

export async function loadSeats(sessionId: string): Promise<SeatRow[]> {
  const { data, error } = await getSupabaseAdmin()
    .from('seats')
    .select(SEAT_COLUMNS)
    .eq('session_id', sessionId)
    .order('seat_index');
  if (error) throw error;
  return (data ?? []) as SeatRow[];
}

/** Authenticates from an `Authorization: Bearer <seat token>` header. */
export async function authenticateBearer(
  request: Request,
  code: string,
): Promise<SeatAuthResult> {
  const token = parseBearerToken(request.headers.get('authorization'));
  if (token === null) {
    return { ok: false, response: jsonError('Not authorised.', 401) };
  }
  return authenticateSeat(code, token);
}

/**
 * Resolves a seat token to its seat. Every stored hash is compared in
 * constant time, so a wrong token learns nothing about which seat exists.
 */
export async function authenticateSeat(
  code: string,
  seatToken: string,
): Promise<SeatAuthResult> {
  const session = await loadSession(code);
  if (session === null) {
    return { ok: false, response: jsonError('Session not found.', 404) };
  }
  const seats = await loadSeats(session.id);
  const matches = seats.filter((seat) =>
    tokenMatchesHash(seatToken, seat.token_hash),
  );
  const caller = matches[0];
  if (caller === undefined) {
    return { ok: false, response: jsonError('Not authorised.', 401) };
  }
  return { ok: true, context: { session, seats, caller } };
}
