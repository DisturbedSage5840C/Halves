import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { RequestError } from '@/booth/request-error';
import {
  BACKOFF_AFTER_MS,
  POLL_MS,
  SLOW_POLL_MS,
  watchSession,
} from '@/booth/watch-session';

const fetchSessionMeta = vi.hoisted(() => vi.fn());
vi.mock('@/booth/reveal-client', () => ({ fetchSessionMeta }));

const CODE = 'abcd1234';
const WAITING = { seats: 2, completed: 1 };
const DONE = { seats: 2, completed: 2 };

let hidden = false;
let stop: (() => void) | undefined;

function setHidden(next: boolean): void {
  hidden = next;
  document.dispatchEvent(new Event('visibilitychange'));
}

beforeEach(() => {
  vi.useFakeTimers();
  hidden = false;
  vi.spyOn(document, 'hidden', 'get').mockImplementation(() => hidden);
  fetchSessionMeta.mockReset().mockResolvedValue(WAITING);
});

afterEach(() => {
  stop?.();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('watchSession', () => {
  test('asks every five seconds while the page is visible', async () => {
    stop = watchSession(CODE, vi.fn());

    await vi.advanceTimersByTimeAsync(POLL_MS * 3);

    expect(POLL_MS).toBe(5_000);
    expect(fetchSessionMeta).toHaveBeenCalledTimes(3);
    expect(fetchSessionMeta).toHaveBeenCalledWith(CODE);
  });

  test('reports completion once and stops asking', async () => {
    const onComplete = vi.fn();
    fetchSessionMeta.mockResolvedValueOnce(WAITING).mockResolvedValue(DONE);
    stop = watchSession(CODE, onComplete);

    await vi.advanceTimersByTimeAsync(POLL_MS * 5);

    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(fetchSessionMeta).toHaveBeenCalledTimes(2);
  });

  test('pauses while hidden and asks at once on return', async () => {
    stop = watchSession(CODE, vi.fn());

    setHidden(true);
    await vi.advanceTimersByTimeAsync(POLL_MS * 4);
    expect(fetchSessionMeta).not.toHaveBeenCalled();

    setHidden(false);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchSessionMeta).toHaveBeenCalledTimes(1);
  });

  test('slows down after two minutes', async () => {
    stop = watchSession(CODE, vi.fn());
    await vi.advanceTimersByTimeAsync(BACKOFF_AFTER_MS);
    fetchSessionMeta.mockClear();

    await vi.advanceTimersByTimeAsync(SLOW_POLL_MS * 3);

    expect(BACKOFF_AFTER_MS).toBe(120_000);
    expect(SLOW_POLL_MS).toBeGreaterThan(POLL_MS);
    expect(fetchSessionMeta).toHaveBeenCalledTimes(3);
  });

  test('keeps trying after a failed request', async () => {
    const onComplete = vi.fn();
    fetchSessionMeta
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValue(DONE);
    stop = watchSession(CODE, onComplete);

    await vi.advanceTimersByTimeAsync(POLL_MS * 2);

    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  test('gives up when the session no longer exists', async () => {
    fetchSessionMeta.mockRejectedValue(new RequestError('Gone', 404));
    stop = watchSession(CODE, vi.fn());

    await vi.advanceTimersByTimeAsync(POLL_MS * 4);

    expect(fetchSessionMeta).toHaveBeenCalledTimes(1);
  });

  test('asks no more once stopped', async () => {
    stop = watchSession(CODE, vi.fn());

    stop();
    setHidden(false);
    await vi.advanceTimersByTimeAsync(POLL_MS * 4);

    expect(fetchSessionMeta).not.toHaveBeenCalled();
  });
});
