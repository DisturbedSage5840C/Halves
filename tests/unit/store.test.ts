import { beforeEach, describe, expect, it } from 'vitest';
import { useBoothStore } from '@/booth/store';

const photo = (label: string) => new Blob([label], { type: 'image/jpeg' });

describe('booth store', () => {
  beforeEach(() => useBoothStore.getState().reset());

  it('starts with four empty poses and nothing retaken', () => {
    const { frames, retaken } = useBoothStore.getState();

    expect(frames).toEqual([null, null, null, null]);
    expect(retaken).toEqual([false, false, false, false]);
  });

  it('stores a first capture without using up the retake', () => {
    const first = photo('a');
    useBoothStore.getState().setFrame(1, first);

    const { frames, retaken } = useBoothStore.getState();
    expect(frames[1]).toBe(first);
    expect(retaken[1]).toBe(false);
  });

  it('allows exactly one retake per pose', () => {
    const { setFrame, retakeFrame } = useBoothStore.getState();
    setFrame(2, photo('a'));

    expect(useBoothStore.getState().canRetake(2)).toBe(true);
    const second = photo('b');
    retakeFrame(2, second);

    const after = useBoothStore.getState();
    expect(after.frames[2]).toBe(second);
    expect(after.canRetake(2)).toBe(false);

    after.retakeFrame(2, photo('c'));
    expect(useBoothStore.getState().frames[2]).toBe(second);
  });

  it('does not allow a retake of a pose that was never shot', () => {
    expect(useBoothStore.getState().canRetake(0)).toBe(false);
  });

  it('never mutates the previous frames array', () => {
    const before = useBoothStore.getState().frames;
    useBoothStore.getState().setFrame(0, photo('a'));

    expect(before).toEqual([null, null, null, null]);
    expect(useBoothStore.getState().frames).not.toBe(before);
  });

  it('keeps only the first 40 characters of each detail', () => {
    useBoothStore.getState().setDetail('city', 'x'.repeat(100));

    expect(useBoothStore.getState().details.city).toHaveLength(40);
  });

  it('restore replaces frames and details without marking retakes', () => {
    const saved = [photo('a'), photo('b'), null, null];

    useBoothStore.getState().restore({
      frames: saved,
      details: { name: 'Maya', city: 'Pune', song: '' },
    });

    const after = useBoothStore.getState();
    expect(after.frames[1]).toBe(saved[1]);
    expect(after.details.name).toBe('Maya');
    expect(after.canRetake(0)).toBe(true);
  });

  it('reset clears photos, retakes and details', () => {
    const state = useBoothStore.getState();
    state.setFrame(0, photo('a'));
    state.setDetail('name', 'Maya');
    state.reset();

    const after = useBoothStore.getState();
    expect(after.frames[0]).toBeNull();
    expect(after.details.name).toBe('');
  });
});
