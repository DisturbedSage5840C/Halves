import { cleanup, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const storage = vi.hoisted(() => ({
  clearDraft: vi.fn().mockResolvedValue(undefined),
  loadDraft: vi.fn().mockResolvedValue(null),
  saveDraft: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('@/booth/draft-storage', () => storage);

import { useBoothStore } from '@/booth/store';
import { useDraft } from '@/booth/use-draft';

function Probe() {
  useDraft({ draftKey: 'abc' });
  return null;
}

describe('useDraft', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useBoothStore.getState().reset();
  });
  afterEach(() => {
    // Unmount first so a still-mounted probe does not react to the reset.
    cleanup();
    useBoothStore.getState().reset();
  });

  test('clears the stored draft instead of saving when no photo exists', async () => {
    render(<Probe />);

    await waitFor(() => expect(storage.clearDraft).toHaveBeenCalledWith('abc'));
    expect(storage.saveDraft).not.toHaveBeenCalled();
  });

  test('saves the draft once a photo exists', async () => {
    useBoothStore
      .getState()
      .setFrame(0, new Blob(['x'], { type: 'image/jpeg' }));

    render(<Probe />);

    await waitFor(() => expect(storage.saveDraft).toHaveBeenCalled());
    expect(storage.clearDraft).not.toHaveBeenCalled();
  });
});
