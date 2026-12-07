import type { SessionMeta } from './reveal-client';
import type { StoredSeat } from './seat-storage';

export type GuestEntry =
  | 'not-found'
  | 'expired'
  | 'full'
  | 'returning'
  | 'welcome';

function isExpired(meta: SessionMeta, now: Date): boolean {
  if (meta.status === 'expired') return true;
  // A kept session is live regardless of its original expiry date.
  return !meta.kept && new Date(meta.expiresAt).getTime() <= now.getTime();
}

/**
 * Where a visitor to `/b/[code]` should land.
 * "Full" means every seat is finished; a seat that is taken but unfinished may
 * still be reclaimed by the server, so the visitor is welcomed and the server decides.
 */
export function decideGuestEntry(
  meta: SessionMeta | null,
  storedSeat: StoredSeat | null,
  now: Date,
): GuestEntry {
  if (meta === null) return 'not-found';
  if (isExpired(meta, now)) return 'expired';
  if (storedSeat !== null) return 'returning';
  if (meta.completed >= meta.seats) return 'full';
  return 'welcome';
}
