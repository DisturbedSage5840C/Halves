'use client';

import { browserEscapeLabel } from '@/booth/inapp-browser';

export function InAppBlocked() {
  return (
    <main className="grid min-h-screen place-items-center bg-[var(--paper)] p-6 text-center">
      <div className="max-w-sm">
        <p className="font-mono text-xs tracking-[0.2em] text-[var(--curtain)]">
          CAMERA CHECK
        </p>
        <h1 className="mt-4 font-serif text-4xl">
          This little browser gets camera-shy.
        </h1>
        <p className="mt-4 text-[var(--muted)]">
          {browserEscapeLabel(navigator.userAgent)} using the menu, then come
          back here.
        </p>
        <button
          className="mt-8 rounded-full bg-[var(--ink)] px-5 py-3 text-sm text-[var(--paper)]"
          onClick={() => navigator.clipboard.writeText(window.location.href)}
        >
          Copy link
        </button>
      </div>
    </main>
  );
}
