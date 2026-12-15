import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { ShareScreen } from '@/components/ShareScreen';

describe('ShareScreen', () => {
  afterEach(cleanup);

  test('lets the host save a way back to the strip', () => {
    render(
      <ShareScreen
        code="abcd1234"
        seatToken={'a'.repeat(43)}
        hostName="Asha"
      />,
    );

    expect(
      screen.getByRole('button', { name: 'Save my private link' }),
    ).toBeTruthy();
  });
});
