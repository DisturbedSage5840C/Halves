import { create } from 'zustand';
import type { LookId } from './looks';

export const POSE_COUNT = 4;
export const MAX_DETAIL_LENGTH = 40;

export type DetailKey = 'name' | 'city' | 'song';
export type Details = Record<DetailKey, string>;

const emptyFrames = (): (Blob | null)[] => Array(POSE_COUNT).fill(null);
const emptyRetakes = (): boolean[] => Array(POSE_COUNT).fill(false);
const emptyDetails = (): Details => ({ name: '', city: '', song: '' });

interface BoothState {
  frames: (Blob | null)[];
  retaken: boolean[];
  details: Details;
  look: LookId;
  mirrored: boolean;
  setFrame: (index: number, frame: Blob) => void;
  retakeFrame: (index: number, frame: Blob) => void;
  canRetake: (index: number) => boolean;
  setDetail: (key: DetailKey, value: string) => void;
  setLook: (look: LookId) => void;
  toggleMirror: () => void;
  restore: (draft: Draft) => void;
  reset: () => void;
}

/** Photos and details saved on this device before they are sent. */
export interface Draft {
  frames: readonly (Blob | null)[];
  details: Details;
}

function replaceAt<T>(items: readonly T[], index: number, value: T): T[] {
  return items.map((item, current) => (current === index ? value : item));
}

export const useBoothStore = create<BoothState>((set, get) => ({
  frames: emptyFrames(),
  retaken: emptyRetakes(),
  details: emptyDetails(),
  look: 'mono',
  mirrored: true,
  setFrame: (index, frame) =>
    set((state) => ({ frames: replaceAt(state.frames, index, frame) })),
  canRetake: (index) => get().frames[index] !== null && !get().retaken[index],
  retakeFrame: (index, frame) => {
    if (!get().canRetake(index)) return;
    set((state) => ({
      frames: replaceAt(state.frames, index, frame),
      retaken: replaceAt(state.retaken, index, true),
    }));
  },
  setDetail: (key, value) =>
    set((state) => ({
      details: { ...state.details, [key]: value.slice(0, MAX_DETAIL_LENGTH) },
    })),
  setLook: (look) => set({ look }),
  toggleMirror: () => set((state) => ({ mirrored: !state.mirrored })),
  restore: (draft) =>
    set({
      frames: [...draft.frames],
      retaken: emptyRetakes(),
      details: { ...draft.details },
    }),
  reset: () =>
    set({
      frames: emptyFrames(),
      retaken: emptyRetakes(),
      details: emptyDetails(),
    }),
}));
