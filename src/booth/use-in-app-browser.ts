'use client';

import { useSyncExternalStore } from 'react';
import { isInAppBrowser } from './inapp-browser';

const subscribeToNothing = () => () => {};

function readClientSnapshot(): boolean {
  return isInAppBrowser(navigator.userAgent);
}

/** The server cannot see the user agent of the page it renders for. */
function readServerSnapshot(): boolean {
  return false;
}

/**
 * True inside Instagram, TikTok, Facebook or LinkedIn browsers. The server
 * render and the first client render both say false, so hydration matches;
 * React then re-renders with the real answer before the camera is offered.
 */
export function useInAppBrowser(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    readClientSnapshot,
    readServerSnapshot,
  );
}
