import { renderToString } from 'react-dom/server';
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { useInAppBrowser } from '@/booth/use-in-app-browser';

const INSTAGRAM_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Instagram 300.0';
const SAFARI_UA =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Version/17.0 Safari/604.1';

function Probe() {
  return <p>{useInAppBrowser() ? 'blocked' : 'allowed'}</p>;
}

describe('useInAppBrowser', () => {
  afterEach(() => vi.unstubAllGlobals());

  test('server render never claims the browser is blocked', () => {
    vi.stubGlobal('navigator', { userAgent: INSTAGRAM_UA });

    expect(renderToString(<Probe />)).toContain('allowed');
  });

  test('reports an Instagram browser once mounted on the client', () => {
    vi.stubGlobal('navigator', { userAgent: INSTAGRAM_UA });

    render(<Probe />);

    expect(screen.getByText('blocked')).toBeTruthy();
  });

  test('reports a regular browser as allowed on the client', () => {
    vi.stubGlobal('navigator', { userAgent: SAFARI_UA });

    render(<Probe />);

    expect(screen.getByText('allowed')).toBeTruthy();
  });
});
