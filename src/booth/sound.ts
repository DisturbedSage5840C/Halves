import type { LoopBpm } from './beat';

function audioContext(): AudioContext {
  return new AudioContext();
}

export function playShutter(): void {
  const context = audioContext();
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = 'square';
  oscillator.frequency.setValueAtTime(180, context.currentTime);
  oscillator.frequency.exponentialRampToValueAtTime(
    60,
    context.currentTime + 0.06,
  );
  gain.gain.setValueAtTime(0.06, context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.07);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start();
  oscillator.stop(context.currentTime + 0.08);
  oscillator.addEventListener('ended', () => void context.close());
}

export function playBeatLoop(bpm: LoopBpm): () => void {
  const context = audioContext();
  const interval = 60 / bpm;
  let beat = 0;
  const tick = () => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = beat % 4 === 0 ? 'sine' : 'triangle';
    oscillator.frequency.value = beat % 4 === 0 ? 100 : 260;
    gain.gain.setValueAtTime(0.045, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.08);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.09);
    beat += 1;
  };
  tick();
  const timer = window.setInterval(tick, interval * 1000);
  return () => {
    window.clearInterval(timer);
    void context.close();
  };
}
