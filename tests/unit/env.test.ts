import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const VALID_KEY = 'k'.repeat(40);

async function loadGetEnv(): Promise<typeof import('@/server/env').getEnv> {
  vi.resetModules();
  return (await import('@/server/env')).getEnv;
}

describe('getEnv', () => {
  beforeEach(() => {
    vi.unstubAllEnvs();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('returns parsed values and defaults SITE_URL', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', VALID_KEY);
    vi.stubEnv('SITE_URL', undefined);
    const getEnv = await loadGetEnv();

    const env = getEnv();

    expect(env.SUPABASE_URL).toBe('https://example.supabase.co');
    expect(env.SITE_URL).toBeTruthy();
  });

  test('throws naming only the missing variables, never their values', async () => {
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'short');
    const getEnv = await loadGetEnv();

    expect(() => getEnv()).toThrowError(
      'Missing or invalid server env: SUPABASE_SERVICE_ROLE_KEY',
    );
    expect(() => getEnv()).not.toThrowError(/short/);
  });

  test('throws when the Supabase URL is not a URL', async () => {
    vi.stubEnv('SUPABASE_URL', 'not a url');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', VALID_KEY);
    const getEnv = await loadGetEnv();

    expect(() => getEnv()).toThrowError(/SUPABASE_URL/);
  });
});
