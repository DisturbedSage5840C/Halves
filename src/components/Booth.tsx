'use client';

import { useEffect, useRef, useState } from 'react';
import decks from '@/booth/decks.json';
import {
  countdownSchedule,
  loopBpms,
  silentCountdownSchedule,
  type LoopBpm,
} from '@/booth/beat';
import {
  startCamera,
  stopCamera,
  isMirroredByDefault,
  oppositeFacing,
  type CameraFacing,
  type CameraFailure,
  cameraFailure,
} from '@/booth/camera';
import { captureFrame } from '@/booth/capture';
import { hapticTick } from '@/booth/haptics';
import { useInAppBrowser } from '@/booth/use-in-app-browser';
import type { LookId } from '@/booth/looks';
import { runCountdown } from '@/booth/shoot';
import { playBeatLoop, playShutter, unlockAudio } from '@/booth/sound';
import { POSE_COUNT, useBoothStore } from '@/booth/store';
import { submitSeat, type SeatRef } from '@/booth/submit-seat';
import { NEW_DRAFT_KEY, useDraft } from '@/booth/use-draft';
import { Countdown } from './Countdown';
import { Curtain } from './Curtain';
import { DetailsForm } from './DetailsForm';
import { InAppBlocked } from './InAppBlocked';
import { PoseCard } from './PoseCard';
import { PoseReview } from './PoseReview';
import { SendingScreen } from './SendingScreen';
import { HostShare } from './HostShare';
import { StripResult } from './StripResult';

type Stage = 'shoot' | 'details' | 'sending' | 'share';
type DeckId = keyof typeof decks;

const DECK_IDS = Object.keys(decks) as DeckId[];
const FLASH_MS = 120;
const SILENT = 'silent';

/** The host's choices, fixed for a guest so both halves match. */
export interface GuestConfig {
  code: string;
  deck: string;
  look: string;
  audio: string | null;
  hostName: string | null;
  /** The seat claimed on the Start tap; uploads resume from it. */
  seat?: SeatRef;
}

interface BoothProps {
  guest?: GuestConfig;
}

function asDeckId(value: string): DeckId {
  return (DECK_IDS as string[]).includes(value) ? (value as DeckId) : 'besties';
}

const LOOK_IDS: readonly LookId[] = [
  'mono',
  'warm-film',
  'flash-y2k',
  'soft-pastel',
];

function asLook(value: string): LookId {
  return LOOK_IDS.find((candidate) => candidate === value) ?? 'mono';
}

function asBpm(value: string | null): LoopBpm | null {
  const parsed = Number(value);
  return loopBpms.find((candidate) => candidate === parsed) ?? null;
}

