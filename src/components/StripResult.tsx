'use client';

import { useEffect, useRef, useState } from 'react';
import { loadRevealStrip } from '@/booth/reveal-strip';
import {
  downloadBlob,
  renderStripBlob,
  resolveStripFonts,
  stripFilename,
} from '@/strip/exports';
import { layoutStrip } from '@/strip/layout';
import { SaveLinkButton } from './SaveLinkButton';

interface StripResultProps {
  code: string;
  seatToken: string;
}

interface BuiltStrip {
  blob: Blob;
  waiting: number;
}

type RenderState =
  | { status: 'working' }
  | ({ status: 'ready' } & BuiltStrip)
  | { status: 'failed' };

async function buildStrip(
  code: string,
  seatToken: string,
): Promise<BuiltStrip> {
  const { config, frames, waiting } = await loadRevealStrip(code, seatToken);
  const fonts = resolveStripFonts(document.documentElement);
  const blob = await renderStripBlob(layoutStrip(config), frames, fonts);
  return { blob, waiting };
}

export function StripResult({ code, seatToken }: StripResultProps) {
  const image = useRef<HTMLImageElement>(null);
  const [render, setRender] = useState<RenderState>({ status: 'working' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    buildStrip(code, seatToken)
      .then((strip) => {
        if (!cancelled) setRender({ status: 'ready', ...strip });
      })
      .catch(() => {
        if (!cancelled) setRender({ status: 'failed' });
      });
    return () => {
      cancelled = true;
    };
  }, [code, seatToken, attempt]);

  useEffect(() => {
    const element = image.current;
    if (render.status !== 'ready' || !element) return;
    const url = URL.createObjectURL(render.blob);
    element.src = url;
    return () => URL.revokeObjectURL(url);
  }, [render]);

  function retry(): void {
    setRender({ status: 'working' });
    setAttempt((current) => current + 1);
  }

  const waiting = render.status === 'ready' ? render.waiting : 0;

  return (
    <main className="min-h-screen bg-[var(--paper)] px-5 py-8 text-center text-[var(--ink)]">
      <h1 className="font-serif text-4xl">
        {waiting > 0 ? <>That&apos;s your half.</> : 'Your strip.'}
      </h1>
      {render.status === 'working' && (
        <p className="mt-8 text-sm text-[var(--muted)]">Developing…</p>
      )}
      {render.status === 'failed' && (
        <>
          <p className="mt-8 text-sm" role="alert">
            We could not load your strip. Check your connection and try again.
          </p>
          <button
            className="mt-6 min-h-11 rounded-full border border-[var(--ink)] px-6 py-3 text-sm font-bold"
            onClick={retry}
          >
            Try again
          </button>
        </>
      )}
      {render.status === 'ready' && (
        <>
          {waiting > 0 && (
            <p className="mt-3 text-sm text-[var(--muted)]">
              The other half is not in yet. Their slot stays empty until it is.
            </p>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
          <img
            ref={image}
            alt="Your finished film strip"
            className="mx-auto mt-6 max-h-[70vh] w-auto max-w-full shadow-lg"
          />
          <button
            className="mt-6 w-full max-w-xs rounded-full bg-[var(--curtain)] px-5 py-4 text-sm font-bold text-[var(--paper)]"
            onClick={() => downloadBlob(render.blob, stripFilename(code))}
          >
            Download PNG
          </button>
          <SaveLinkButton code={code} seatToken={seatToken} />
        </>
      )}
    </main>
  );
}
