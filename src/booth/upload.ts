import { RequestError } from './request-error';
import { withRetry, type RetryOptions } from './retry';
import { completeSeat, signFrame, type JoinRequest } from './session-client';

const CACHE_CONTROL_SECONDS = '3600';

export interface UploadSeatFramesInput extends RetryOptions {
  code: string;
  seatToken: string;
  frames: readonly (Blob | null)[];
  /** Name and city, sent with completion so a pre-claimed seat gets them. */
  details?: JoinRequest;
  /** Called with the number of poses stored so far (0 through frames.length). */
  onProgress?: (stored: number) => void;
}

/** Storage expects the same multipart shape the Supabase SDK sends. */
async function putFrame(uploadUrl: string, frame: Blob): Promise<void> {
  const body = new FormData();
  body.append('cacheControl', CACHE_CONTROL_SECONDS);
  body.append('', frame);
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'x-upsert': 'true' },
    body,
  });
  if (!response.ok) {
    throw new RequestError('Photo upload failed.', response.status);
  }
}

/** Uploads every pose, then marks the seat complete. Safe to call again. */
export async function uploadSeatFrames(
  input: UploadSeatFramesInput,
): Promise<void> {
  const { code, seatToken, frames, details, onProgress, ...retry } = input;
  const ready = frames.filter((frame): frame is Blob => frame !== null);
  if (ready.length !== frames.length || ready.length === 0) {
    throw new RequestError('Every pose needs a photo first.', 400);
  }

  onProgress?.(0);
  for (const [poseIndex, frame] of ready.entries()) {
    await withRetry(async () => {
      const uploadUrl = await signFrame(code, seatToken, poseIndex);
      await putFrame(uploadUrl, frame);
    }, retry);
    onProgress?.(poseIndex + 1);
  }
  await withRetry(() => completeSeat(code, seatToken, details), retry);
}
