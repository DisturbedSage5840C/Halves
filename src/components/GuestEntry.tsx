'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import {
  decideGuestEntry,
  type GuestEntry as Entry,
} from '@/booth/guest-entry';
import { loadDraft, moveDraft } from '@/booth/draft-storage';
import { RequestError } from '@/booth/request-error';
import {
  fetchReveal,
  fetchSessionMeta,
  type SessionMeta,
} from '@/booth/reveal-client';
import { forgetSeat, loadSeat, saveSeat } from '@/booth/seat-storage';
import { joinSession } from '@/booth/session-client';
import type { SeatRef } from '@/booth/submit-seat';
import { Booth, type GuestConfig } from './Booth';
import { NoticePage, Page } from './NoticePage';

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

/** A saved seat only ends at "returning" when the server agrees its half is in. */
async function resolveSavedSeat(
  code: string,
  seatToken: string,
  hasDraft: boolean,
  meta: SessionMeta,
): Promise<Entry> {
  try {
    await fetchReveal(code, seatToken);
    return 'returning';
  } catch (error) {
    const status = error instanceof RequestError ? error.status : null;
    // Not finished: the booth picks this seat up again.
    if (status === 403) return 'welcome';
    if (status === 401) {
      // The seat was given to someone else.
      forgetSeat(code);
      return hasDraft ? 'welcome' : decideGuestEntry(meta, null, new Date());
    }
    return hasDraft ? 'welcome' : 'returning';
  }
}

function guestConfig(
  code: string,
  meta: SessionMeta,
  seat?: SeatRef,
): GuestConfig {
  return {
    seat,
    code,
    deck: meta.deck,
    look: meta.look,
    audio: meta.audio,
    hostName: meta.hostName,
  };
}

export function GuestEntry({ code }: GuestEntryProps) {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });
  const [seat, setSeat] = useState<SeatRef | null>(null);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [takenWithDraft, setTakenWithDraft] = useState(false);

  async function start() {
    setClaiming(true);
    setClaimError(null);
    try {
      const joined = await joinSession(code, {});
      saveSeat(code, joined);
      setSeat({ code, ...joined });
    } catch (error) {
      if (error instanceof RequestError && error.status === 409) {
        setTakenWithDraft((await loadDraft(code)) !== null);
        setClaimError('Both halves of this strip are already taken.');
      } else {
        setClaimError('We could not start. Check your connection.');
      }
    } finally {
      setClaiming(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const meta = await fetchSessionMeta(code);
        const hasDraft = (await loadDraft(code)) !== null;
        if (cancelled) return;
        const stored = loadSeat(code);
        const decided = decideGuestEntry(meta, stored, new Date());
        const entry =
          decided === 'returning' && stored
            ? await resolveSavedSeat(code, stored.seatToken, hasDraft, meta)
            : decided;
        if (cancelled) return;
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
    return <NoticePage message={DEAD_ENDS[entry]} />;
  }
  if (entry === 'returning') {
    return (
      <NoticePage
        message="You already took your half."
        action={{ href: `/s/${code}`, label: 'See your strip' }}
      />
    );
  }
  if (meta === null) return <NoticePage message={DEAD_ENDS['not-found']} />;

  const stored = loadSeat(code);
  const active = seat ?? (stored ? { code, ...stored } : null);
  if (active) return <Booth guest={guestConfig(code, meta, active)} />;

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
      {claimError && (
        <p role="alert" className="mt-4 text-sm">
          {claimError}
        </p>
      )}
      <button
        className="mt-8 min-h-11 rounded-full bg-[var(--curtain)] px-6 py-3 text-sm font-bold text-[var(--paper)] disabled:opacity-50"
        disabled={claiming}
        onClick={() => void start()}
      >
        Start
      </button>
      {takenWithDraft && (
        <Link
          href="/b/new"
          onClick={() => void moveDraft(code, 'new')}
          className="mt-4 block text-sm underline"
        >
          Start your own strip with these photos
        </Link>
      )}
    </Page>
  );
}
