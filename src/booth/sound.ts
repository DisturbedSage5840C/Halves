import type { LoopBpm } from './beat';

const SHUTTER_START_HZ = 180;
const SHUTTER_END_HZ = 60;
const SHUTTER_SWEEP_SECONDS = 0.06;
const SHUTTER_FADE_SECONDS = 0.07;
const SHUTTER_STOP_SECONDS = 0.08;
const SHUTTER_GAIN = 0.06;
const BEAT_GAIN = 0.045;
const BEAT_FADE_SECONDS = 0.08;
const BEAT_STOP_SECONDS = 0.09;
const SILENT_GAIN = 0.001;
const BEATS_PER_BAR = 4;
const DOWNBEAT_HZ = 100;
const OFFBEAT_HZ = 260;

let sharedContext: AudioContext | null = null;

/**
 * One context for the whole page. Browsers only let a context start inside a
 * user gesture, and a fresh one per sound stays suspended on iOS Safari.
 */
function audioContext(): AudioContext {
  if (sharedContext === null || sharedContext.state === 'closed') {
    sharedContext = new AudioContext();
  }
  if (sharedContext.state === 'suspended') {
    void sharedContext.resume().catch(() => {
      // Still blocked: the next tap calls unlockAudio again.
    });
  }
  return sharedContext;
}

/** Call from the first tap so later sounds are allowed to play. */
export function unlockAudio(): void {
  audioContext();
}

export function playShutter(): void {
  const context = audioContext();
  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'square';
  oscillator.frequency.setValueAtTime(SHUTTER_START_HZ, now);
  oscillator.frequency.exponentialRampToValueAtTime(
    SHUTTER_END_HZ,
    now + SHUTTER_SWEEP_SECONDS,
  );
  gain.gain.setValueAtTime(SHUTTER_GAIN, now);
  gain.gain.exponentialRampToValueAtTime(
    SILENT_GAIN,
    now + SHUTTER_FADE_SECONDS,
  );
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(now + SHUTTER_STOP_SECONDS);
}

export function playBeatLoop(bpm: LoopBpm): () => void {
  const context = audioContext();
  const intervalMs = (60 / bpm) * 1000;
  let beat = 0;
  const tick = () => {
    const now = context.currentTime;
    const downbeat = beat % BEATS_PER_BAR === 0;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = downbeat ? 'sine' : 'triangle';
    oscillator.frequency.value = downbeat ? DOWNBEAT_HZ : OFFBEAT_HZ;
    gain.gain.setValueAtTime(BEAT_GAIN, now);
    gain.gain.exponentialRampToValueAtTime(
      SILENT_GAIN,
      now + BEAT_FADE_SECONDS,
    );
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(now + BEAT_STOP_SECONDS);
    beat += 1;
  };
  tick();
  const timer = window.setInterval(tick, intervalMs);
  return () => window.clearInterval(timer);
}
