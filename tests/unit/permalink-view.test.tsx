import { cleanup, render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

const { openPermalink } = vi.hoisted(() => ({ openPermalink: vi.fn() }));

vi.mock('@/booth/permalink', () => ({ openPermalink }));
vi.mock('@/components/StripResult', () => ({
  StripResult: ({ seatToken }: { seatToken: string }) => (
    <p>strip for {seatToken}</p>
  ),
}));
vi.mock('@/components/HostShare', () => ({
  HostShare: ({ hostName }: { hostName: string }) => (
    <p>share from {hostName}</p>
  ),
}));

const { PermalinkView } = await import('@/components/PermalinkView');

const TOKEN = 'a'.repeat(43);

function show() {
  return render(
    <StrictMode>
      <PermalinkView code="abcd1234" />
    </StrictMode>,
  );
}

describe('PermalinkView', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    window.history.replaceState(null, '', '/s/abcd1234');
  });

  afterEach(cleanup);

  test('takes the token out of the address bar and still uses it', async () => {
    window.history.replaceState(null, '', `/s/abcd1234#k=${TOKEN}`);
    openPermalink.mockResolvedValue({ kind: 'strip', seatToken: TOKEN });

    show();

    expect(await screen.findByText(`strip for ${TOKEN}`)).toBeTruthy();
    expect(window.location.hash).toBe('');
    expect(openPermalink).toHaveBeenLastCalledWith('abcd1234', TOKEN);
  });

  test('shows a stranger a private page with a way to start', async () => {
    openPermalink.mockResolvedValue({ kind: 'private' });

    show();

    expect(await screen.findByText('This strip is private.')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'Start your own' }).getAttribute('href'),
    ).toBe('/b/new');
  });

  test('gives a waiting host the invite again', async () => {
    openPermalink.mockResolvedValue({
      kind: 'waiting-host',
      seatToken: TOKEN,
      hostName: 'Asha',
    });

    show();

    expect(await screen.findByText('share from Asha')).toBeTruthy();
  });

  test('sends someone with an unfinished half back to the booth', async () => {
    openPermalink.mockResolvedValue({ kind: 'unfinished' });

    show();

    expect(
      (
        await screen.findByRole('link', { name: 'Finish your half' })
      ).getAttribute('href'),
    ).toBe('/b/abcd1234');
  });
});
