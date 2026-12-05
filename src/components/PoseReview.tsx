'use client';

import { useEffect, useRef } from 'react';

interface PoseReviewProps {
  frame: Blob;
  canRetake: boolean;
  isLastPose: boolean;
  onKeep: () => void;
  onRetake: () => void;
}

export function PoseReview({
  frame,
  canRetake,
  isLastPose,
  onKeep,
  onRetake,
}: PoseReviewProps) {
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const element = image.current;
    if (!element) return;
    const objectUrl = URL.createObjectURL(frame);
    element.src = objectUrl;
    return () => URL.revokeObjectURL(objectUrl);
  }, [frame]);

  return (
    <div>
      <div className="aspect-square overflow-hidden rounded-sm bg-[#2d2924]">
        {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
        <img
          ref={image}
          alt="Your captured pose"
          className="h-full w-full object-cover"
        />
      </div>
      <button
        className="mt-5 w-full rounded-full bg-[var(--curtain)] px-5 py-4 text-sm font-bold"
        onClick={onKeep}
      >
        {isLastPose ? 'Keep it, finish' : 'Keep it, next pose'}
      </button>
      {canRetake ? (
        <button className="mt-3 w-full text-sm underline" onClick={onRetake}>
          Retake this pose (once)
        </button>
      ) : (
        <p className="mt-3 text-center text-xs text-[var(--muted)]">
          Retake used. This one is a keeper.
        </p>
      )}
    </div>
  );
}
