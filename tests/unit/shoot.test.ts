import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { countdownSchedule, silentCountdownSchedule } from '@/booth/beat';
import { runCountdown } from '@/booth/shoot';

describe('runCountdown', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('shows 3, 2, 1 on the beat and resolves on the fourth beat', async () => {
    const counts: (number | null)[] = [];
    const schedule = countdownSchedule(120);
    const done = runCountdown(schedule, (count) => counts.push(count));

    await vi.advanceTimersByTimeAsync(0);
    expect(counts).toEqual([3]);
    await vi.advanceTimersByTimeAsync(500);
    expect(counts).toEqual([3, 2]);
    await vi.advanceTimersByTimeAsync(500);
    expect(counts).toEqual([3, 2, 1]);
    await vi.advanceTimersByTimeAsync(500);

    await expect(done).resolves.toBe(true);
    expect(counts).toEqual([3, 2, 1, null]);
  });

  it('keeps a plain one-second 3-2-1 in silent mode', async () => {
    const counts: (number | null)[] = [];
    const done = runCountdown(silentCountdownSchedule(), (count) =>
      counts.push(count),
    );

    await vi.advanceTimersByTimeAsync(3000);

    await expect(done).resolves.toBe(true);
    expect(counts).toEqual([3, 2, 1, null]);
  });

  it('stops without a shutter when cancelled', async () => {
    const counts: (number | null)[] = [];
    const controller = new AbortController();
    const done = runCountdown(
      silentCountdownSchedule(),
      (count) => counts.push(count),
      controller.signal,
    );

    await vi.advanceTimersByTimeAsync(1000);
    controller.abort();
    await vi.advanceTimersByTimeAsync(5000);

    await expect(done).resolves.toBe(false);
    expect(counts).toEqual([3, 2, null]);
  });

  it('resolves false straight away if already cancelled', async () => {
    const controller = new AbortController();
    controller.abort();

    await expect(
      runCountdown(
        silentCountdownSchedule(),
        () => undefined,
        controller.signal,
      ),
    ).resolves.toBe(false);
  });
});
