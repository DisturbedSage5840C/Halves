'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  decideGuestEntry,
  type GuestEntry as Entry,
} from '@/booth/guest-entry';
import { RequestError } from '@/booth/request-error';
import { fetchSessionMeta, type SessionMeta } from '@/booth/reveal-client';
import { loadSeat } from '@/booth/seat-storage';
import { Booth, type GuestConfig } from './Booth';

interface GuestEntryProps {
  code: string;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'ready'; entry: Entry; meta: SessionMeta | null };

const DEAD_ENDS: Record<'not-found' | 'expired' | 'full', string> = {
  'not-found': 'We could not find that strip.',
  expired: 'This strip has expired and its photos are gone.',
  full: 'Both halves of this strip are already taken.',
};

function Page({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-[var(--paper)] px-5 py-10 text-[var(--ink)]">
      <section className="mx-auto max-w-md">{children}</section>
    </main>
  );
}

function DeadEnd({ message }: { message: string }) {
  return (
    <Page>
      <h1 className="font-serif text-3xl">{message}</h1>
      <Link
        href="/b/new"
        className="mt-8 inline-block min-h-11 rounded-full bg-[var(--curtain)] px-6 py-3 text-sm font-bold text-[var(--paper)]"
      >
        Start your own
      </Link>
    </Page>
  );
}

function guestConfig(code: string, meta: SessionMeta): GuestConfig {
  return {
    code,
    deck: meta.deck,
    look: meta.look,
    audio: meta.audio,
    hostName: meta.hostName,
  };
}

export function GuestEntry({ code }: GuestEntryProps) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [started, setStarted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const meta = await fetchSessionMeta(code);
        if (cancelled) return;
        const entry = decideGuestEntry(meta, loadSeat(code), new Date());
        setState({ kind: 'ready', entry, meta });
      } catch (error) {
        if (cancelled) return;
        if (error instanceof RequestError && error.status === 404) {
          setState({ kind: 'ready', entry: 'not-found', meta: null });
          return;
        }
        setState({
          kind: 'error',
          message: 'We could not reach the server. Check your connection.',
        });
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [code]);

  if (state.kind === 'loading') {
    return (
      <Page>
        <p className="font-mono text-xs tracking-[0.2em]">LOADING</p>
      </Page>
    );
  }
  if (state.kind === 'error') {
    return (
      <Page>
        <p role="alert">{state.message}</p>
      </Page>
    );
  }

  const { entry, meta } = state;
  if (entry === 'not-found' || entry === 'expired' || entry === 'full') {
    return <DeadEnd message={DEAD_ENDS[entry]} />;
  }
  if (entry === 'returning') {
    return (
      <Page>
        <h1 className="font-serif text-3xl">You already took your half.</h1>
        <Link
          href={`/s/${code}`}
          className="mt-8 inline-block min-h-11 rounded-full bg-[var(--curtain)] px-6 py-3 text-sm font-bold text-[var(--paper)]"
        >
          See your strip
        </Link>
      </Page>
    );
  }
  if (meta === null) return <DeadEnd message={DEAD_ENDS['not-found']} />;

  if (started) return <Booth guest={guestConfig(code, meta)} />;

  const host = meta.hostName ?? 'Someone';
  return (
    <Page>
      <p className="font-mono text-xs tracking-[0.2em] text-[var(--curtain)]">
        HALVES
      </p>
      <h1 className="mt-3 font-serif text-4xl">
        {host}&apos;s half is waiting.
      </h1>
      <p className="mt-4 text-sm">
        Take four photos. You will both see the full strip once yours is in.
      </p>
      <button
        className="mt-8 min-h-11 rounded-full bg-[var(--curtain)] px-6 py-3 text-sm font-bold text-[var(--paper)]"
        onClick={() => setStarted(true)}
      >
        Start
      </button>
    </Page>
  );
}
