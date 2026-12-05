import { describe, expect, test } from 'vitest';
import { stripFilename } from '@/strip/exports';

describe('stripFilename', () => {
  test('slugifies names into a png filename', () => {
    expect(stripFilename('Asha + Ben')).toBe('halves-asha-ben.png');
  });

  test('strips punctuation and trims separators', () => {
    expect(stripFilename('  --Zoë & Co.!-- ')).toBe('halves-zo-co.png');
  });

  test('falls back to a generic name when nothing usable remains', () => {
    expect(stripFilename('   ')).toBe('halves-strip.png');
    expect(stripFilename('★★★')).toBe('halves-strip.png');
  });
});
