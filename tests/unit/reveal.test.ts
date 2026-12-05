import { describe, expect, test } from 'vitest';
import { decideReveal, type SeatProgress } from '@/server/reveal';

const done = (seatIndex: number): SeatProgress => ({
  seatIndex,
  completed: true,
});
const pending = (seatIndex: number): SeatProgress => ({
  seatIndex,
  completed: false,
});

describe('decideReveal', () => {
  test('denies when the callers own seat is not complete', () => {
    const decision = decideReveal([pending(0), pending(1)], 0);

    expect(decision).toEqual({ allowed: false, reason: 'caller-incomplete' });
  });

  test('denies the caller even when every other seat is complete', () => {
    const decision = decideReveal([done(0), pending(1)], 1);

    expect(decision).toEqual({ allowed: false, reason: 'caller-incomplete' });
  });

  test('denies a seat index that does not exist in the session', () => {
    const decision = decideReveal([done(0), done(1)], 2);

    expect(decision).toEqual({ allowed: false, reason: 'unknown-seat' });
  });

  test('denies when no seats have joined', () => {
    expect(decideReveal([], 0)).toEqual({
      allowed: false,
      reason: 'unknown-seat',
    });
  });

  test('allows both seats once the caller and partner are complete', () => {
    const decision = decideReveal([done(1), done(0)], 0);

    expect(decision).toEqual({ allowed: true, seatIndexes: [0, 1] });
  });

  test('allows only the callers seat while the partner is still shooting', () => {
    const decision = decideReveal([done(0), pending(1)], 0);

    expect(decision).toEqual({ allowed: true, seatIndexes: [0] });
  });

  test('never lists an incomplete seat as revealable', () => {
    const decision = decideReveal([done(0), pending(1), done(2)], 2);

    expect(decision).toEqual({ allowed: true, seatIndexes: [0, 2] });
  });
});
