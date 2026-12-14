import { describe, expect, test } from 'vitest';
import { decideGuestEntry } from '@/booth/guest-entry';
import type { SessionMeta } from '@/booth/reveal-client';

const NOW = new Date('2026-12-08T10:00:00Z');

function meta(overrides: Partial<SessionMeta> = {}): SessionMeta {
  return {
    code: 'AbCd1234',
    mode: 'duo',
    seats: 2,
    deck: 'besties',
    look: 'mono',
    audio: null,
    songTitle: null,
    recipientName: null,
    status: 'open',
    kept: false,
    createdAt: '2026-12-06T10:00:00Z',
    expiresAt: '2026-12-20T10:00:00Z',
    joined: 1,
    completed: 1,
    hostName: 'Ana',
    ...overrides,
  };
}

const seat = { seatToken: 't', seatIndex: 1 };

describe('decideGuestEntry', () => {
  test('welcomes a new guest to an open session', () => {
    expect(decideGuestEntry(meta(), null, NOW)).toBe('welcome');
  });

  test('says not found when the session does not exist', () => {
    expect(decideGuestEntry(null, null, NOW)).toBe('not-found');
  });

  test('says expired once the expiry has passed', () => {
    const old = meta({ expiresAt: '2026-12-01T10:00:00Z' });

    expect(decideGuestEntry(old, null, NOW)).toBe('expired');
  });

  test('keeps a kept session live past its expiry date', () => {
    const kept = meta({ kept: true, expiresAt: '2026-12-01T10:00:00Z' });

    expect(decideGuestEntry(kept, null, NOW)).toBe('welcome');
  });

  test('says expired when the server marked it expired', () => {
    expect(decideGuestEntry(meta({ status: 'expired' }), null, NOW)).toBe(
      'expired',
    );
  });

  test('says full when every seat is complete and the caller has none', () => {
    const full = meta({ joined: 2, completed: 2 });

    expect(decideGuestEntry(full, null, NOW)).toBe('full');
  });

  test('still welcomes when a seat is taken but unfinished (may be reclaimed)', () => {
    const stale = meta({ joined: 2, completed: 1 });

    expect(decideGuestEntry(stale, null, NOW)).toBe('welcome');
  });

  test('sends a guest who already holds a seat on to their result', () => {
    const full = meta({ joined: 2, completed: 2 });

    expect(decideGuestEntry(full, seat, NOW)).toBe('returning');
  });
});
