import { isRetryable } from './request-error';
import { fetchSessionMeta } from './reveal-client';

export const POLL_MS = 5_000;
export const SLOW_POLL_MS = 30_000;
export const BACKOFF_AFTER_MS = 120_000;

/**
 * Polls the public session status until every seat has finished, then calls
 * `onComplete` once. Pauses while the page is hidden and slows down after a
 * couple of minutes. Returns a function that stops watching.
 */
export function watchSession(code: string, onComplete: () => void): () => void {
  const startedAt = Date.now();
  let timer: number | undefined;
  let asking = false;
  let stopped = false;

  function stop(): void {
    stopped = true;
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  }

  function schedule(): void {
    window.clearTimeout(timer);
    if (stopped || document.hidden) return;
    const isEarly = Date.now() - startedAt < BACKOFF_AFTER_MS;
    timer = window.setTimeout(ask, isEarly ? POLL_MS : SLOW_POLL_MS);
  }

  async function ask(): Promise<void> {
    if (asking || stopped) return;
    asking = true;
    try {
      const meta = await fetchSessionMeta(code);
      if (!stopped && meta.completed >= meta.seats) {
        stop();
        onComplete();
      }
    } catch (error) {
      // A missing or closed session will not come back; anything else might.
      if (!isRetryable(error)) stop();
    } finally {
      asking = false;
      schedule();
    }
  }

  function onVisibilityChange(): void {
    if (document.hidden) window.clearTimeout(timer);
    else void ask();
  }

  document.addEventListener('visibilitychange', onVisibilityChange);
  schedule();
  return stop;
}
