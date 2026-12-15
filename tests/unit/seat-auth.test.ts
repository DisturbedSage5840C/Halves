import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import type { SessionRow } from '@/server/seat-auth';

const mocks = vi.hoisted(() => ({ row: null as unknown }));

vi.mock('@/server/supabase', () => ({
  getSupabaseAdmin: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({
          maybeSingle: () => Promise.resolve({ data: mocks.row, error: null }),
        }),
      }),
    }),
  }),
}));

const { loadSession } = await import('@/server/seat-auth');

const NOW = new Date('2026-12-30T12:00:00.000Z');

function session(overrides: Partial<SessionRow>): SessionRow {
  return {
    id: 'session-1',
    code: 'abcd1234',
    mode: 'duo',
    seats: 2,
    deck: 'besties',
    look: 'mono',
    audio: null,
    song_title: null,
    recipient_name: null,
    status: 'open',
    kept: false,
    created_at: '2026-12-01T10:00:00.000Z',
    expires_at: '2026-12-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('loadSession expiry', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => vi.useRealTimers());

  test('returns null for an unkept session past its expiry', async () => {
    mocks.row = session({ kept: false });

    expect(await loadSession('abcd1234')).toBeNull();
  });

  test('still returns a kept session past its original expiry', async () => {
    mocks.row = session({ kept: true });

    expect(await loadSession('abcd1234')).toMatchObject({ code: 'abcd1234' });
  });

  test('returns null for a session marked expired even when kept', async () => {
    mocks.row = session({ kept: true, status: 'expired' });

    expect(await loadSession('abcd1234')).toBeNull();
  });

  test('returns an unkept session that has not yet expired', async () => {
    mocks.row = session({ expires_at: '2027-01-05T10:00:00.000Z' });

    expect(await loadSession('abcd1234')).toMatchObject({ code: 'abcd1234' });
  });
});
