import { beforeEach, describe, expect, test, vi } from 'vitest';
import { forgetSeat, loadSeat, saveSeat } from '@/booth/seat-storage';
import { createMemoryStorage } from './memory-storage';

describe('seat storage', () => {
  beforeEach(() => {
    vi.stubGlobal('localStorage', createMemoryStorage());
  });

  test('round-trips a seat per session code', () => {
    saveSeat('abcd1234', { seatToken: 't'.repeat(43), seatIndex: 0 });

    expect(loadSeat('abcd1234')).toEqual({
      seatToken: 't'.repeat(43),
      seatIndex: 0,
    });
    expect(loadSeat('zzzzzzzz')).toBeNull();
  });

  test('treats corrupt stored data as no seat', () => {
    localStorage.setItem('halves:seat:abcd1234', '{not json');

    expect(loadSeat('abcd1234')).toBeNull();
  });

  test('rejects stored data with the wrong shape', () => {
    localStorage.setItem(
      'halves:seat:abcd1234',
      JSON.stringify({ seatToken: 5 }),
    );

    expect(loadSeat('abcd1234')).toBeNull();
  });

  test('forgets a seat', () => {
    saveSeat('abcd1234', { seatToken: 't'.repeat(43), seatIndex: 1 });
    forgetSeat('abcd1234');

    expect(loadSeat('abcd1234')).toBeNull();
  });
});
