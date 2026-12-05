import type { StripLayout } from './layout';
import { paintStrip, type StripFonts } from './render';

const PNG_TYPE = 'image/png';
const SERIF_STACK = 'Georgia, "Times New Roman", serif';
const MONO_FALLBACK = 'ui-monospace, Menlo, monospace';
const MONO_VARIABLE = '--font-geist-mono';

/** Resolves canvas-safe font families; canvas cannot read CSS variables itself. */
export function resolveStripFonts(root: HTMLElement): StripFonts {
  const mono = getComputedStyle(root).getPropertyValue(MONO_VARIABLE).trim();
  return {
    serif: SERIF_STACK,
    mono: mono === '' ? MONO_FALLBACK : `${mono}, ${MONO_FALLBACK}`,
  };
}

export function stripFilename(slug: string): string {
  const cleaned = slug
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `halves-${cleaned === '' ? 'strip' : cleaned}.png`;
}

function canvasToBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob === null) reject(new Error('Could not encode the strip as PNG'));
      else resolve(blob);
    }, PNG_TYPE);
  });
}

function decodeFrames(
  frames: readonly (readonly Blob[])[],
): Promise<ImageBitmap[][]> {
  return Promise.all(
    frames.map((seat) =>
      Promise.all(seat.map((blob) => createImageBitmap(blob))),
    ),
  );
}

/** Renders the strip to a PNG blob. Frames are indexed by seat, then pose. */
export async function renderStripBlob(
  layout: StripLayout,
  frames: readonly (readonly Blob[])[],
  fonts: StripFonts,
): Promise<Blob> {
  await document.fonts.ready;
  const bitmaps = await decodeFrames(frames);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = layout.canvasSize.width;
    canvas.height = layout.canvasSize.height;
    const ctx = canvas.getContext('2d');
    if (ctx === null) {
      throw new Error('Canvas is not available in this browser');
    }
    paintStrip(ctx, layout, bitmaps, fonts);
    return await canvasToBlob(canvas);
  } finally {
    bitmaps.flat().forEach((bitmap) => bitmap.close());
  }
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}
