import { afterEach, describe, expect, test, vi } from 'vitest';

async function loadLimits(): Promise<typeof import('@/server/limits')> {
  vi.resetModules();
  return import('@/server/limits');
}

function exhaust(check: () => { allowed: boolean }): number {
  let allowed = 0;
  while (check().allowed) allowed += 1;
  return allowed;
}

describe('limits', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  test('reports are capped at five per client by default', async () => {
    vi.stubEnv('RATE_LIMIT_MULTIPLIER', '');
    const { reportLimiter } = await loadLimits();

    expect(exhaust(() => reportLimiter.check('a'))).toBe(5);
  });

  test('RATE_LIMIT_MULTIPLIER widens every limit', async () => {
    vi.stubEnv('RATE_LIMIT_MULTIPLIER', '4');
    const { reportLimiter } = await loadLimits();

    expect(exhaust(() => reportLimiter.check('a'))).toBe(20);
  });

  test.each(['0', '-3', 'abc'])(
    'a multiplier of %s never tightens the default',
    async (value) => {
      vi.stubEnv('RATE_LIMIT_MULTIPLIER', value);
      const { reportLimiter } = await loadLimits();

      expect(exhaust(() => reportLimiter.check('a'))).toBe(5);
    },
  );

  test('the multiplier is capped so a typo cannot disable limiting', async () => {
    vi.stubEnv('RATE_LIMIT_MULTIPLIER', '99999999');
    const { reportLimiter } = await loadLimits();

    expect(exhaust(() => reportLimiter.check('a'))).toBe(5000);
  });
});
