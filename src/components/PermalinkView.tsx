'use client';

import { useEffect, useRef, useState } from 'react';
import { openPermalink, type Permalink } from '@/booth/permalink';
import { readLinkToken } from '@/booth/private-link';
import { HostShare } from './HostShare';
import { NoticePage, Page } from './NoticePage';
import { StripResult } from './StripResult';

interface PermalinkViewProps {
  code: string;
}

type ViewState = Permalink | { kind: 'loading' };

/**
 * Removes the token from the address bar. Waits a tick so the app router has
 * wrapped `replaceState` and learns the clean URL.
 */
function scheduleFragmentStrip(): () => void {
  const timer = window.setTimeout(() => {
    const { hash, pathname, search } = window.location;
    if (!hash.startsWith('#k=')) return;
    window.history.replaceState(null, '', `${pathname}${search}`);
  });
  return () => window.clearTimeout(timer);
}

export function PermalinkView({ code }: PermalinkViewProps) {
  // A ref, so the token survives the fragment being removed and effect re-runs.
  const linked = useRef<string | null>(null);
  const [view, setView] = useState<ViewState>({ kind: 'loading' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    linked.current ??= readLinkToken(window.location.hash);
    const cancelStrip = scheduleFragmentStrip();
    void openPermalink(code, linked.current).then((result) => {
      if (!cancelled) setView(result);
    });
    return () => {
      cancelled = true;
      cancelStrip();
    };
  }, [code, attempt]);

  function retry(): void {
    setView({ kind: 'loading' });
    setAttempt((current) => current + 1);
  }

  switch (view.kind) {
    case 'loading':
      return (
        <Page>
          <p role="status" className="font-mono text-xs tracking-[0.2em]">
            LOADING
          </p>
        </Page>
      );
    case 'strip':
      return <StripResult code={code} seatToken={view.seatToken} />;
    case 'waiting-host':
      return (
        <HostShare
          seat={{ code, seatToken: view.seatToken, seatIndex: 0 }}
          hostName={view.hostName}
        />
      );
    case 'private':
      return (
        <NoticePage message="This strip is private.">
          <p className="mt-4 text-sm">
            If it is yours, open the private link you saved.
          </p>
        </NoticePage>
      );
    case 'gone':
      return <NoticePage message="This strip has expired or does not exist." />;
    case 'unfinished':
      return (
        <NoticePage
          message="Your half is not finished yet."
          action={{ href: `/b/${code}`, label: 'Finish your half' }}
        />
      );
    case 'offline':
      return (
        <Page>
          <p role="alert">
            We could not reach the server. Check your connection.
          </p>
          <button
            type="button"
            className="mt-6 min-h-11 rounded-full border border-[var(--ink)] px-6 py-3 text-sm font-bold"
            onClick={retry}
          >
            Try again
          </button>
        </Page>
      );
  }
}
