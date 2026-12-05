import { createRateLimiter, type RateLimiter } from './rate-limit';

const MINUTE_MS = 60_000;
const TEN_MINUTES_MS = 10 * MINUTE_MS;
const HOUR_MS = 60 * MINUTE_MS;
const MAX_MULTIPLIER = 1000;

/**
 * Operators (and the e2e suite) can widen every limit with
 * RATE_LIMIT_MULTIPLIER. It only ever loosens limits, and defaults to 1.
 */
function limitMultiplier(): number {
  const raw = Number.parseInt(process.env.RATE_LIMIT_MULTIPLIER ?? '1', 10);
  if (!Number.isFinite(raw) || raw < 1) return 1;
  return Math.min(raw, MAX_MULTIPLIER);
}

function limiter(limit: number, windowMs: number): RateLimiter {
  return createRateLimiter({ limit: limit * limitMultiplier(), windowMs });
}

/** Sessions created per client address per hour. */
export const sessionCreateLimiter = limiter(10, HOUR_MS);
/** Seat claims per client address per hour. */
export const joinLimiter = limiter(30, HOUR_MS);
/** Frame upload signatures per seat per ten minutes (4 poses plus retakes). */
export const frameSignLimiter = limiter(40, TEN_MINUTES_MS);
/** Reports per client address per hour. */
export const reportLimiter = limiter(5, HOUR_MS);
