const IN_APP_BROWSER_PATTERN =
  /(instagram|fbav|fban|fb_iab|tiktok|musical_ly|linkedinapp)/i;

export function isInAppBrowser(userAgent: string): boolean {
  return IN_APP_BROWSER_PATTERN.test(userAgent);
}

export function browserEscapeLabel(userAgent: string): string {
  if (/iphone|ipad|ipod/i.test(userAgent)) return 'Open this link in Safari';
  return 'Open this link in Chrome';
}
