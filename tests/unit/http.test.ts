import { afterEach, describe, expect, test, vi } from 'vitest';
import { z } from 'zod';
import {
  clientKey,
  guarded,
  jsonError,
  parseJson,
  rateLimited,
} from '@/server/http';

const bodySchema = z.object({ name: z.string().min(1) });

function jsonRequest(body: string, headers?: HeadersInit): Request {
  return new Request('http://localhost/api/x', {
    method: 'POST',
    body,
    headers,
  });
}

describe('jsonError', () => {
  test('returns the status and an error body', async () => {
    const response = jsonError('Nope.', 418);

    expect(response.status).toBe(418);
    expect(await response.json()).toEqual({ error: 'Nope.' });
  });
});

describe('rateLimited', () => {
  test('rounds Retry-After up to whole seconds', () => {
    const response = rateLimited(1200);

    expect(response.status).toBe(429);
    expect(response.headers.get('Retry-After')).toBe('2');
  });

  test('never advertises a zero second retry', () => {
    expect(rateLimited(0).headers.get('Retry-After')).toBe('1');
  });
});

describe('clientKey', () => {
  test('prefers the edge-overwritten header over anything forwarded', () => {
    const request = jsonRequest('{}', {
      'x-vercel-forwarded-for': '198.51.100.7',
      'x-forwarded-for': '1.2.3.4, 203.0.113.9',
    });

    expect(clientKey(request)).toBe('198.51.100.7');
  });

  test('uses x-real-ip when the platform header is absent', () => {
    const request = jsonRequest('{}', { 'x-real-ip': '198.51.100.8' });

    expect(clientKey(request)).toBe('198.51.100.8');
  });

  test('ignores client-supplied left-most forwarded entries', () => {
    const request = jsonRequest('{}', {
      'x-forwarded-for': '1.2.3.4, 203.0.113.9',
    });

    expect(clientKey(request)).toBe('203.0.113.9');
  });

  test('falls back to unknown when no header is present', () => {
    expect(clientKey(jsonRequest('{}'))).toBe('unknown');
  });
});

describe('parseJson', () => {
  test('returns typed data for a valid body', async () => {
    const result = await parseJson(jsonRequest('{"name":"Ada"}'), bodySchema);

    expect(result).toEqual({ ok: true, data: { name: 'Ada' } });
  });

  test('answers 400 for malformed JSON', async () => {
    const result = await parseJson(jsonRequest('{oops'), bodySchema);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(400);
  });

  test('answers 400 without echoing schema details', async () => {
    const result = await parseJson(jsonRequest('{"name":""}'), bodySchema);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(400);
      expect(await result.response.json()).toEqual({
        error: 'Invalid request.',
      });
    }
  });
});

describe('guarded', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test('passes through the handler response', async () => {
    const response = await guarded('ctx', async () => Response.json({ ok: 1 }));

    expect(response.status).toBe(200);
  });

  test('logs detail server-side and hides it from the caller', async () => {
    const write = vi
      .spyOn(process.stderr, 'write')
      .mockImplementation(() => true);

    const response = await guarded('ctx', async () => {
      throw new Error('db password is hunter2');
    });

    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: 'Something went wrong.' });
    expect(write).toHaveBeenCalledWith(
      expect.stringContaining('[api] ctx: db password is hunter2'),
    );
  });
});
