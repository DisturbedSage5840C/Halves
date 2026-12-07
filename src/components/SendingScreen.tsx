'use client';

import { POSE_COUNT } from '@/booth/store';
import { canRetrySend, sendingLabel } from '@/booth/send-progress';

interface SendingScreenProps {
  stored: number;
  failure: unknown;
  onRetry: () => void;
}

function failureMessage(failure: unknown): string {
  return failure instanceof Error && failure.message
    ? failure.message
    : 'Something went wrong while sending your half.';
}

export function SendingScreen({
  stored,
  failure,
  onRetry,
}: SendingScreenProps) {
  const failed = failure !== null && failure !== undefined;

  return (
    <main className="min-h-screen bg-[var(--ink)] px-5 py-10 text-[var(--paper)]">
      <section className="mx-auto max-w-md">
        <p className="font-mono text-xs tracking-[0.2em] text-[var(--curtain)]">
          SENDING YOUR HALF
        </p>
        <h1 className="mt-3 font-serif text-4xl" aria-live="polite">
          {failed
            ? 'That did not go through.'
            : sendingLabel(stored, POSE_COUNT)}
        </h1>
        <progress
          className="mt-6 h-2 w-full"
          max={POSE_COUNT}
          value={stored}
          aria-label="Upload progress"
        />
        {failed && (
          <div role="alert" className="mt-6 text-sm">
            <p>{failureMessage(failure)}</p>
            {canRetrySend(failure) ? (
              <button
                className="mt-4 min-h-11 rounded-full bg-[var(--curtain)] px-6 py-3 font-bold"
                onClick={onRetry}
              >
                Try again
              </button>
            ) : (
              <p className="mt-3 text-[var(--muted)]">
                Your photos are still on this device.
              </p>
            )}
          </div>
        )}
      </section>
    </main>
  );
}
