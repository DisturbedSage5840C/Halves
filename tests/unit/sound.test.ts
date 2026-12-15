import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

interface FakeContext {
  state: 'suspended' | 'running' | 'closed';
  currentTime: number;
  destination: object;
  resume: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
  createOscillator: ReturnType<typeof vi.fn>;
  createGain: ReturnType<typeof vi.fn>;
}

const created: FakeContext[] = [];

function node() {
  const self: Record<string, unknown> = {
    connect: vi.fn(() => self),
    start: vi.fn(),
    stop: vi.fn(),
    addEventListener: vi.fn(),
    frequency: {
      value: 0,
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
    gain: {
      setValueAtTime: vi.fn(),
      exponentialRampToValueAtTime: vi.fn(),
    },
  };
  return self;
}

class FakeAudioContext implements FakeContext {
  state: FakeContext['state'] = 'suspended';
  currentTime = 0;
  destination = {};
  resume = vi.fn(() => {
    this.state = 'running';
    return Promise.resolve();
  });
  close = vi.fn(() => {
    this.state = 'closed';
    return Promise.resolve();
  });
  createOscillator = vi.fn(node);
  createGain = vi.fn(node);
  constructor() {
    created.push(this);
  }
}

describe('shared audio context', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.useFakeTimers();
    created.length = 0;
    vi.stubGlobal('AudioContext', FakeAudioContext);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  test('unlockAudio creates one context and resumes it', async () => {
    const { unlockAudio } = await import('@/booth/sound');

    unlockAudio();
    unlockAudio();

    expect(created).toHaveLength(1);
    expect(created[0]?.resume).toHaveBeenCalled();
  });

  test('the shutter and the beat loop reuse the unlocked context', async () => {
    const { unlockAudio, playShutter, playBeatLoop } =
      await import('@/booth/sound');
    unlockAudio();

    playShutter();
    const stop = playBeatLoop(96);
    stop();

    expect(created).toHaveLength(1);
  });

  test('stopping the beat loop leaves the shared context open', async () => {
    const { unlockAudio, playBeatLoop } = await import('@/booth/sound');
    unlockAudio();

    playBeatLoop(96)();

    expect(created[0]?.close).not.toHaveBeenCalled();
  });

  test('stopping the beat loop ends its ticks', async () => {
    const { unlockAudio, playBeatLoop } = await import('@/booth/sound');
    unlockAudio();
    const stop = playBeatLoop(120);
    const ticksAtStop = created[0]?.createOscillator.mock.calls.length ?? 0;

    stop();
    vi.advanceTimersByTime(5000);

    expect(created[0]?.createOscillator.mock.calls.length).toBe(ticksAtStop);
  });

  test('resumes a suspended context when a sound is requested', async () => {
    const { playShutter } = await import('@/booth/sound');

    playShutter();

    expect(created[0]?.resume).toHaveBeenCalled();
  });
});
