import type { RetryOptions } from './retry';
import { saveSeat } from './seat-storage';
import { createSession, joinSession } from './session-client';
import type { Details } from './store';
import { uploadSeatFrames } from './upload';

const HOST_SEAT_INDEX = 0;

export type SeatRole = 'host' | 'guest';

export interface SeatRef {
  code: string;
  seatToken: string;
  seatIndex: number;
}

export interface SubmitSeatInput extends RetryOptions {
  role: SeatRole;
  /** Required for guests: the session being joined. */
  code?: string;
  /** A seat saved by an earlier attempt; skips create and join. */
  resume?: SeatRef;
  details: Details;
  deck: string;
  look: string;
  audio: string | null;
  frames: readonly (Blob | null)[];
  onProgress?: (stored: number) => void;
}

/** Blank or whitespace-only text means "not provided", never an empty string. */
function present(value: string): string | undefined {
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

/** Drops undefined entries so optional fields are absent, not `undefined`. */
function withoutUndefined<T extends object>(value: T): T {
  return Object.fromEntries(
    Object.entries(value).filter(([, entry]) => entry !== undefined),
  ) as T;
}

async function claimSeat(input: SubmitSeatInput): Promise<SeatRef> {
  const displayName = present(input.details.name);
  const city = present(input.details.city);

  if (input.role === 'host') {
    const created = await createSession(
      withoutUndefined({
        mode: 'duo' as const,
        deck: input.deck,
        look: input.look,
        audio: input.audio,
        songTitle: present(input.details.song),
        displayName,
        city,
      }),
    );
    return { ...created, seatIndex: HOST_SEAT_INDEX };
  }

  if (input.code === undefined) {
    throw new Error('A session code is required to join.');
  }
  const joined = await joinSession(
    input.code,
    withoutUndefined({ displayName, city }),
  );
  return { code: input.code, ...joined };
}

/**
 * Claims a seat (host creates, guest joins), saves it locally, then uploads
 * every pose. The seat is saved before the upload so a failed upload can be
 * retried with `resume` instead of creating a second session or seat.
 */
export async function submitSeat(input: SubmitSeatInput): Promise<SeatRef> {
  const { resume, onProgress, ...rest } = input;
  const seat = resume ?? (await claimSeat(input));
  if (resume === undefined) {
    saveSeat(seat.code, {
      seatToken: seat.seatToken,
      seatIndex: seat.seatIndex,
    });
  }
  const { frames, signal, attempts, baseDelayMs, sleep } = rest;
  await uploadSeatFrames({
    code: seat.code,
    seatToken: seat.seatToken,
    frames,
    details: withoutUndefined({
      displayName: present(input.details.name),
      city: present(input.details.city),
    }),
    onProgress,
    signal,
    attempts,
    baseDelayMs,
    sleep,
  });
  return seat;
}
