import { RequestError } from './request-error';

/** Statuses where trying again cannot help: the seat or session is the problem. */
const PERMANENT_STATUSES: ReadonlySet<number> = new Set([400, 403, 404, 409]);

/** "Sending 2 of 4…" while poses upload; `stored` is how many are already saved. */
export function sendingLabel(stored: number, total: number): string {
  if (stored >= total) return 'Finishing up…';
  return `Sending ${stored + 1} of ${total}…`;
}

/** Network errors and 5xx/429 are worth a manual retry; 4xx seat errors are not. */
export function canRetrySend(error: unknown): boolean {
  if (error instanceof RequestError) {
    return !PERMANENT_STATUSES.has(error.status);
  }
  return true;
}
