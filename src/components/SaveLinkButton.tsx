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

function announcement(save: SaveState): string {
  if (save.status === 'copied') return `Copied. ${WARNING}`;
  if (save.status === 'manual') return `Copy the link below. ${WARNING}`;
  return '';
}

function focusAndSelect(input: HTMLInputElement | null): void {
  input?.focus();
}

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
      {/* Rendered from the start: screen readers skip a live region that mounts with its text. */}
      <p
        role="status"
        aria-live="polite"
        className="mt-2 min-h-4 text-xs text-[var(--muted)]"
      >
        {announcement(save)}
      </p>
      {save.status === 'manual' && (
        <label className="mt-2 block text-xs">
          Your private link
          <input
            ref={focusAndSelect}
            readOnly
            value={save.link}
            className="mt-1 min-h-11 w-full rounded border border-[var(--ink)]/30 bg-transparent px-3 text-base"
            onFocus={(event) => event.target.select()}
          />
        </label>
      )}
    </div>
  );
}
