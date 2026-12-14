import { afterEach, describe, expect, test, vi } from 'vitest';
import { RequestError } from '@/booth/request-error';
import { fetchReveal, fetchSessionMeta } from '@/booth/reveal-client';

const CODE = 'abcd1234';
const TOKEN = 't'.repeat(43);

function respond(body: unknown, status = 200): void {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockResolvedValue(
      new Response(JSON.stringify(body), {
        status,
        headers: { 'Content-Type': 'application/json' },
      }),
    ),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchSessionMeta', () => {
  test('parses public session metadata', async () => {
    respond({
      code: CODE,
      mode: 'duo',
      seats: 2,
      deck: 'besties',
      look: 'mono',
      audio: '96',
      status: 'open',
      kept: false,
      createdAt: '2026-12-06T10:00:00Z',
      expiresAt: '2026-12-20T10:00:00Z',
      joined: 1,
      completed: 0,
      songTitle: null,
      recipientName: 'Mira',
      hostName: 'Asha',
    });

    const meta = await fetchSessionMeta(CODE);

    expect(meta.joined).toBe(1);
    expect(meta.hostName).toBe('Asha');
  });

  test('throws a RequestError carrying the status when not found', async () => {
    respond({ error: 'Session not found.' }, 404);

    await expect(fetchSessionMeta(CODE)).rejects.toMatchObject({
      status: 404,
    });
  });
});

describe('fetchReveal', () => {
  test('sends the seat token as a bearer header and parses seats', async () => {
    respond({
      you: 0,
      seats: [
        {
          seatIndex: 0,
          displayName: 'Asha',
          city: 'Pune',
          frames: ['https://x/0', 'https://x/1', 'https://x/2', 'https://x/3'],
        },
      ],
    });

    const reveal = await fetchReveal(CODE, TOKEN);

    expect(reveal.seats[0]?.frames).toHaveLength(4);
    const [, init] = vi.mocked(fetch).mock.calls[0] ?? [];
    expect((init?.headers as Record<string, string>).Authorization).toBe(
      `Bearer ${TOKEN}`,
    );
  });

  test('surfaces the 403 gate as a RequestError', async () => {
    respond({ error: 'Finish your own strip first.' }, 403);

    const failure = await fetchReveal(CODE, TOKEN).catch((e: unknown) => e);

    expect(failure).toBeInstanceOf(RequestError);
    expect((failure as RequestError).status).toBe(403);
  });
});
