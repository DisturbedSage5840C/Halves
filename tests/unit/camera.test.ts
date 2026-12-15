import { describe, expect, it, vi } from 'vitest';
import {
  cameraFailure,
  isMirroredByDefault,
  oppositeFacing,
  startCamera,
  stopCamera,
} from '@/booth/camera';

describe('camera helpers', () => {
  it('requests a user-facing camera without audio', async () => {
    const stream = {} as MediaStream;
    const getUserMedia = vi.fn().mockResolvedValue(stream);
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia },
      configurable: true,
    });

    await expect(startCamera()).resolves.toBe(stream);
    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        audio: false,
        video: expect.objectContaining({ facingMode: 'user' }),
      }),
    );
  });

  it('requests the back camera when asked', async () => {
    const getUserMedia = vi.fn().mockResolvedValue({} as MediaStream);
    Object.defineProperty(navigator, 'mediaDevices', {
      value: { getUserMedia },
      configurable: true,
    });

    await startCamera('environment');

    expect(getUserMedia).toHaveBeenCalledWith(
      expect.objectContaining({
        video: expect.objectContaining({ facingMode: 'environment' }),
      }),
    );
  });

  it('flips between the front and back camera', () => {
    expect(oppositeFacing('user')).toBe('environment');
    expect(oppositeFacing('environment')).toBe('user');
  });

  it('mirrors only the front camera by default', () => {
    expect(isMirroredByDefault('user')).toBe(true);
    expect(isMirroredByDefault('environment')).toBe(false);
  });

  it('classifies permission and hardware failures', () => {
    expect(cameraFailure(new DOMException('', 'NotAllowedError'))).toBe(
      'denied',
    );
    expect(cameraFailure(new DOMException('', 'NotFoundError'))).toBe(
      'unavailable',
    );
  });

  it('stops every stream track', () => {
    const stop = vi.fn();
    stopCamera({ getTracks: () => [{ stop }] } as unknown as MediaStream);
    expect(stop).toHaveBeenCalledOnce();
  });
});
