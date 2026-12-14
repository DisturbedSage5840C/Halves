// @vitest-environment node
// jsdom's Blob cannot be read back, and nothing here needs a DOM.
import { afterEach, describe, expect, test, vi } from 'vitest';
import { loadRevealStrip } from '@/booth/reveal-strip';

const CODE = 'abcd1234';

const META = {
  code: CODE,
  mode: 'duo',
  seats: 2,
  deck: 'besties',
  look: 'mono',
  audio: null,
  status: 'open',
  kept: false,
  createdAt: '2026-12-01T10:00:00.000Z',
  expiresAt: '2999-01-01T00:00:00.000Z',
  joined: 2,
  completed: 2,
  songTitle: 'Night Bus',
  recipientName: null,
  hostName: 'Asha',
};

function seat(seatIndex: number, displayName: string, city: string) {
  return {
    seatIndex,
    displayName,
    city,
    frames: [0, 1, 2, 3].map(
      (pose) => `https://signed.test/${seatIndex}/${pose}.jpg`,
    ),
  };
}

const HOST = seat(0, 'Asha', 'Pune');
const GUEST = seat(1, 'Ben', 'Leeds');

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function stubServer(
  reveal: () => Response,
  frame: (url: string) => Response = (url) => new Response(url),
) {
  const fetchMock = vi.fn(async (input: string) => {
    if (input === `/api/sessions/${CODE}`) return json(META);
    if (input === `/api/sessions/${CODE}/reveal`) return reveal();
    return frame(input);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('loadRevealStrip', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  test('builds a two column strip from both revealed seats in seat order', async () => {
    stubServer(() => json({ you: 1, seats: [GUEST, HOST] }));

    const strip = await loadRevealStrip(CODE, 'token-1');

    expect(strip.config).toEqual({
      seats: 2,
      names: ['Asha', 'Ben'],
      cities: ['Pune', 'Leeds'],
      songTitle: 'Night Bus',
      dateLabel: '01 DEC 2026',
    });
    expect(strip.frames.map((frames) => frames.length)).toEqual([4, 4]);
    expect(await strip.frames[1][3].text()).toBe('https://signed.test/1/3.jpg');
    expect(strip.waiting).toBe(0);
  });

  test('leaves an empty slot for a seat that has not finished', async () => {
    stubServer(() => json({ you: 0, seats: [HOST] }));

    const strip = await loadRevealStrip(CODE, 'token-0');

    expect(strip.config.seats).toBe(2);
    expect(strip.config.names).toEqual(['Asha', '']);
    expect(strip.frames[1]).toEqual([]);
    expect(strip.waiting).toBe(1);
  });

  test('rejects with the server status when the reveal gate refuses', async () => {
    const fetchMock = stubServer(() =>
      json({ error: 'Finish your own strip first.' }, 403),
    );

    await expect(loadRevealStrip(CODE, 'token-1')).rejects.toMatchObject({
      status: 403,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  test('rejects when a signed frame cannot be downloaded', async () => {
    stubServer(
      () => json({ you: 0, seats: [HOST] }),
      () => new Response('expired', { status: 400 }),
    );

    await expect(loadRevealStrip(CODE, 'token-0')).rejects.toMatchObject({
      status: 400,
    });
  });
});
