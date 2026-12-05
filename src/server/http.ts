import type { z } from 'zod';

export interface ApiError {
  error: string;
}

export function jsonError(
  message: string,
  status: number,
  headers?: HeadersInit,
): Response {
  return Response.json({ error: message } satisfies ApiError, {
    status,
    headers,
  });
}

export function rateLimited(retryAfterMs: number): Response {
  const seconds = Math.max(1, Math.ceil(retryAfterMs / 1000));
  return jsonError('Too many requests. Try again shortly.', 429, {
    'Retry-After': String(seconds),
  });
}

const TRUSTED_ADDRESS_HEADERS = [
  'x-vercel-forwarded-for',
  'x-real-ip',
] as const;

/**
 * Best-effort client address for rate limiting. Never stored.
 *
 * Prefers headers the hosting edge overwrites. Falls back to the right-most
 * `x-forwarded-for` entry, which our own proxy appended; the left-most entry
 * is whatever the client sent and must never be trusted.
 */
export function clientKey(request: Request): string {
  for (const name of TRUSTED_ADDRESS_HEADERS) {
    const value = request.headers.get(name)?.trim();
    if (value) return value;
  }
  const hops = request.headers.get('x-forwarded-for')?.split(',') ?? [];
  const last = hops[hops.length - 1]?.trim();
  return last ? last : 'unknown';
}

/** Route context for `[code]` segments. Next 16 passes params as a Promise. */
export interface CodeRouteContext {
  params: Promise<{ code: string }>;
}

export type ParsedBody<T> =
  | { ok: true; data: T }
  | { ok: false; response: Response };

/** Parses a JSON body with a zod schema; invalid input becomes a 400. */
export async function parseJson<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<ParsedBody<z.infer<T>>> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: jsonError('Invalid JSON body.', 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false, response: jsonError('Invalid request.', 400) };
  }
  return { ok: true, data: parsed.data };
}

/** Runs a handler body and converts any thrown error into a logged 500. */
export async function guarded(
  context: string,
  run: () => Promise<Response>,
): Promise<Response> {
  try {
    return await run();
  } catch (cause: unknown) {
    return serverError(context, cause);
  }
}

/** Logs the detail server-side and returns a generic 500 to the caller. */
export function serverError(context: string, cause: unknown): Response {
  const detail = cause instanceof Error ? cause.message : String(cause);
  process.stderr.write(`[api] ${context}: ${detail}\n`);
  return jsonError('Something went wrong.', 500);
}
