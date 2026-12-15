import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  authenticateBearer: vi.fn(),
  update: vi.fn(),
  eq: vi.fn(),
}));

vi.mock('@/server/seat-auth', () => ({
  authenticateBearer: mocks.authenticateBearer,
}));
vi.mock('@/server/supabase', () => ({
  getSupabaseAdmin: () => ({
    from: () => ({
      update: (values: unknown) => {
        mocks.update(values);
        return { eq: mocks.eq };
      },
    }),
  }),
}));

const { POST } = await import('@/app/api/sessions/[code]/keep/route');

const NOW = new Date('2026-12-15T12:00:00.000Z');
const FIFTY_YEARS_MS = 50 * 365 * 24 * 60 * 60 * 1000;

function authorisedAs(seatIndex: number): void {
  mocks.authenticateBearer.mockResolvedValue({
    ok: true,
    context: {
      session: { id: 'session-1' },
      caller: { seat_index: seatIndex },
    },
  });
}

function call(): Promise<Response> {
  return POST(
    new Request('http://localhost/api/sessions/abcd1234/keep', {
      method: 'POST',
    }),
    { params: Promise.resolve({ code: 'abcd1234' }) },
  );
}

describe('POST /api/sessions/[code]/keep', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
    mocks.update.mockReset();
    mocks.eq.mockReset().mockResolvedValue({ error: null });
  });
  afterEach(() => vi.useRealTimers());

  test('marks the session kept and pushes its expiry far into the future', async () => {
    authorisedAs(0);

    const response = await call();

    expect(response.status).toBe(200);
    const values = mocks.update.mock.calls[0]?.[0] as {
      kept: boolean;
      expires_at: string;
    };
    expect(values.kept).toBe(true);
    expect(Date.parse(values.expires_at) - NOW.getTime()).toBeGreaterThan(
      FIFTY_YEARS_MS,
    );
  });

  test('refuses a guest seat and changes nothing', async () => {
    authorisedAs(1);

    const response = await call();

    expect(response.status).toBe(403);
    expect(mocks.update).not.toHaveBeenCalled();
  });
});
