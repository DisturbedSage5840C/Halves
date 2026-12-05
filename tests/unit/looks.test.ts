import { describe, expect, it } from 'vitest';
import { applyLookToPixels, type LookId } from '@/booth/looks';

describe('photo looks', () => {
  const source = new Uint8ClampedArray([80, 130, 200, 255, 20, 40, 60, 255]);

  it.each<LookId>(['mono', 'warm-film', 'flash-y2k', 'soft-pastel'])(
    'keeps dimensions and alpha for %s',
    (look) => {
      const result = applyLookToPixels(source, look);
      expect(result).toHaveLength(source.length);
      expect(result[3]).toBe(255);
      expect(result[7]).toBe(255);
    },
  );

  it.each<LookId>(['mono', 'warm-film', 'flash-y2k', 'soft-pastel'])(
    'changes RGB values for %s',
    (look) => {
      expect(
        Array.from(applyLookToPixels(source, look).slice(0, 3)),
      ).not.toEqual(Array.from(source.slice(0, 3)));
    },
  );

  it('does not mutate the source pixels', () => {
    applyLookToPixels(source, 'mono');
    expect(Array.from(source)).toEqual([80, 130, 200, 255, 20, 40, 60, 255]);
  });
});
