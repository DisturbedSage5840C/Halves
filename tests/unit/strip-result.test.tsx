import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { loadRevealStrip, renderStripBlob, downloadBlob } = vi.hoisted(() => ({
  loadRevealStrip: vi.fn(),
  renderStripBlob: vi.fn(),
  downloadBlob: vi.fn(),
}));

vi.mock('@/booth/reveal-strip', () => ({ loadRevealStrip }));
vi.mock('@/strip/exports', () => ({
  renderStripBlob,
  downloadBlob,
  resolveStripFonts: () => ({ serif: 'serif', mono: 'monospace' }),
  stripFilename: (slug: string) => `halves-${slug}.png`,
}));

const { StripResult } = await import('@/components/StripResult');

function strip(waiting: number) {
  return {
    config: {
      seats: 2,
      names: ['Asha', ''],
      cities: ['Pune', ''],
      dateLabel: '01 DEC 2026',
    },
    frames: [[], []],
    waiting,
  };
}

function show() {
  return render(<StripResult code="abcd1234" seatToken="token-0" />);
}

describe('StripResult', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    renderStripBlob.mockResolvedValue(new Blob(['png']));
    URL.createObjectURL = vi.fn(() => 'blob:strip');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(cleanup);

  test('shows the rendered strip and downloads it', async () => {
    loadRevealStrip.mockResolvedValue(strip(0));

    show();
    fireEvent.click(
      await screen.findByRole('button', { name: 'Download PNG' }),
    );

    expect(loadRevealStrip).toHaveBeenCalledWith('abcd1234', 'token-0');
    expect(
      screen.getByAltText('Your finished film strip').getAttribute('src'),
    ).toBe('blob:strip');
    expect(downloadBlob).toHaveBeenCalledWith(
      expect.any(Blob),
      'halves-abcd1234.png',
    );
    expect(screen.queryByText(/slot stays empty/)).toBeNull();
  });

  test('offers to save the private link', async () => {
    loadRevealStrip.mockResolvedValue(strip(0));

    show();

    expect(
      await screen.findByRole('button', { name: 'Save my private link' }),
    ).toBeTruthy();
  });

  test('says when the other half is still missing', async () => {
    loadRevealStrip.mockResolvedValue(strip(1));

    show();

    expect(await screen.findByText(/slot stays empty/)).toBeTruthy();
  });

  test('offers a retry when the strip cannot be loaded', async () => {
    loadRevealStrip.mockRejectedValueOnce(new Error('offline'));
    loadRevealStrip.mockResolvedValue(strip(0));

    show();
    fireEvent.click(await screen.findByRole('button', { name: 'Try again' }));

    expect(
      await screen.findByRole('button', { name: 'Download PNG' }),
    ).toBeTruthy();
  });
});
