'use client';

import { useMemo, useState } from 'react';
import { renderSVG } from 'uqr';
import { inviteMessage, inviteUrl } from '@/lib/share';
import { SaveLinkButton } from './SaveLinkButton';

interface ShareScreenProps {
  code: string;
  seatToken: string;
  hostName: string;
}

const MAX_RECIPIENT_LENGTH = 40;
const COPIED_RESET_MS = 2000;

function qrDataUrl(url: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(renderSVG(url))}`;
}

export function ShareScreen({ code, seatToken, hostName }: ShareScreenProps) {
  const [recipient, setRecipient] = useState('');
  const [copied, setCopied] = useState(false);
  const url = inviteUrl(window.location.origin, code);
  const message = inviteMessage({ url, recipientName: recipient, hostName });
  const qr = useMemo(() => qrDataUrl(url), [url]);
  const canShare = typeof navigator.share === 'function';

  async function copyMessage() {
    await navigator.clipboard.writeText(message);
    setCopied(true);
    window.setTimeout(() => setCopied(false), COPIED_RESET_MS);
  }

  async function shareMessage() {
    try {
      await navigator.share({ text: message });
    } catch (error) {
      // Closing the share sheet is a cancel, not a failure.
      if (!(error instanceof DOMException && error.name === 'AbortError')) {
        throw error;
      }
    }
  }

  return (
    <main className="min-h-screen bg-[var(--paper)] px-5 py-8 text-[var(--ink)]">
      <section className="mx-auto max-w-md">
        <p className="font-mono text-xs tracking-[0.2em] text-[var(--curtain)]">
          YOUR HALF IS IN
        </p>
        <h1 className="mt-3 font-serif text-4xl">Now send the other half.</h1>
        <label className="mt-6 block text-sm">
          I&apos;ll give it to (optional)
          <input
            className="mt-1 w-full rounded border border-[var(--ink)]/30 bg-transparent px-3 py-3 text-base"
            value={recipient}
            maxLength={MAX_RECIPIENT_LENGTH}
            placeholder="Mira"
            onChange={(event) => setRecipient(event.target.value)}
          />
        </label>
        <p className="mt-5 rounded bg-[var(--ink)]/5 p-3 text-sm break-words">
          {message}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          {canShare && (
            <button
              className="min-h-11 rounded-full bg-[var(--curtain)] px-4 py-3 text-sm font-bold text-[var(--paper)]"
              onClick={shareMessage}
            >
              Share
            </button>
          )}
          <button
            className="min-h-11 rounded-full border border-[var(--ink)] px-4 py-3 text-sm"
            onClick={copyMessage}
          >
            {copied ? 'Copied' : 'Copy message'}
          </button>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URL */}
        <img
          src={qr}
          alt={`QR code for ${url}`}
          className="mx-auto mt-8 w-48 max-w-full"
        />
        <p className="mt-3 text-center text-xs text-[var(--muted)]">
          Or let them scan this.
        </p>
        <SaveLinkButton code={code} seatToken={seatToken} />
      </section>
    </main>
  );
}
