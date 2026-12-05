import { describe, expect, test } from 'vitest';
import { generateSeatToken } from '@/server/tokens';
import {
  completeSchema,
  createSessionSchema,
  joinSchema,
  reportSchema,
  sessionCodeSchema,
  signFrameSchema,
} from '@/server/schemas';

const seatToken = generateSeatToken();

describe('sessionCodeSchema', () => {
  test('accepts an 8 character url-safe code', () => {
    expect(sessionCodeSchema.safeParse('aB3_-xYz').success).toBe(true);
  });

  test.each(['short', 'toolongcode', 'has space', 'bad/char'])(
    'rejects %s',
    (code) => {
      expect(sessionCodeSchema.safeParse(code).success).toBe(false);
    },
  );
});

describe('createSessionSchema', () => {
  test('accepts a minimal duo and applies defaults', () => {
    const parsed = createSessionSchema.parse({ mode: 'duo' });

    expect(parsed).toMatchObject({
      mode: 'duo',
      deck: 'besties',
      look: 'mono',
      audio: null,
    });
  });

  test('trims and keeps optional host details', () => {
    const parsed = createSessionSchema.parse({
      mode: 'duo',
      displayName: '  Asha ',
      city: 'Pune',
      songTitle: 'Blue Hour',
    });

    expect(parsed.displayName).toBe('Asha');
    expect(parsed.songTitle).toBe('Blue Hour');
  });

  test('rejects trio until it ships', () => {
    expect(createSessionSchema.safeParse({ mode: 'trio' }).success).toBe(false);
  });

  test('rejects unknown decks, looks and beats', () => {
    expect(
      createSessionSchema.safeParse({ mode: 'duo', deck: 'nope' }).success,
    ).toBe(false);
    expect(
      createSessionSchema.safeParse({ mode: 'duo', look: 'nope' }).success,
    ).toBe(false);
    expect(
      createSessionSchema.safeParse({ mode: 'duo', audio: '77' }).success,
    ).toBe(false);
  });

  test('rejects over-long free text', () => {
    const tooLong = 'x'.repeat(49);

    expect(
      createSessionSchema.safeParse({ mode: 'duo', songTitle: tooLong })
        .success,
    ).toBe(false);
    expect(
      createSessionSchema.safeParse({ mode: 'duo', displayName: tooLong })
        .success,
    ).toBe(false);
  });
});

describe('joinSchema', () => {
  test('accepts an empty body', () => {
    expect(joinSchema.parse({})).toEqual({});
  });

  test('rejects over-long names', () => {
    expect(joinSchema.safeParse({ displayName: 'x'.repeat(41) }).success).toBe(
      false,
    );
  });
});

describe('signFrameSchema', () => {
  test('accepts poses 0 to 3', () => {
    [0, 1, 2, 3].forEach((poseIndex) => {
      expect(signFrameSchema.safeParse({ seatToken, poseIndex }).success).toBe(
        true,
      );
    });
  });

  test.each([-1, 4, 1.5, '1'])('rejects pose %s', (poseIndex) => {
    expect(signFrameSchema.safeParse({ seatToken, poseIndex }).success).toBe(
      false,
    );
  });

  test('rejects a malformed seat token', () => {
    expect(
      signFrameSchema.safeParse({ seatToken: 'nope', poseIndex: 0 }).success,
    ).toBe(false);
  });
});

describe('completeSchema', () => {
  test('requires a well formed seat token', () => {
    expect(completeSchema.safeParse({ seatToken }).success).toBe(true);
    expect(completeSchema.safeParse({}).success).toBe(false);
  });
});

describe('reportSchema', () => {
  test('accepts a reason with an optional session code', () => {
    expect(
      reportSchema.safeParse({ code: 'aB3_-xYz', reason: 'Not ok' }).success,
    ).toBe(true);
    expect(reportSchema.safeParse({ reason: 'Not ok' }).success).toBe(true);
  });

  test('rejects an empty or oversized reason', () => {
    expect(reportSchema.safeParse({ reason: '   ' }).success).toBe(false);
    expect(reportSchema.safeParse({ reason: 'x'.repeat(501) }).success).toBe(
      false,
    );
  });
});
