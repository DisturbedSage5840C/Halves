import { create } from 'zustand';
import type { LookId } from './looks';

type BoothState = {
  frames: (Blob | null)[];
  look: LookId;
  mirrored: boolean;
  setFrame: (index: number, frame: Blob) => void;
  setLook: (look: LookId) => void;
  toggleMirror: () => void;
};

export const useBoothStore = create<BoothState>((set) => ({
  frames: [null, null, null, null],
  look: 'mono',
  mirrored: true,
  setFrame: (index, frame) =>
    set((state) => ({
      frames: state.frames.map((item, current) =>
        current === index ? frame : item,
      ),
    })),
  setLook: (look) => set({ look }),
  toggleMirror: () => set((state) => ({ mirrored: !state.mirrored })),
}));
