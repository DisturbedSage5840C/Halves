import type { SupabaseClient } from '@supabase/supabase-js';
import type { CreateSessionInput, JoinInput } from './schemas';
import { getSupabaseAdmin } from './supabase';
import {
  generateSeatToken,
  generateSessionCode,
  hashSeatToken,
} from './tokens';

const UNIQUE_VIOLATION = '23505';
const MAX_CODE_ATTEMPTS = 5;
const DUO_SEATS = 2;

export interface SeatClaim {
  seatIndex: number;
  seatToken: string;
}

interface SessionRef {
  id: string;
  code: string;
}

/** Atomically claims the lowest free seat, or null when full or closed. */
export async function claimSeat(
  session: SessionRef,
  details: JoinInput,
  db: SupabaseClient = getSupabaseAdmin(),
): Promise<SeatClaim | null> {
  const seatToken = generateSeatToken();
  const { data, error } = await db.rpc('claim_seat', {
    p_code: session.code,
    p_token_hash: hashSeatToken(seatToken),
  });
  if (error) throw error;
  if (data === null) return null;

  const seatIndex = data as number;
  const { error: detailsError } = await db
    .from('seats')
    .update({
      display_name: details.displayName ?? null,
      city: details.city ?? null,
    })
    .eq('session_id', session.id)
    .eq('seat_index', seatIndex);
  if (detailsError) throw detailsError;
  return { seatIndex, seatToken };
}

async function insertSession(
  db: SupabaseClient,
  input: CreateSessionInput,
): Promise<SessionRef> {
  for (let attempt = 0; attempt < MAX_CODE_ATTEMPTS; attempt += 1) {
    const { data, error } = await db
      .from('sessions')
      .insert({
        code: generateSessionCode(),
        mode: input.mode,
        seats: DUO_SEATS,
        deck: input.deck,
        look: input.look,
        audio: input.audio,
        song_title: input.songTitle ?? null,
        recipient_name: input.recipientName ?? null,
      })
      .select('id, code')
      .single<SessionRef>();
    if (!error) return data;
    if (error.code !== UNIQUE_VIOLATION) throw error;
  }
  throw new Error('Could not allocate a unique session code');
}

/** Creates a session and gives the host seat 0. */
export async function createSession(
  input: CreateSessionInput,
): Promise<SeatClaim & { code: string }> {
  const db = getSupabaseAdmin();
  const session = await insertSession(db, input);
  const claim = await claimSeat(
    session,
    { displayName: input.displayName, city: input.city },
    db,
  );
  if (claim === null) throw new Error('Host seat could not be claimed');
  return { ...claim, code: session.code };
}
