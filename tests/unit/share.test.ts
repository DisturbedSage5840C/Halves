import { describe, expect, test } from 'vitest';
import { inviteMessage, inviteUrl } from '@/lib/share';

describe('inviteUrl', () => {
  test('joins origin and code without doubling slashes', () => {
    expect(inviteUrl('https://halves.test/', 'abcd1234')).toBe(
      'https://halves.test/b/abcd1234',
    );
  });
});

describe('inviteMessage', () => {
  const url = 'https://halves.test/b/abcd1234';

  test('addresses the recipient and signs as the host', () => {
    const message = inviteMessage({
      url,
      recipientName: 'Maya',
      hostName: 'Asha',
    });

    expect(message).toContain('Maya');
    expect(message).toContain('Asha');
    expect(message.endsWith(url)).toBe(true);
  });

  test('still reads naturally with no names', () => {
    const message = inviteMessage({ url, recipientName: '', hostName: '' });

    expect(message).toMatch(/^Your half is waiting/);
    expect(message).not.toMatch(/undefined|null/);
    expect(message.endsWith(url)).toBe(true);
  });

  test('never uses the original reel wording', () => {
    const message = inviteMessage({ url, recipientName: '', hostName: '' });

    expect(message.toLowerCase()).not.toContain('friends');
  });
});
