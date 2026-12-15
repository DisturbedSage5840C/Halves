'use client';

import { useEffect, useRef, useState } from 'react';
import { clearDraft, loadDraft, saveDraft } from './draft-storage';
import { useBoothStore, type Draft } from './store';

export const NEW_DRAFT_KEY = 'new';

interface UseDraftOptions {
  draftKey: string;
  /** Called once, after a saved draft was put back into the store. */
  onRestored?: (draft: Draft) => void;
}

/**
 * Keeps photos and details on this device until they are sent.
 * Restores on mount, saves when they change, and exposes `discard` for success.
 */
export function useDraft({ draftKey, onRestored }: UseDraftOptions) {
  const frames = useBoothStore((state) => state.frames);
  const details = useBoothStore((state) => state.details);
  const [ready, setReady] = useState(false);
  const onRestoredRef = useRef(onRestored);

  useEffect(() => {
    onRestoredRef.current = onRestored;
  });

  useEffect(() => {
    let cancelled = false;
    loadDraft(draftKey)
      .then((draft) => {
        if (cancelled) return;
        if (draft) {
          useBoothStore.getState().restore(draft);
          onRestoredRef.current?.(draft);
        }
      })
      .catch(() => {
        // Storage can be blocked (private mode). The booth still works without it.
      })
      .finally(() => {
        if (!cancelled) setReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [draftKey]);

  useEffect(() => {
    if (!ready) return;
    // With no photo left there is nothing worth keeping, details included.
    const write = frames.some((frame) => frame !== null)
      ? saveDraft(draftKey, { frames, details })
      : clearDraft(draftKey);
    write.catch(() => {
      // Storage is best effort; losing it only means no restore after a reload.
    });
  }, [ready, draftKey, frames, details]);

  async function discard() {
    try {
      await clearDraft(draftKey);
    } catch {
      // Nothing to clear if storage is unavailable.
    }
  }

  return { ready, discard };
}
