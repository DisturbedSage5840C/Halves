'use client';

import { useState } from 'react';
import { privateLink } from '@/booth/private-link';

interface SaveLinkButtonProps {
  code: string;
  seatToken: string;
}

type SaveState =
  | { status: 'idle' }
  | { status: 'copied' }
  | { status: 'manual'; link: string };

const WARNING =
  'Anyone with this link can see the strip, so keep it to yourself.';

/** Copies the link that brings this seat back on another device. */
export function SaveLinkButton({ code, seatToken }: SaveLinkButtonProps) {
  const [save, setSave] = useState<SaveState>({ status: 'idle' });

  async function copyLink(): Promise<void> {
    const link = privateLink(window.location.origin, code, seatToken);
    try {
      await navigator.clipboard.writeText(link);
      setSave({ status: 'copied' });
    } catch {
      // Clipboard access can be refused, so show the link to copy by hand.
      setSave({ status: 'manual', link });
    }
  }

  return (
    <div className="mt-6 text-center">
      <button
        type="button"
        className="min-h-11 px-4 text-sm font-bold underline"
        onClick={() => void copyLink()}
      >
        Save my private link
      </button>
      {save.status === 'copied' && (
        <p role="status" className="mt-2 text-xs text-[var(--muted)]">
          Copied. {WARNING}
        </p>
      )}
      {save.status === 'manual' && (
        <>
          <label className="mt-2 block text-xs">
            Your private link
            <input
              readOnly
              value={save.link}
              className="mt-1 min-h-11 w-full rounded border border-[var(--ink)]/30 bg-transparent px-3 text-base"
              onFocus={(event) => event.target.select()}
            />
          </label>
          <p className="mt-2 text-xs text-[var(--muted)]">{WARNING}</p>
        </>
      )}
    </div>
  );
}
