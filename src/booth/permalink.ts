import { RequestError } from './request-error';
import { fetchReveal, fetchSessionMeta } from './reveal-client';
import {
  forgetSeat,
  loadSeat,
  saveSeat,
  type StoredSeat,
} from './seat-storage';

export type Permalink =
  | { kind: 'strip'; seatToken: string }
  | { kind: 'waiting-host'; seatToken: string; hostName: string }
  | { kind: 'private' }
  | { kind: 'gone' }
  | { kind: 'unfinished' }
  | { kind: 'offline' };

/** The server works the seat out from the token, so this is only a placeholder. */
const UNKNOWN_SEAT_INDEX = 0;
const HOST_SEAT_INDEX = 0;

function readSavedToken(code: string): string | null {
  try {
    return loadSeat(code)?.seatToken ?? null;
  } catch {
    // Storage can be blocked entirely; the link still works without it.
    return null;
  }
}

function remember(code: string, seat: StoredSeat): void {
  try {
    saveSeat(code, seat);
  } catch {
    // Best effort: a full or blocked store must not hide a strip we can open.
  }
}

function forget(code: string): void {
  try {
    forgetSeat(code);
  } catch {
    // Best effort: a blocked store only means the stale seat is tried again.
  }
}

async function openWith(code: string, seatToken: string): Promise<Permalink> {
  const reveal = await fetchReveal(code, seatToken);
  remember(code, { seatToken, seatIndex: reveal.you });
  if (reveal.you === HOST_SEAT_INDEX) {
    const meta = await fetchSessionMeta(code);
    if (reveal.seats.length < meta.seats) {
      return {
        kind: 'waiting-host',
        seatToken,
        hostName: meta.hostName ?? '',
      };
    }
  }
  return { kind: 'strip', seatToken };
}

/**
 * Opens `/s/[code]` with the token from a private link, falling back to the seat
 * already saved on this device. Never rejects.
 */
export async function openPermalink(
  code: string,
  linkedToken: string | null,
): Promise<Permalink> {
  const saved = readSavedToken(code);
  const candidates = [...new Set([linkedToken, saved])].filter(
    (token): token is string => token !== null,
  );

  for (const seatToken of candidates) {
    try {
      return await openWith(code, seatToken);
    } catch (error) {
      const status = error instanceof RequestError ? error.status : null;
      if (status === 401) {
        // The server no longer knows this seat, so stop retrying it on each visit.
        if (seatToken === saved) forget(code);
        continue;
      }
      if (status === 404) return { kind: 'gone' };
      // The address bar no longer holds the token, so keep it for next time.
      const placeholder = { seatToken, seatIndex: UNKNOWN_SEAT_INDEX };
      if (status === 403) {
        // A 403 means the server knows this token, so it replaces a stale one.
        if (seatToken !== saved) remember(code, placeholder);
        return { kind: 'unfinished' };
      }
      // Unverified, so never overwrite a seat that is already saved.
      if (saved === null) remember(code, placeholder);
      return { kind: 'offline' };
    }
  }
  return { kind: 'private' };
}
