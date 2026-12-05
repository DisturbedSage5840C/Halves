export const cameraConstraints = {
  video: {
    facingMode: 'user',
    width: { ideal: 1280 },
    height: { ideal: 960 },
  },
  audio: false,
} satisfies MediaStreamConstraints;

export type CameraFailure = 'denied' | 'unavailable' | 'unknown';

export function cameraFailure(error: unknown): CameraFailure {
  if (error instanceof DOMException) {
    if (error.name === 'NotAllowedError' || error.name === 'SecurityError')
      return 'denied';
    if (error.name === 'NotFoundError' || error.name === 'NotReadableError')
      return 'unavailable';
  }
  return 'unknown';
}

export async function startCamera(
  facingMode: 'user' | 'environment' = 'user',
): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    ...cameraConstraints,
    video: { ...cameraConstraints.video, facingMode },
  });
}

export function stopCamera(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}
