/** A failed API or storage call, carrying the HTTP status that decides retries. */
export class RequestError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'RequestError';
    this.status = status;
  }
}

const RETRYABLE_STATUSES: readonly number[] = [408, 429];

/** Network failures, timeouts, throttling and 5xx are worth another try. */
export function isRetryable(error: unknown): boolean {
  if (!(error instanceof RequestError)) return !isAbort(error);
  return error.status >= 500 || RETRYABLE_STATUSES.includes(error.status);
}

export function isAbort(error: unknown): boolean {
  return error instanceof DOMException && error.name === 'AbortError';
}
