import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { SessionRow } from '@/server/seat-auth';

const mocks = vi.hoisted(() => ({
  loadSession: vi.fn(),
  loadSeats: vi.fn(),
}));

vi.mock('@/server/seat-auth', () => mocks);

const { GET } = await import('@/app/api/sessions/[code]/route');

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
  expires_at: '2026-12-15T10:00:00.000Z',
};

function call(): Promise<Response> {
  return GET(new Request('http://localhost/api/sessions/abcd1234'), {
    params: Promise.resolve({ code: SESSION.code }),
  });
}

describe('GET /api/sessions/[code]', () => {
  beforeEach(() => {
    mocks.loadSession.mockReset().mockResolvedValue(SESSION);
    mocks.loadSeats.mockReset().mockResolvedValue([]);
  });

  test('says when the session was created', async () => {
    const body: unknown = await (await call()).json();

    expect(body).toMatchObject({ createdAt: SESSION.created_at });
  });

  test('never exposes the database id', async () => {
    const text = await (await call()).text();

    expect(text).not.toContain(SESSION.id);
  });
});
