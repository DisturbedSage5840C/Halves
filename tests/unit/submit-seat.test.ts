import { beforeEach, describe, expect, test, vi } from 'vitest';

vi.mock('@/booth/session-client', () => ({
  createSession: vi.fn(),
  joinSession: vi.fn(),
}));
vi.mock('@/booth/upload', () => ({ uploadSeatFrames: vi.fn() }));
vi.mock('@/booth/seat-storage', () => ({ saveSeat: vi.fn() }));

import { saveSeat } from '@/booth/seat-storage';
import { createSession, joinSession } from '@/booth/session-client';
import { submitSeat, type SubmitSeatInput } from '@/booth/submit-seat';
import { uploadSeatFrames } from '@/booth/upload';

const TOKEN = 't'.repeat(43);
const frames = [
  new Blob(['a']),
  new Blob(['b']),
  new Blob(['c']),
  new Blob(['d']),
];

function baseInput(overrides: Partial<SubmitSeatInput> = {}): SubmitSeatInput {
  return {
    role: 'host',
    details: { name: 'Asha', city: 'Pune', song: 'Blue Hour' },
    deck: 'couples',
    look: 'mono',
    audio: null,
    frames,
    ...overrides,
  };
}

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(createSession).mockResolvedValue({
    code: 'abcd1234',
    seatToken: TOKEN,
  });
  vi.mocked(joinSession).mockResolvedValue({ seatIndex: 1, seatToken: TOKEN });
  vi.mocked(uploadSeatFrames).mockResolvedValue(undefined);
});

describe('submitSeat', () => {
  test('host creates the session, saves seat 0, then uploads', async () => {
    const seat = await submitSeat(baseInput());

    expect(seat).toEqual({ code: 'abcd1234', seatToken: TOKEN, seatIndex: 0 });
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        mode: 'duo',
        deck: 'couples',
        displayName: 'Asha',
        city: 'Pune',
        songTitle: 'Blue Hour',
      }),
    );
    expect(saveSeat).toHaveBeenCalledWith('abcd1234', {
      seatToken: TOKEN,
      seatIndex: 0,
    });
    expect(uploadSeatFrames).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'abcd1234', seatToken: TOKEN, frames }),
    );
  });

  test('omits blank details instead of sending empty strings', async () => {
    await submitSeat(baseInput({ details: { name: ' ', city: '', song: '' } }));

    const request = vi.mocked(createSession).mock.calls[0]?.[0];
    expect(request).not.toHaveProperty('displayName');
    expect(request).not.toHaveProperty('city');
    expect(request).not.toHaveProperty('songTitle');
  });

  test('sends trimmed name and city with completion', async () => {
    await submitSeat(
      baseInput({ details: { name: ' Asha ', city: '', song: '' } }),
    );

    expect(uploadSeatFrames).toHaveBeenCalledWith(
      expect.objectContaining({ details: { displayName: 'Asha' } }),
    );
  });

  test('guest joins the given code and keeps the assigned seat index', async () => {
    const seat = await submitSeat(
      baseInput({ role: 'guest', code: 'zzzz9999' }),
    );

    expect(joinSession).toHaveBeenCalledWith('zzzz9999', {
      displayName: 'Asha',
      city: 'Pune',
    });
    expect(createSession).not.toHaveBeenCalled();
    expect(seat).toEqual({ code: 'zzzz9999', seatToken: TOKEN, seatIndex: 1 });
  });

  test('guest without a code is rejected before any request', async () => {
    await expect(submitSeat(baseInput({ role: 'guest' }))).rejects.toThrow(
      /code/i,
    );
    expect(joinSession).not.toHaveBeenCalled();
  });

  test('resume skips create and join and reuses the saved seat', async () => {
    const seat = await submitSeat(
      baseInput({
        resume: { code: 'abcd1234', seatToken: TOKEN, seatIndex: 0 },
      }),
    );

    expect(createSession).not.toHaveBeenCalled();
    expect(joinSession).not.toHaveBeenCalled();
    expect(uploadSeatFrames).toHaveBeenCalledTimes(1);
    expect(seat.seatIndex).toBe(0);
  });

  test('keeps the seat saved when the upload fails so a retry can resume', async () => {
    vi.mocked(uploadSeatFrames).mockRejectedValue(new Error('offline'));

    await expect(submitSeat(baseInput())).rejects.toThrow('offline');
    expect(saveSeat).toHaveBeenCalledTimes(1);
  });
});
