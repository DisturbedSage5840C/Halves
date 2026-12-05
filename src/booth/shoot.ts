export type CountdownTick = (count: number | null) => void;

const COUNT_FROM = 3;

/**
 * Plays a 3-2-1 countdown on the given schedule (ms offsets: three ticks, then the shutter).
 * Resolves true when the shutter moment is reached, false if cancelled first.
 */
export function runCountdown(
  schedule: readonly number[],
  onTick: CountdownTick,
  signal?: AbortSignal,
): Promise<boolean> {
  return new Promise((resolve) => {
    if (signal?.aborted) {
      resolve(false);
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];

    const finish = (completed: boolean) => {
      timers.forEach((timer) => clearTimeout(timer));
      signal?.removeEventListener('abort', onAbort);
      onTick(null);
      resolve(completed);
    };
    const onAbort = () => finish(false);

    schedule.forEach((offset, index) => {
      const isShutter = index === schedule.length - 1;
      timers.push(
        setTimeout(() => {
          if (isShutter) finish(true);
          else onTick(COUNT_FROM - index);
        }, offset),
      );
    });
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}
