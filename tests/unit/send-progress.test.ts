import { describe, expect, test } from 'vitest';
import { RequestError } from '@/booth/request-error';
import { canRetrySend, sendingLabel } from '@/booth/send-progress';

describe('sendingLabel', () => {
  test('shows the next pose being sent while uploads are in flight', () => {
    expect(sendingLabel(1, 4)).toBe('Sending 2 of 4…');
  });

  test('starts at 1 of 4 before anything is stored', () => {
    expect(sendingLabel(0, 4)).toBe('Sending 1 of 4…');
  });

  test('says finishing once every pose is stored', () => {
    expect(sendingLabel(4, 4)).toBe('Finishing up…');
  });
});

describe('canRetrySend', () => {
  test('retries network failures and server errors', () => {
    expect(canRetrySend(new TypeError('Failed to fetch'))).toBe(true);
    expect(canRetrySend(new RequestError('boom', 500))).toBe(true);
    expect(canRetrySend(new RequestError('slow down', 429))).toBe(true);
  });

  test('does not retry when the seat is taken or the session is gone', () => {
    expect(canRetrySend(new RequestError('taken', 409))).toBe(false);
    expect(canRetrySend(new RequestError('gone', 404))).toBe(false);
    expect(canRetrySend(new RequestError('bad', 400))).toBe(false);
  });
});
