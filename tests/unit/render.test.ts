import { describe, expect, test } from 'vitest';
import { layoutStrip } from '@/strip/layout';
import {
  CURTAIN,
  INK,
  MUTED,
  PAPER,
  fontSpec,
  paintStrip,
  toneColor,
  type StripFonts,
} from '@/strip/render';

const fonts: StripFonts = { serif: 'Georgia, serif', mono: 'Menlo, monospace' };

interface Call {
  name: string;
  args: unknown[];
}

function recordingContext() {
  const calls: Call[] = [];
  const state: Record<string, unknown> = {};
  const ctx = new Proxy(state, {
    get(target, prop: string) {
      if (prop in target) return target[prop];
      return (...args: unknown[]) => {
        calls.push({ name: prop, args });
      };
    },
    set(target, prop: string, value) {
      target[prop] = value;
      calls.push({ name: `set:${prop}`, args: [value] });
      return true;
    },
  }) as unknown as CanvasRenderingContext2D;
  return { ctx, calls };
}

const duo = () =>
  layoutStrip({
    seats: 2,
    names: ['Asha', 'Ben'],
    cities: ['Pune', 'Berlin'],
    songTitle: 'Blue Hour',
    dateLabel: '06 DEC 2026',
  });

const fakeImage = (label: string) =>
  ({ label }) as unknown as CanvasImageSource;

describe('toneColor', () => {
  test('maps each tone to its palette color', () => {
    expect(toneColor('ink')).toBe(INK);
    expect(toneColor('muted')).toBe(MUTED);
    expect(toneColor('curtain')).toBe(CURTAIN);
  });
});

describe('fontSpec', () => {
  test('uses the serif family for serif blocks', () => {
    const layout = duo();
    const header = layout.textBlocks.find((block) => block.id === 'header')!;
    expect(fontSpec(header, fonts)).toBe(`${header.size}px ${fonts.serif}`);
  });

  test('uses the mono family for mono blocks', () => {
    const layout = duo();
    const counts = layout.textBlocks.find((b) => b.id === 'footer-counts')!;
    expect(fontSpec(counts, fonts)).toBe(`${counts.size}px ${fonts.mono}`);
  });
});

describe('paintStrip', () => {
  test('fills the whole canvas with paper first', () => {
    const { ctx, calls } = recordingContext();
    const layout = duo();

    paintStrip(ctx, layout, [[], []], fonts);

    const fill = calls.find((call) => call.name === 'fillRect')!;
    expect(fill.args).toEqual([
      0,
      0,
      layout.canvasSize.width,
      layout.canvasSize.height,
    ]);
    expect(calls.find((call) => call.name === 'set:fillStyle')!.args[0]).toBe(
      PAPER,
    );
  });

  test('draws each frame into its seat and pose cell', () => {
    const { ctx, calls } = recordingContext();
    const layout = duo();
    const frames = [0, 1].map((seat) =>
      [0, 1, 2, 3].map((pose) => fakeImage(`${seat}-${pose}`)),
    );

    paintStrip(ctx, layout, frames, fonts);

    const draws = calls.filter((call) => call.name === 'drawImage');
    expect(draws).toHaveLength(8);
    layout.cells.forEach((cell) => {
      const match = draws.find(
        (draw) =>
          (draw.args[0] as { label: string }).label ===
          `${cell.seat}-${cell.pose}`,
      )!;
      expect(match.args.slice(1)).toEqual([
        cell.x,
        cell.y,
        cell.width,
        cell.height,
      ]);
    });
  });

  test('leaves a dark placeholder when a frame is missing', () => {
    const { ctx, calls } = recordingContext();

    paintStrip(ctx, duo(), [[], []], fonts);

    expect(calls.filter((call) => call.name === 'drawImage')).toHaveLength(0);
    const placeholders = calls.filter(
      (call) => call.name === 'fillRect' && call.args[2] !== 1200,
    );
    expect(placeholders).toHaveLength(8);
  });

  test('draws every text block with its text', () => {
    const { ctx, calls } = recordingContext();
    const layout = duo();

    paintStrip(ctx, layout, [[], []], fonts);

    const drawn = calls
      .filter((call) => call.name === 'fillText')
      .map((call) => call.args[0]);
    expect(drawn).toEqual(layout.textBlocks.map((block) => block.text));
  });

  test('anchors right-aligned text at the right edge of its box', () => {
    const { ctx, calls } = recordingContext();
    const layout = duo();
    const mark = layout.textBlocks.find((b) => b.id === 'footer-mark')!;

    paintStrip(ctx, layout, [[], []], fonts);

    const call = calls.find(
      (entry) => entry.name === 'fillText' && entry.args[0] === mark.text,
    )!;
    expect(call.args[1]).toBe(mark.x + mark.width);
  });
});
