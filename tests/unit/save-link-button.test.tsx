import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, test, vi } from 'vitest';
import { SaveLinkButton } from '@/components/SaveLinkButton';

const TOKEN = 'a'.repeat(43);
const LINK = `${window.location.origin}/s/abcd1234#k=${TOKEN}`;

function pressSave(writeText: (text: string) => Promise<void>) {
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
  render(<SaveLinkButton code="abcd1234" seatToken={TOKEN} />);
  fireEvent.click(screen.getByRole('button', { name: 'Save my private link' }));
}

describe('SaveLinkButton', () => {
  afterEach(cleanup);

  test('copies the private link and warns who can use it', async () => {
    const writeText = vi.fn(async () => {});

    pressSave(writeText);

    expect((await screen.findByRole('status')).textContent).toMatch(/Copied/);
    expect(writeText).toHaveBeenCalledWith(LINK);
  });

  test('shows the link to copy by hand when the clipboard refuses', async () => {
    pressSave(async () => {
      throw new DOMException('denied', 'NotAllowedError');
    });

    const field = await screen.findByLabelText('Your private link');
    expect((field as HTMLInputElement).value).toBe(LINK);
  });

  test('has its live region in place before anything is announced', () => {
    render(<SaveLinkButton code="abcd1234" seatToken={TOKEN} />);

    expect(screen.getByRole('status').textContent).toBe('');
  });

  test('moves focus to the link when it has to be copied by hand', async () => {
    pressSave(async () => {
      throw new DOMException('denied', 'NotAllowedError');
    });

    const field = await screen.findByLabelText('Your private link');
    expect(document.activeElement).toBe(field);
  });

  test('announces the warning in the same live region when copying by hand', async () => {
    pressSave(async () => {
      throw new DOMException('denied', 'NotAllowedError');
    });

    await screen.findByLabelText('Your private link');
    expect(screen.getByRole('status').textContent).toMatch(
      /keep it to yourself/,
    );
  });
});
