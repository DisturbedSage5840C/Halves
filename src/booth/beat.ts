export const loopBpms = [84, 96, 108, 120] as const;
export type LoopBpm = (typeof loopBpms)[number];

export function beatDuration(bpm: LoopBpm): number {
  return 60_000 / bpm;
}

export function countdownSchedule(bpm: LoopBpm): number[] {
  const beat = beatDuration(bpm);
  return [0, beat, beat * 2, beat * 3];
}

export function silentCountdownSchedule(): number[] {
  return [0, 1000, 2000, 3000];
}
