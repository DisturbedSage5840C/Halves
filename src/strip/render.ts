import type { Cell, StripLayout, TextBlock } from './layout';

export const PAPER = '#F2ECE2';
export const INK = '#15120F';
export const CURTAIN = '#C8312B';
export const MUTED = '#7A7167';
const PLACEHOLDER = '#2D2924';

export interface StripFonts {
  serif: string;
  mono: string;
}

/** Frames indexed by seat, then pose. A missing frame paints a placeholder. */
export type StripFrames = readonly (readonly (
  | CanvasImageSource
  | undefined
)[])[];

const TONE_COLORS: Record<TextBlock['tone'], string> = {
  ink: INK,
  muted: MUTED,
  curtain: CURTAIN,
};

export function toneColor(tone: TextBlock['tone']): string {
  return TONE_COLORS[tone];
}

export function fontSpec(block: TextBlock, fonts: StripFonts): string {
  return `${block.size}px ${fonts[block.font]}`;
}

function paintCell(
  ctx: CanvasRenderingContext2D,
  cell: Cell,
  image: CanvasImageSource | undefined,
): void {
  if (image === undefined) {
    ctx.fillStyle = PLACEHOLDER;
    ctx.fillRect(cell.x, cell.y, cell.width, cell.height);
    return;
  }
  ctx.drawImage(image, cell.x, cell.y, cell.width, cell.height);
}

function anchorX(block: TextBlock): number {
  if (block.align === 'center') return block.x + block.width / 2;
  if (block.align === 'right') return block.x + block.width;
  return block.x;
}

function paintText(
  ctx: CanvasRenderingContext2D,
  block: TextBlock,
  fonts: StripFonts,
): void {
  ctx.font = fontSpec(block, fonts);
  ctx.fillStyle = toneColor(block.tone);
  ctx.textAlign = block.align;
  ctx.textBaseline = 'top';
  ctx.fillText(block.text, anchorX(block), block.y, block.width);
}

/** Paints a computed layout. All geometry comes from layoutStrip; nothing is decided here. */
export function paintStrip(
  ctx: CanvasRenderingContext2D,
  layout: StripLayout,
  frames: StripFrames,
  fonts: StripFonts,
): void {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, layout.canvasSize.width, layout.canvasSize.height);
  layout.cells.forEach((cell) =>
    paintCell(ctx, cell, frames[cell.seat]?.[cell.pose]),
  );
  layout.textBlocks.forEach((block) => paintText(ctx, block, fonts));
}
