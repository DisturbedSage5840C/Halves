import { applyLook, type LookId } from './looks';

export type CapturedFrame = { blob: Blob; width: number; height: number };

function canvasBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error('Could not encode photo')),
      'image/jpeg',
      0.85,
    );
  });
}

export async function captureFrame(
  video: HTMLVideoElement,
  look: LookId,
  mirrored: boolean,
): Promise<CapturedFrame> {
  const side = Math.min(video.videoWidth, video.videoHeight);
  const sourceX = Math.max(0, (video.videoWidth - side) / 2);
  const sourceY = Math.max(0, (video.videoHeight - side) / 2);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas is unavailable');

  if (mirrored) {
    context.translate(canvas.width, 0);
    context.scale(-1, 1);
  }
  context.drawImage(
    video,
    sourceX,
    sourceY,
    side,
    side,
    0,
    0,
    canvas.width,
    canvas.height,
  );
  const image = context.getImageData(0, 0, canvas.width, canvas.height);
  context.putImageData(applyLook(image, look), 0, 0);
  return {
    blob: await canvasBlob(canvas),
    width: canvas.width,
    height: canvas.height,
  };
}