export function Booth({ guest }: BoothProps = {}) {
  const video = useRef<HTMLVideoElement>(null);
  const stream = useRef<MediaStream | null>(null);
  const countdown = useRef<AbortController | null>(null);
  const [cameraError, setCameraError] = useState<CameraFailure | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [facing, setFacing] = useState<CameraFacing>('user');
  const [pose, setPose] = useState(0);
  const [count, setCount] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [stage, setStage] = useState<Stage>('shoot');
  const [bpm, setBpm] = useState<LoopBpm | null>(
    guest ? asBpm(guest.audio) : null,
  );
  const [deck, setDeck] = useState<DeckId>(
    guest ? asDeckId(guest.deck) : 'besties',
  );
  const [stored, setStored] = useState(0);
  const [sendFailure, setSendFailure] = useState<unknown>(null);
  const [seat, setSeat] = useState<SeatRef | null>(guest?.seat ?? null);
  const store = useBoothStore();
  const { discard: discardDraft } = useDraft({
    draftKey: guest ? guest.code : NEW_DRAFT_KEY,
    onRestored: (draft) => {
      const next = draft.frames.findIndex((frame) => frame === null);
      if (next === -1) setStage('details');
      else setPose(next);
    },
  });
  const prompts = decks[deck];
  const blocked = useInAppBrowser();
  const isLastPose = pose === POSE_COUNT - 1;
  const currentFrame = store.frames[pose];

  useEffect(() => {
    if (guest) useBoothStore.getState().setLook(asLook(guest.look));
  }, [guest]);

  useEffect(
    () => () => {
      countdown.current?.abort();
      stopCamera(stream.current);
    },
    [],
  );

  useEffect(() => {
    if (cameraOn && video.current && stream.current)
      video.current.srcObject = stream.current;
  }, [cameraOn]);

  async function enableCamera(nextFacing: CameraFacing = facing) {
    // The first tap is the only moment iOS lets audio start.
    unlockAudio();
    try {
      setCameraError(null);
      const next = await startCamera(nextFacing);
      stopCamera(stream.current);
      stream.current = next;
      if (video.current) video.current.srcObject = next;
      setFacing(nextFacing);
      if (store.mirrored !== isMirroredByDefault(nextFacing)) {
        store.toggleMirror();
      }
      setCameraOn(true);
    } catch (error) {
      setCameraError(cameraFailure(error));
    }
  }

  async function takePose() {
    const element = video.current;
    if (!element || count !== null) return;
    unlockAudio();
    const controller = new AbortController();
    countdown.current = controller;
    const stopBeat = bpm === null ? null : playBeatLoop(bpm);
    const schedule =
      bpm === null ? silentCountdownSchedule() : countdownSchedule(bpm);

    const reachedShutter = await runCountdown(
      schedule,
      (next) => {
        setCount(next);
        if (next !== null) hapticTick();
      },
      controller.signal,
    );
    stopBeat?.();
    if (!reachedShutter) return;

    setFlash(true);
    playShutter();
    window.setTimeout(() => setFlash(false), FLASH_MS);
    const frame = await captureFrame(element, store.look, store.mirrored);
    if (currentFrame) store.retakeFrame(pose, frame.blob);
    else store.setFrame(pose, frame.blob);
    setReviewing(true);
  }

  /** Photos live only on this device until sent; this wipes them and starts over. */
  function deleteLocalCopy() {
    setReviewing(false);
    setPose(0);
    store.reset();
  }

  function keepPose() {
    setReviewing(false);
    if (!isLastPose) {
      setPose((current) => current + 1);
      return;
    }
    stopCamera(stream.current);
    stream.current = null;
    setStage('details');
  }

  async function send() {
    setStage('sending');
    setSendFailure(null);
    try {
      const sent = await submitSeat({
        role: guest ? 'guest' : 'host',
        code: guest?.code,
        resume: seat ?? undefined,
        details: store.details,
        deck,
        look: store.look,
        audio: bpm === null ? null : String(bpm),
        frames: store.frames,
        onProgress: setStored,
      });
      setSeat(sent);
      await discardDraft();
      setStage('share');
    } catch (error) {
      setSendFailure(error);
    }
  }

  if (blocked) return <InAppBlocked />;

  if (stage === 'details') return <DetailsForm onSubmit={send} />;
  if (stage === 'sending') {
    return (
      <SendingScreen stored={stored} failure={sendFailure} onRetry={send} />
    );
  }
  if (stage === 'share' && seat && guest) {
    return <StripResult code={seat.code} seatToken={seat.seatToken} />;
  }
  if (stage === 'share' && seat) {
    return <HostShare seat={seat} hostName={store.details.name} />;
  }

  return (
    <main className="min-h-screen bg-[var(--ink)] px-4 py-5 text-[var(--paper)]">
      <header className="mx-auto flex max-w-md justify-between font-mono text-xs tracking-[0.12em]">
        <span>HALVES</span>
        <span>
          {pose + 1} / {POSE_COUNT}
        </span>
      </header>
      <section className="mx-auto mt-8 max-w-md">
        <PoseCard pose={prompts[pose]} position={pose} />
        <div className={reviewing ? 'hidden' : undefined}>
          <div className="relative mt-7 aspect-square overflow-hidden rounded-sm bg-[#2d2924]">
            {cameraOn ? (
              <video
                ref={video}
                className={`h-full w-full object-cover ${store.mirrored ? '-scale-x-100' : ''}`}
                playsInline
                muted
                autoPlay
              />
            ) : (
              <div className="relative z-20 grid h-full place-items-center p-8 text-center text-sm font-bold text-[var(--paper)]">
                Your camera stays on this device until you choose to send your
                half.
              </div>
            )}
            <Curtain open={cameraOn} />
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
              onClick={store.toggleMirror}
            >
              Mirror: {store.mirrored ? 'on' : 'off'}
            </button>
            <select
              aria-label="Photo look"
              value={store.look}
              disabled={guest !== undefined}
              onChange={(event) =>
                store.setLook(event.target.value as typeof store.look)
              }
              className="rounded-full bg-[var(--paper)] px-4 py-3 text-sm text-[var(--ink)]"
            >
              <option value="mono">Mono</option>
              <option value="warm-film">Warm Film</option>
              <option value="flash-y2k">Flash Y2K</option>
              <option value="soft-pastel">Soft Pastel</option>
            </select>
            <select
              aria-label="Pose deck"
              value={deck}
              disabled={guest !== undefined || pose > 0}
              onChange={(event) => setDeck(event.target.value as DeckId)}
              className="col-span-2 rounded-full bg-[var(--paper)] px-4 py-3 text-sm text-[var(--ink)]"
            >
              {DECK_IDS.map((id) => (
                <option key={id} value={id}>
                  Deck: {id}
                </option>
              ))}
            </select>
            <select
              aria-label="Countdown beat"
              value={bpm ?? SILENT}
              disabled={guest !== undefined}
              onChange={(event) =>
                setBpm(
                  event.target.value === SILENT
                    ? null
                    : (Number(event.target.value) as LoopBpm),
                )
              }
              className="col-span-2 rounded-full bg-[var(--paper)] px-4 py-3 text-sm text-[var(--ink)]"
            >
              <option value={SILENT}>Beat: silent countdown</option>
              {loopBpms.map((value) => (
                <option key={value} value={value}>
                  Beat: {value} BPM
                </option>
              ))}
            </select>
          </div>
          <button
            className="mt-4 w-full rounded-full bg-[var(--curtain)] px-5 py-4 text-sm font-bold"
            onClick={cameraOn ? takePose : () => enableCamera()}
          >
            {cameraOn ? `Take pose ${pose + 1}` : 'Turn on camera'}
          </button>
          {store.frames.some((frame) => frame !== null) && (
            <button
              className="mt-3 w-full px-4 py-2 text-xs text-[var(--muted)] underline"
              disabled={count !== null}
              onClick={deleteLocalCopy}
            >
              Delete my photos from this device
            </button>
          )}
          {cameraOn && (
            <button
              className="mt-3 w-full rounded-full border border-[var(--paper)] px-4 py-3 text-sm"
              disabled={count !== null}
              onClick={() => enableCamera(oppositeFacing(facing))}
            >
              {facing === 'user' ? 'Use back camera' : 'Use front camera'}
            </button>
          )}
        </div>
        {reviewing && currentFrame && (
          <div className="mt-7">
            <PoseReview
              frame={currentFrame}
              canRetake={store.canRetake(pose)}
              isLastPose={isLastPose}
              onKeep={keepPose}
              onRetake={() => setReviewing(false)}
            />
          </div>
        )}
      </section>
    </main>
  );
}
