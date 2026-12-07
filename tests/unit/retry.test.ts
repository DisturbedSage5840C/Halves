import { describe, expect, test, vi } from 'vitest';
import { RequestError } from '@/booth/request-error';
import { withRetry } from '@/booth/retry';

const noWait = async (): Promise<void> => undefined;

describe('withRetry', () => {
  test('returns the first successful result without waiting', async () => {
    const sleep = vi.fn(noWait);

    const result = await withRetry(async () => 'ok', { sleep });

    expect(result).toBe('ok');
    expect(sleep).not.toHaveBeenCalled();
  });

  test('retries a network failure and then succeeds', async () => {
    const task = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce('ok');

    const result = await withRetry(task, { sleep: noWait });

    expect(result).toBe('ok');
    expect(task).toHaveBeenCalledTimes(2);
  });

  test('backs off exponentially between attempts', async () => {
    const sleep = vi.fn<(ms: number) => Promise<void>>(noWait);
    const task = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockResolvedValueOnce('ok');

    await withRetry(task, { sleep, baseDelayMs: 100, attempts: 4 });

    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([100, 200]);
  });

  test('gives up after the attempt limit and rethrows the last error', async () => {
    const failure = new TypeError('offline');
    const task = vi.fn<() => Promise<string>>().mockRejectedValue(failure);

    await expect(withRetry(task, { sleep: noWait, attempts: 3 })).rejects.toBe(
      failure,
    );
    expect(task).toHaveBeenCalledTimes(3);
  });

  test.each([400, 401, 403, 404, 409])(
    'does not retry a %i answer',
    async (status) => {
      const task = vi
        .fn<() => Promise<string>>()
        .mockRejectedValue(new RequestError('nope', status));

      await expect(withRetry(task, { sleep: noWait })).rejects.toBeInstanceOf(
        RequestError,
      );
      expect(task).toHaveBeenCalledTimes(1);
    },
  );

  test.each([408, 429, 500, 503])('retries a %i answer', async (status) => {
    const task = vi
      .fn<() => Promise<string>>()
      .mockRejectedValueOnce(new RequestError('later', status))
      .mockResolvedValueOnce('ok');

    await expect(withRetry(task, { sleep: noWait })).resolves.toBe('ok');
  });

  test('stops immediately when the signal is aborted', async () => {
    const controller = new AbortController();
    controller.abort();
    const task = vi.fn<() => Promise<string>>().mockResolvedValue('ok');

    await expect(
      withRetry(task, { sleep: noWait, signal: controller.signal }),
    ).rejects.toThrow(/abort/i);
    expect(task).not.toHaveBeenCalled();
  });
});
