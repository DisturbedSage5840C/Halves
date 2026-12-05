import { describe, expect, it } from 'vitest';
import { browserEscapeLabel, isInAppBrowser } from '@/booth/inapp-browser';

describe('in-app browser detection', () => {
  it.each([
    'Mozilla/5.0 Instagram 321.0.0.0',
    'Mozilla/5.0 FBAN/FBIOS',
    'Mozilla/5.0 TikTok 36.1.3',
    'LinkedInApp/9.1.2',
  ])('blocks %s', (userAgent) => {
    expect(isInAppBrowser(userAgent)).toBe(true);
  });

  it('allows normal mobile browsers', () => {
    expect(
      isInAppBrowser(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile Safari/604.1',
      ),
    ).toBe(false);
    expect(
      isInAppBrowser('Mozilla/5.0 (Linux; Android 15) Chrome/131.0 Mobile'),
    ).toBe(false);
  });

  it('explains the right browser escape route', () => {
    expect(
      browserEscapeLabel(
        'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)',
      ),
    ).toBe('Open this link in Safari');
    expect(browserEscapeLabel('Mozilla/5.0 (Linux; Android 15)')).toBe(
      'Open this link in Chrome',
    );
  });
});
