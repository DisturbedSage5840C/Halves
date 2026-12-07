import { beforeEach, describe, expect, test, vi } from 'vitest';
import { forgetSeat, loadSeat, saveSeat } from '@/booth/seat-storage';

function createMemoryStorage(): Storage {
  const entries = new Map<string, string>();
  return {
    get length() {
      return entries.size;
    },
    clear: () => entries.clear(),
    getItem: (key) => entries.get(key) ?? null,
    key: (index) => Array.from(entries.keys())[index] ?? null,
    removeItem: (key) => void entries.delete(key),
    setItem: (key, value) => void entries.set(key, String(value)),
  };
}

describe('seat storage', () => {
  // Newer Node defines a global localStorage that shadows jsdom's and is
  // undefined without --localstorage-file, so supply our own.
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
