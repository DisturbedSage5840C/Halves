'use client';

import { useEffect, useRef, useState } from 'react';
import decks from '@/booth/decks.json';
import {
  startCamera,
  stopCamera,
  type CameraFailure,
  cameraFailure,
} from '@/booth/camera';
import { captureFrame } from '@/booth/capture';
import { hapticTick } from '@/booth/haptics';
import { isInAppBrowser, browserEscapeLabel } from '@/booth/inapp-browser';
import { playShutter } from '@/booth/sound';
import { useBoothStore } from '@/booth/store';
import { Countdown } from './Countdown';
import { PoseCard } from './PoseCard';

const prompts = decks.besties;

export function Booth() {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const [cameraError, setCameraError] = useState<CameraFailure | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [pose, setPose] = useState(0);
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [done, setDone] = useState(false);
  const { frames, look, mirrored, setFrame, setLook, toggleMirror } =
    useBoothStore();
  const blocked =
    typeof navigator !== 'undefined' && isInAppBrowser(navigator.userAgent);

  useEffect(() => () => stopCamera(stream.current), []);

  useEffect(() => {
    if (cameraOn && video.current && stream.current)
      video.current.srcObject = stream.current;
  }, [cameraOn]);

  async function enableCamera() {
    try {
      setCameraError(null);
      stream.current = await startCamera();
      setCameraOn(true);
    } catch (error) {
      setCameraError(cameraFailure(error));
    }
  }

  async function takePose() {
    if (!video.current || count !== null) return;
    for (const next of [3, 2, 1]) {
      setCount(next);
      hapticTick();
      await new Promise((resolve) => window.setTimeout(resolve, 1000));
    }
    setCount(null);
    setFlash(true);
    playShutter();
    window.setTimeout(() => setFlash(false), 120);
    const frame = await captureFrame(video.current, look, mirrored);
    setFrame(pose, frame.blob);
    if (pose === 3) setDone(true);
    else setPose((current) => current + 1);
  }

  if (blocked) {
    return (
      <main className="grid min-h-screen place-items-center bg-[var(--paper)] p-6 text-center">
        <div>
          <p className="font-mono text-xs tracking-[0.2em] text-[var(--curtain)]">
            CAMERA CHECK
          </p>
          <h1 className="mt-4 font-serif text-4xl">
            This little browser gets camera-shy.
          </h1>
          <p className="mt-4 text-[var(--muted)]">
            {browserEscapeLabel(navigator.userAgent)} using the menu, then come
            back here.
          </p>
          <button
            className="mt-8 rounded-full bg-[var(--ink)] px-5 py-3 text-sm text-[var(--paper)]"
            onClick={() => navigator.clipboard.writeText(window.location.href)}
          >
            Copy link
          </button>
        </div>
      </main>
    );
  }

  if (done) {
    return (
      <main className="grid min-h-screen place-items-center bg-[var(--paper)] p-6 text-center">
        <div>
          <p className="font-mono text-xs tracking-[0.2em] text-[var(--curtain)]">
            FOUR OF FOUR
          </p>
          <h1 className="mt-4 font-serif text-5xl">That&apos;s your half.</h1>
          <p className="mt-4 text-[var(--muted)]">
            Your strip is ready to develop.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--ink)] px-4 py-5 text-[var(--paper)]">
      <header className="mx-auto flex max-w-md justify-between font-mono text-xs tracking-[0.12em]">
        <span>HALVES</span>
        <span>{pose + 1} / 4</span>
      </header>
      <section className="mx-auto mt-8 max-w-md">
        <PoseCard pose={prompts[pose]} position={pose} />
        <div className="relative mt-7 aspect-square overflow-hidden rounded-sm bg-[#2d2924]">
          {cameraOn ? (
            <video
              ref={video}
              className={`h-full w-full object-cover ${mirrored ? '-scale-x-100' : ''}`}
              playsInline
              muted
              autoPlay
            />
          ) : (
            <div className="grid h-full place-items-center p-8 text-center text-sm text-[var(--muted)]">
              Your camera stays on this device until you choose to send your
              half.
            </div>
          )}
          <Countdown count={count} />
          {flash && <div className="absolute inset-0 bg-white" />}
        </div>
        {cameraError && (
          <p className="mt-4 rounded bg-[var(--curtain)]/20 p-3 text-sm">
            {cameraError === 'denied'
              ? 'Camera access is off. In your browser settings, allow Camera, then try again.'
              : 'We could not find a working camera. Try another browser or camera.'}
          </p>
        )}
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            className="rounded-full border border-[var(--paper)] px-4 py-3 text-sm"
            onClick={toggleMirror}
          >
            Mirror: {mirrored ? 'on' : 'off'}
          </button>
          <select
            aria-label="Photo look"
            value={look}
            onChange={(event) => setLook(event.target.value as typeof look)}
            className="rounded-full bg-[var(--paper)] px-4 py-3 text-sm text-[var(--ink)]"
          >
            <option value="mono">Mono</option>
            <option value="warm-film">Warm Film</option>
            <option value="flash-y2k">Flash Y2K</option>
            <option value="soft-pastel">Soft Pastel</option>
          </select>
        </div>
        <button
          className="mt-4 w-full rounded-full bg-[var(--curtain)] px-5 py-4 text-sm font-bold"
          onClick={cameraOn ? takePose : enableCamera}
        >
          {cameraOn ? `Take pose ${pose + 1}` : 'Turn on camera'}
        </button>
        {frames[pose] && (
          <button
            className="mt-3 w-full text-sm underline"
            onClick={() => setFrame(pose, new Blob())}
          >
            Retake this pose (once)
          </button>
        )}
      </section>
    </main>
  );
}
