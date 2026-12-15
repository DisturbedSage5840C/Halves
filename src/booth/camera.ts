export const cameraConstraints = {
  video: {
    facingMode: 'user',
    width: { ideal: 1280 },
    height: { ideal: 960 },
  },
  audio: false,
} satisfies MediaStreamConstraints;

export type CameraFacing = 'user' | 'environment';

export function oppositeFacing(facing: CameraFacing): CameraFacing {
  return facing === 'user' ? 'environment' : 'user';
}

/** A selfie preview reads as a mirror; the back camera shows the world as it is. */
export function isMirroredByDefault(facing: CameraFacing): boolean {
  return facing === 'user';
}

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
  facingMode: CameraFacing = 'user',
): Promise<MediaStream> {
  return navigator.mediaDevices.getUserMedia({
    ...cameraConstraints,
    video: { ...cameraConstraints.video, facingMode },
  });
}

export function stopCamera(stream: MediaStream | null): void {
  stream?.getTracks().forEach((track) => track.stop());
}
