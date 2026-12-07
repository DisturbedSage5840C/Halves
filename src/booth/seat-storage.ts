import { z } from 'zod';

const seatSchema = z.object({
  seatToken: z.string().min(1),
  seatIndex: z.number().int().min(0),
});

export type StoredSeat = z.infer<typeof seatSchema>;

const keyFor = (code: string): string => `halves:seat:${code}`;

/** The seat token never leaves this browser except as a request credential. */
export function saveSeat(code: string, seat: StoredSeat): void {
  localStorage.setItem(keyFor(code), JSON.stringify(seat));
}

export function loadSeat(code: string): StoredSeat | null {
  const raw = localStorage.getItem(keyFor(code));
  if (raw === null) return null;
  try {
    const parsed = seatSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export function forgetSeat(code: string): void {
  localStorage.removeItem(keyFor(code));
}
