import type { SeatCount, StripConfig } from '@/strip/layout';
import { RequestError } from './request-error';
import { fetchReveal, fetchSessionMeta } from './reveal-client';

export interface RevealStrip {
  config: StripConfig;
  /** One list of photos per seat, in seat order; empty until that seat finishes. */
  frames: Blob[][];
  /** How many seats have not finished yet. */
  waiting: number;
}

const DATE_FORMAT: Intl.DateTimeFormatOptions = {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  // Both people must see the same date whichever timezone they are in.
  timeZone: 'UTC',
};

async function fetchFrame(url: string): Promise<Blob> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new RequestError('A photo could not be downloaded.', response.status);
  }
  return response.blob();
}

/** Loads everything the renderer needs, for the seats the server is willing to reveal. */
export async function loadRevealStrip(
  code: string,
  seatToken: string,
): Promise<RevealStrip> {
  const [meta, reveal] = await Promise.all([
    fetchSessionMeta(code),
    fetchReveal(code, seatToken),
  ]);
  const bySeat = Array.from({ length: meta.seats }, (_, index) =>
    reveal.seats.find((seat) => seat.seatIndex === index),
  );
  const frames = await Promise.all(
    bySeat.map((seat) => Promise.all((seat?.frames ?? []).map(fetchFrame))),
  );

  return {
    config: {
      seats: meta.seats as SeatCount,
      names: bySeat.map((seat) => seat?.displayName ?? ''),
      cities: bySeat.map((seat) => seat?.city ?? ''),
      songTitle: meta.songTitle ?? undefined,
      dateLabel: new Date(meta.createdAt)
        .toLocaleDateString('en-GB', DATE_FORMAT)
        .toUpperCase(),
    },
    frames,
    waiting: bySeat.filter((seat) => seat === undefined).length,
  };
}
