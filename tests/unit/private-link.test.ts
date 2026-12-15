import { describe, expect, test } from 'vitest';
import { privateLink, readLinkToken } from '@/booth/private-link';

const TOKEN = 'A_-9'.repeat(10) + 'abc';

describe('private link', () => {
  test('carries the seat token in the fragment only', () => {
    const link = new URL(
      privateLink('https://halves.test/', 'abcd1234', TOKEN),
    );

    expect(link.pathname).toBe('/s/abcd1234');
    expect(link.search).toBe('');
    expect(link.hash).toBe(`#k=${TOKEN}`);
  });

  test('reads back a well formed token', () => {
    expect(readLinkToken(`#k=${TOKEN}`)).toBe(TOKEN);
  });

  test.each([
    '',
    '#',
    '#k=',
    '#k=short',
    `#k=${TOKEN}x`,
    `#k=${TOKEN}&other=1`,
    `#other=${TOKEN}`,
  ])('ignores %j', (hash) => {
    expect(readLinkToken(hash)).toBeNull();
  });
});
