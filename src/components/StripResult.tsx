'use client';

import { useEffect, useRef, useState } from 'react';
import { useBoothStore } from '@/booth/store';
import {
  downloadBlob,
  renderStripBlob,
  resolveStripFonts,
  stripFilename,
} from '@/strip/exports';
import { layoutStrip } from '@/strip/layout';

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
};

type RenderState =
  | { status: 'working' }
  | { status: 'ready'; blob: Blob }
  | { status: 'failed' };

export function StripResult() {
  const frames = useBoothStore((state) => state.frames);
  const details = useBoothStore((state) => state.details);
  const image = useRef<HTMLImageElement>(null);
  const [render, setRender] = useState<RenderState>({ status: 'working' });

  useEffect(() => {
    let cancelled = false;
    const kept = frames.filter((frame): frame is Blob => frame !== null);
    const layout = layoutStrip({
      seats: 1,
      names: [details.name],
      cities: [details.city],
      songTitle: details.song,
      dateLabel: new Date()
        .toLocaleDateString('en-GB', DATE_FORMAT)
        .toUpperCase(),
    });
    const fonts = resolveStripFonts(document.documentElement);
    renderStripBlob(layout, [kept], fonts)
      .then((blob) => {
        if (!cancelled) setRender({ status: 'ready', blob });
      })
      .catch(() => {
        if (!cancelled) setRender({ status: 'failed' });
      });
    return () => {
      cancelled = true;
    };
  }, [frames, details]);

  useEffect(() => {
    const element = image.current;
    if (render.status !== 'ready' || !element) return;
    const url = URL.createObjectURL(render.blob);
    element.src = url;
    return () => URL.revokeObjectURL(url);
  }, [render]);

  return (
    <main className="min-h-screen bg-[var(--paper)] px-5 py-8 text-center text-[var(--ink)]">
      <h1 className="font-serif text-4xl">That&apos;s your half.</h1>
      {render.status === 'working' && (
        <p className="mt-8 text-sm text-[var(--muted)]">Developing…</p>
      )}
      {render.status === 'failed' && (
        <p className="mt-8 text-sm" role="alert">
          We could not build your strip in this browser. Try again in Safari or
          Chrome.
        </p>
      )}
      {render.status === 'ready' && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
          <img
            ref={image}
            alt="Your finished film strip"
            className="mx-auto mt-6 max-h-[70vh] w-auto max-w-full shadow-lg"
          />
          <button
            className="mt-6 w-full max-w-xs rounded-full bg-[var(--curtain)] px-5 py-4 text-sm font-bold text-[var(--paper)]"
            onClick={() =>
              downloadBlob(render.blob, stripFilename(details.name))
            }
          >
            Download PNG
          </button>
        </>
      )}
    </main>
  );
}
