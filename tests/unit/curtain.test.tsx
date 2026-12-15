import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test } from 'vitest';
import { Curtain } from '@/components/Curtain';

describe('Curtain', () => {
  afterEach(cleanup);

  test('starts closed and hidden from assistive technology', () => {
    render(<Curtain open={false} />);

    const curtain = screen.getByTestId('curtain');
    expect(curtain.getAttribute('data-state')).toBe('closed');
    expect(curtain.getAttribute('aria-hidden')).toBe('true');
  });

  test('parts when opened', () => {
    render(<Curtain open />);

    expect(screen.getByTestId('curtain').getAttribute('data-state')).toBe(
      'open',
    );
  });

  test('never blocks taps once open', () => {
    render(<Curtain open />);

    expect(screen.getByTestId('curtain').className).toContain(
      'pointer-events-none',
    );
  });
});
