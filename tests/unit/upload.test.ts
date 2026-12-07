import { afterEach, describe, expect, test, vi } from 'vitest';
import { RequestError } from '@/booth/request-error';
import { uploadSeatFrames } from '@/booth/upload';

const TOKEN = 't'.repeat(43);
const frames = [0, 1, 2, 3].map(
  (pose) => new Blob([`frame-${pose}`], { type: 'image/jpeg' }),
);
const noWait = async (): Promise<void> => undefined;

function jsonResponse(body: unknown, status = 200): Response {
  return Response.json(body, { status });
}

describe('uploadSeatFrames', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('signs, uploads and completes in pose order, reporting progress', async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push(`${init?.method} ${url}`);
        if (url.endsWith('/frames/sign')) {
          const { poseIndex } = JSON.parse(String(init?.body)) as {
            poseIndex: number;
          };
          return jsonResponse({
            uploadUrl: `https://store.test/up/${poseIndex}`,
          });
        }
        if (url.endsWith('/complete')) return jsonResponse({ complete: true });
        return new Response(null, { status: 200 });
      }),
    );
    const progress: number[] = [];

    await uploadSeatFrames({
      code: 'abcd1234',
      seatToken: TOKEN,
      frames,
      onProgress: (done) => progress.push(done),
      sleep: noWait,
    });

    expect(progress).toEqual([0, 1, 2, 3, 4]);
    expect(calls.filter((call) => call.startsWith('PUT'))).toEqual([
      'PUT https://store.test/up/0',
      'PUT https://store.test/up/1',
      'PUT https://store.test/up/2',
      'PUT https://store.test/up/3',
    ]);
    expect(calls.at(-1)).toBe('POST /api/sessions/abcd1234/complete');
  });

  test('retries a failed upload without re-sending finished poses', async () => {
    let failedOnce = false;
    const signed: number[] = [];
    vi.stubGlobal(
      'fetch',
      vi.fn(async (url: string, init?: RequestInit) => {
        if (url.endsWith('/frames/sign')) {
          const { poseIndex } = JSON.parse(String(init?.body)) as {
            poseIndex: number;
          };
          signed.push(poseIndex);
          return jsonResponse({
            uploadUrl: `https://store.test/up/${poseIndex}`,
          });
        }
        if (url.endsWith('/complete')) return jsonResponse({ complete: true });
        if (url.endsWith('/up/2') && !failedOnce) {
          failedOnce = true;
          return new Response(null, { status: 503 });
        }
        return new Response(null, { status: 200 });
      }),
    );

    await uploadSeatFrames({
      code: 'abcd1234',
      seatToken: TOKEN,
      frames,
      sleep: noWait,
    });

    expect(signed).toEqual([0, 1, 2, 2, 3]);
  });

  test('surfaces a permanent rejection as a RequestError', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => jsonResponse({ error: 'Not authorised.' }, 401)),
    );

    await expect(
      uploadSeatFrames({
        code: 'abcd1234',
        seatToken: TOKEN,
        frames,
        sleep: noWait,
      }),
    ).rejects.toMatchObject({ status: 401 });
  });

  test('refuses to upload while any pose is missing', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);

    await expect(
      uploadSeatFrames({
        code: 'abcd1234',
        seatToken: TOKEN,
        frames: [frames[0], null, frames[2], frames[3]],
        sleep: noWait,
      }),
    ).rejects.toBeInstanceOf(RequestError);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
