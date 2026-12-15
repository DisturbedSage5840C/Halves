import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { RequestError } from '@/booth/request-error';
import { loadSeat, saveSeat } from '@/booth/seat-storage';
import { createMemoryStorage } from './memory-storage';

const { fetchReveal, fetchSessionMeta, loadDraft } = vi.hoisted(() => ({
  fetchReveal: vi.fn(),
  fetchSessionMeta: vi.fn(),
  loadDraft: vi.fn(),
}));

vi.mock('@/booth/reveal-client', () => ({ fetchReveal, fetchSessionMeta }));
vi.mock('@/booth/draft-storage', () => ({ loadDraft, moveDraft: vi.fn() }));
vi.mock('@/components/Booth', () => ({ Booth: () => <p>booth</p> }));

const { GuestEntry } = await import('@/components/GuestEntry');

describe('GuestEntry with a saved seat and no draft', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubGlobal('localStorage', createMemoryStorage());
    saveSeat('abcd1234', { seatToken: 'token-1', seatIndex: 1 });
    loadDraft.mockResolvedValue(null);
    fetchSessionMeta.mockResolvedValue({
      seats: 2,
      completed: 1,
      status: 'open',
      kept: false,
      expiresAt: '2999-01-01T00:00:00.000Z',
    });
  });

  afterEach(cleanup);

  test('goes back to the booth when that seat never finished', async () => {
    fetchReveal.mockRejectedValue(new RequestError('not yet', 403));

    render(<GuestEntry code="abcd1234" />);

    expect(await screen.findByText('booth')).toBeTruthy();
    expect(fetchReveal).toHaveBeenCalledWith('abcd1234', 'token-1');
  });

  test('welcomes someone whose seat was given away', async () => {
    fetchReveal.mockRejectedValue(new RequestError('unknown token', 401));

    render(<GuestEntry code="abcd1234" />);

    expect(await screen.findByRole('button', { name: 'Start' })).toBeTruthy();
    expect(loadSeat('abcd1234')).toBeNull();
  });

  test('says the strip is taken when the seat was given to someone who finished', async () => {
    fetchReveal.mockRejectedValue(new RequestError('unknown token', 401));
    fetchSessionMeta.mockResolvedValue({
      seats: 2,
      completed: 2,
      status: 'complete',
      kept: false,
      expiresAt: '2999-01-01T00:00:00.000Z',
    });

    render(<GuestEntry code="abcd1234" />);

    expect(
      await screen.findByText('Both halves of this strip are already taken.'),
    ).toBeTruthy();
  });

  test('links to the strip when that seat finished', async () => {
    fetchReveal.mockResolvedValue({ you: 1, seats: [] });

    render(<GuestEntry code="abcd1234" />);

    expect(
      await screen.findByRole('link', { name: 'See your strip' }),
    ).toBeTruthy();
  });
});
