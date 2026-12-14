import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { HostShare } from '@/components/HostShare';

const watchSession = vi.hoisted(() => vi.fn());
vi.mock('@/booth/watch-session', () => ({ watchSession }));
vi.mock('@/components/ShareScreen', () => ({
  ShareScreen: ({ code, hostName }: { code: string; hostName: string }) => (
    <p>
      share {code} from {hostName}
    </p>
  ),
}));
vi.mock('@/components/StripResult', () => ({
  StripResult: ({ code, seatToken }: { code: string; seatToken: string }) => (
    <p>
      strip {code} for {seatToken}
    </p>
  ),
}));

const SEAT = { code: 'abcd1234', seatToken: 'token-0', seatIndex: 0 };

afterEach(() => {
  cleanup();
  watchSession.mockReset();
});

describe('HostShare', () => {
  test('shows the share screen, then the strip once everyone has finished', () => {
    const stop = vi.fn();
    watchSession.mockReturnValue(stop);
    render(<HostShare seat={SEAT} hostName="Asha" />);
    expect(screen.getByText('share abcd1234 from Asha')).toBeTruthy();

    const [code, onComplete] = watchSession.mock.calls[0];
    act(() => onComplete());

    expect(code).toBe('abcd1234');
    expect(screen.getByText('strip abcd1234 for token-0')).toBeTruthy();
  });

  test('stops watching when it leaves the screen', () => {
    const stop = vi.fn();
    watchSession.mockReturnValue(stop);
    const view = render(<HostShare seat={SEAT} hostName="Asha" />);

    view.unmount();

    expect(stop).toHaveBeenCalled();
  });
});
