import { describe, expect, test } from 'vitest';
import { createRateLimiter } from '@/server/rate-limit';

function clock(start = 0) {
  let now = start;
  return {
    now: () => now,
    advance: (ms: number) => {
      now += ms;
    },
  };
}

describe('createRateLimiter', () => {
  test('allows requests up to the limit then blocks', () => {
    const time = clock();
    const limiter = createRateLimiter({
      limit: 2,
      windowMs: 1000,
      now: time.now,
    });

    expect(limiter.check('ip').allowed).toBe(true);
    expect(limiter.check('ip').allowed).toBe(true);
    expect(limiter.check('ip').allowed).toBe(false);
  });

  test('reports how long until the window resets', () => {
    const time = clock();
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 1000,
      now: time.now,
    });
    limiter.check('ip');
    time.advance(400);

    expect(limiter.check('ip')).toEqual({ allowed: false, retryAfterMs: 600 });
  });

  test('tracks each key independently', () => {
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 1000,
      now: clock().now,
    });
    limiter.check('a');

    expect(limiter.check('b').allowed).toBe(true);
    expect(limiter.check('a').allowed).toBe(false);
  });

  test('allows requests again after the window passes', () => {
    const time = clock();
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 1000,
      now: time.now,
    });
    limiter.check('ip');
    time.advance(1000);

    expect(limiter.check('ip').allowed).toBe(true);
  });

  test('forgets expired keys so memory stays bounded', () => {
    const time = clock();
    const limiter = createRateLimiter({
      limit: 1,
      windowMs: 1000,
      now: time.now,
      sweepAbove: 3,
    });
    ['a', 'b', 'c'].forEach((key) => limiter.check(key));
    time.advance(2000);
    limiter.check('d');
    limiter.check('e');

    expect(limiter.size()).toBeLessThanOrEqual(3);
  });
});
