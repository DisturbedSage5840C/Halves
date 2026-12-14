import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { SeatAuthResult, SeatRow, SessionRow } from '@/server/seat-auth';

const mocks = vi.hoisted(() => ({
  authenticateBearer: vi.fn(),
  signSeatFrames: vi.fn(),
}));

vi.mock('@/server/seat-auth', () => ({
  authenticateBearer: mocks.authenticateBearer,
}));
vi.mock('@/server/frames', () => ({ signSeatFrames: mocks.signSeatFrames }));

const { GET } = await import('@/app/api/sessions/[code]/reveal/route');

const SESSION: SessionRow = {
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
  expires_at: '2999-01-01T00:00:00.000Z',
};

interface RevealBody {
  seats: { seatIndex: number }[];
  you: number;
}

function seat(index: number, completed: boolean): SeatRow {
  return {
    seat_index: index,
    token_hash: `hash-${index}`,
    display_name: `Person ${index}`,
    city: `City ${index}`,
    completed_at: completed ? '2026-12-06T00:00:00.000Z' : null,
  };
}

function authorise(seats: SeatRow[], callerIndex: number): void {
  const caller = seats.find((row) => row.seat_index === callerIndex);
  if (caller === undefined) throw new Error('bad fixture');
  const result: SeatAuthResult = {
    ok: true,
    context: { session: SESSION, seats, caller },
  };
  mocks.authenticateBearer.mockResolvedValue(result);
}

function call(): Promise<Response> {
  return GET(new Request('http://localhost/api/sessions/abcd1234/reveal'), {
    params: Promise.resolve({ code: SESSION.code }),
  });
}

describe('GET /api/sessions/[code]/reveal', () => {
  beforeEach(() => {
    mocks.authenticateBearer.mockReset();
    mocks.signSeatFrames.mockReset();
    mocks.signSeatFrames.mockImplementation(
      async (_code: string, seatIndex: number) => [
        `https://signed.test/${seatIndex}/0.jpg`,
      ],
    );
  });

  test('returns 403 and signs nothing while the caller seat is incomplete', async () => {
    authorise([seat(0, false), seat(1, true)], 0);

    const response = await call();

    expect(response.status).toBe(403);
    expect(await response.text()).not.toContain('signed.test');
    expect(mocks.signSeatFrames).not.toHaveBeenCalled();
  });

  test('returns only the caller frames while the other seat is incomplete', async () => {
    authorise([seat(0, true), seat(1, false)], 0);

    const response = await call();
    const body = (await response.json()) as RevealBody;

    expect(response.status).toBe(200);
    expect(body.seats.map((entry) => entry.seatIndex)).toEqual([0]);
    expect(mocks.signSeatFrames).toHaveBeenCalledTimes(1);
    expect(mocks.signSeatFrames).toHaveBeenCalledWith(SESSION.code, 0);
  });

  test('returns every completed seat once the caller is done', async () => {
    authorise([seat(0, true), seat(1, true)], 1);

    const response = await call();
    const body = (await response.json()) as RevealBody;

    expect(response.status).toBe(200);
    expect(body.you).toBe(1);
    expect(body.seats.map((entry) => entry.seatIndex)).toEqual([0, 1]);
  });

  test('is never cacheable', async () => {
    authorise([seat(0, true), seat(1, true)], 0);

    const response = await call();

    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  test('passes an authentication failure straight through', async () => {
    const failure: SeatAuthResult = {
      ok: false,
      response: Response.json({ error: 'Not authorised.' }, { status: 401 }),
    };
    mocks.authenticateBearer.mockResolvedValue(failure);

    const response = await call();

    expect(response.status).toBe(401);
    expect(mocks.signSeatFrames).not.toHaveBeenCalled();
  });
});
