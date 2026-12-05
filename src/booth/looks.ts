export type LookId = 'mono' | 'warm-film' | 'flash-y2k' | 'soft-pastel';

type Rgb = { red: number; green: number; blue: number };

const looks: Record<LookId, (rgb: Rgb) => Rgb> = {
  mono: ({ red, green, blue }) => {
    const gray = Math.round(
      (red * 0.299 + green * 0.587 + blue * 0.114 - 128) * 1.18 + 128,
    );
    return { red: gray, green: gray, blue: gray };
  },
  'warm-film': ({ red, green, blue }) => ({
    red: Math.min(255, red * 1.06 + 8),
    green: Math.min(255, green * 1.01 + 3),
    blue: Math.max(0, blue * 0.91),
  }),
  'flash-y2k': ({ red, green, blue }) => ({
    red: Math.min(255, (red - 128) * 1.2 + 143),
    green: Math.min(255, (green - 128) * 1.16 + 138),
    blue: Math.min(255, (blue - 128) * 1.12 + 148),
  }),
  'soft-pastel': ({ red, green, blue }) => ({
    red: Math.min(255, red * 0.76 + 55),
    green: Math.min(255, green * 0.78 + 52),
    blue: Math.min(255, blue * 0.8 + 50),
  }),
};

export function applyLookToPixels(
  source: Uint8ClampedArray,
  look: LookId,
): Uint8ClampedArray {
  const pixels = new Uint8ClampedArray(source);
  for (let index = 0; index < pixels.length; index += 4) {
    const adjusted = looks[look]({
      red: pixels[index],
      green: pixels[index + 1],
      blue: pixels[index + 2],
    });
    pixels[index] = adjusted.red;
    pixels[index + 1] = adjusted.green;
    pixels[index + 2] = adjusted.blue;
  }
  return pixels;
}

export function applyLook(imageData: ImageData, look: LookId): ImageData {
  const output = new ImageData(imageData.width, imageData.height);
  output.data.set(applyLookToPixels(imageData.data, look));
  return output;
}
