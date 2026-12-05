const DEFAULT_SWEEP_ABOVE = 10_000;

export interface RateLimiterOptions {
  limit: number;
  windowMs: number;
  now?: () => number;
  /** Expired keys are swept once the table grows past this many entries. */
  sweepAbove?: number;
}

export type RateLimitResult =
  | { allowed: true }
  | { allowed: false; retryAfterMs: number };

export interface RateLimiter {
  check: (key: string) => RateLimitResult;
  size: () => number;
}

interface Window {
  count: number;
  resetAt: number;
}

/**
 * Fixed-window, in-memory limiter. Per-instance only: on serverless it slows
 * abuse from a single warm instance rather than guaranteeing a global cap.
 */
export function createRateLimiter(options: RateLimiterOptions): RateLimiter {
  const {
    limit,
    windowMs,
    now = Date.now,
    sweepAbove = DEFAULT_SWEEP_ABOVE,
  } = options;
  const windows = new Map<string, Window>();

  function sweepExpired(at: number): void {
    for (const [key, window] of windows) {
      if (at >= window.resetAt) windows.delete(key);
    }
  }

  function check(key: string): RateLimitResult {
    const at = now();
    if (windows.size > sweepAbove) sweepExpired(at);

    const current = windows.get(key);
    if (current === undefined || at >= current.resetAt) {
      windows.set(key, { count: 1, resetAt: at + windowMs });
      return { allowed: true };
    }
    if (current.count >= limit) {
      return { allowed: false, retryAfterMs: current.resetAt - at };
    }
    windows.set(key, { ...current, count: current.count + 1 });
    return { allowed: true };
  }

  return { check, size: () => windows.size };
}
