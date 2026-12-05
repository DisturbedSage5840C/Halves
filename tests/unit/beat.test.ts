import { describe, expect, it } from 'vitest';
import {
  beatDuration,
  countdownSchedule,
  silentCountdownSchedule,
} from '@/booth/beat';

describe('booth timing', () => {
  it('derives one beat from BPM', () => {
    expect(beatDuration(120)).toBe(500);
    expect(beatDuration(84)).toBeCloseTo(714.286, 2);
  });

  it('schedules three counts and a shutter on the beat', () => {
    expect(countdownSchedule(120)).toEqual([0, 500, 1000, 1500]);
    expect(silentCountdownSchedule()).toEqual([0, 1000, 2000, 3000]);
  });
});
