import { beforeEach, describe, expect, test, vi } from 'vitest';
import { RequestError } from '@/booth/request-error';
import { loadSeat, saveSeat } from '@/booth/seat-storage';
import { createMemoryStorage } from './memory-storage';

const { fetchReveal, fetchSessionMeta } = vi.hoisted(() => ({
  fetchReveal: vi.fn(),
  fetchSessionMeta: vi.fn(),
}));

vi.mock('@/booth/reveal-client', () => ({ fetchReveal, fetchSessionMeta }));

const { openPermalink } = await import('@/booth/permalink');

const CODE = 'abcd1234';

function reveal(you: number, completed: number[]) {
  return { you, seats: completed.map((seatIndex) => ({ seatIndex })) };
}

describe('openPermalink', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('localStorage', createMemoryStorage());
    fetchSessionMeta.mockResolvedValue({ seats: 2, hostName: 'Asha' });
  });

  test('is private to a visitor with no token, without asking the server', async () => {
    expect(await openPermalink(CODE, null)).toEqual({ kind: 'private' });
    expect(fetchReveal).not.toHaveBeenCalled();
  });

  test('opens the strip from a linked token and remembers it', async () => {
    fetchReveal.mockResolvedValue(reveal(1, [0, 1]));

    expect(await openPermalink(CODE, 'linked')).toEqual({
      kind: 'strip',
      seatToken: 'linked',
    });
    expect(loadSeat(CODE)).toEqual({ seatToken: 'linked', seatIndex: 1 });
  });

  test('keeps the saved seat when the linked token is wrong', async () => {
    saveSeat(CODE, { seatToken: 'saved', seatIndex: 1 });
    fetchReveal.mockImplementation(async (_code: string, token: string) => {
      if (token === 'linked') throw new RequestError('no', 401);
      return reveal(1, [0, 1]);
    });

    expect(await openPermalink(CODE, 'linked')).toEqual({
      kind: 'strip',
      seatToken: 'saved',
    });
    expect(loadSeat(CODE)).toEqual({ seatToken: 'saved', seatIndex: 1 });
  });

  test('is private when no token is accepted', async () => {
    fetchReveal.mockRejectedValue(new RequestError('no', 401));

    expect(await openPermalink(CODE, 'linked')).toEqual({ kind: 'private' });
    expect(loadSeat(CODE)).toBeNull();
  });

  test.each([
    [404, 'gone'],
    [403, 'unfinished'],
  ])('maps a %i answer to %s', async (status, kind) => {
    saveSeat(CODE, { seatToken: 'saved', seatIndex: 1 });
    fetchReveal.mockRejectedValue(new RequestError('no', status));

    expect(await openPermalink(CODE, null)).toEqual({ kind });
  });

  test('keeps a linked token whose half is unfinished, so it can be resumed', async () => {
    fetchReveal.mockRejectedValue(new RequestError('not yet', 403));

    expect(await openPermalink(CODE, 'linked')).toEqual({ kind: 'unfinished' });
    expect(loadSeat(CODE)).toEqual({ seatToken: 'linked', seatIndex: 0 });
  });

  test('does not lose a linked token while offline', async () => {
    fetchReveal.mockRejectedValue(new TypeError('offline'));

    expect(await openPermalink(CODE, 'linked')).toEqual({ kind: 'offline' });
    expect(loadSeat(CODE)).toEqual({ seatToken: 'linked', seatIndex: 0 });
  });

  test('does not overwrite a saved seat with an unchecked token', async () => {
    saveSeat(CODE, { seatToken: 'saved', seatIndex: 1 });
    fetchReveal.mockRejectedValue(new TypeError('offline'));

    await openPermalink(CODE, 'linked');

    expect(loadSeat(CODE)).toEqual({ seatToken: 'saved', seatIndex: 1 });
  });

  test('keeps a waiting host on the share screen', async () => {
    fetchReveal.mockResolvedValue(reveal(0, [0]));

    expect(await openPermalink(CODE, 'linked')).toEqual({
      kind: 'waiting-host',
      seatToken: 'linked',
      hostName: 'Asha',
    });
  });

  test('keeps the verified seat index when only the host lookup fails', async () => {
    fetchReveal.mockResolvedValue(reveal(0, [0]));
    fetchSessionMeta.mockRejectedValue(new TypeError('offline'));

    expect(await openPermalink(CODE, 'linked')).toEqual({ kind: 'offline' });
    expect(loadSeat(CODE)).toEqual({ seatToken: 'linked', seatIndex: 0 });
  });

  test('keeps a verified guest seat index when the host lookup is never needed', async () => {
    fetchReveal.mockResolvedValue(reveal(1, [0, 1]));
    fetchSessionMeta.mockRejectedValue(new TypeError('offline'));

    expect(await openPermalink(CODE, 'linked')).toEqual({
      kind: 'strip',
      seatToken: 'linked',
    });
    expect(loadSeat(CODE)).toEqual({ seatToken: 'linked', seatIndex: 1 });
  });

  test('forgets a saved token the server rejects', async () => {
    saveSeat(CODE, { seatToken: 'stale', seatIndex: 1 });
    fetchReveal.mockRejectedValue(new RequestError('no', 401));

    expect(await openPermalink(CODE, null)).toEqual({ kind: 'private' });
    expect(loadSeat(CODE)).toBeNull();
  });

  test('replaces a rejected saved token with the one that works', async () => {
    saveSeat(CODE, { seatToken: 'stale', seatIndex: 1 });
    fetchReveal.mockImplementation(async (_code: string, token: string) => {
      if (token === 'stale') throw new RequestError('no', 401);
      return reveal(1, [0, 1]);
    });

    await openPermalink(CODE, 'linked');

    expect(loadSeat(CODE)).toEqual({ seatToken: 'linked', seatIndex: 1 });
  });

  test('still opens the strip when storage is unavailable', async () => {
    fetchReveal.mockResolvedValue(reveal(1, [0, 1]));
    const setItem = vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
      throw new DOMException('full', 'QuotaExceededError');
    });

    expect(await openPermalink(CODE, 'linked')).toEqual({
      kind: 'strip',
      seatToken: 'linked',
    });
    setItem.mockRestore();
  });
});
