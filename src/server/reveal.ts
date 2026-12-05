export interface SeatProgress {
  seatIndex: number;
  completed: boolean;
}

export type RevealDecision =
  | { allowed: false; reason: 'unknown-seat' | 'caller-incomplete' }
  | { allowed: true; seatIndexes: number[] };

/**
 * The reveal gate. A caller may only see frames once their own seat is
 * complete, and only completed seats are ever listed as revealable.
 * Pure on purpose: the route fetches progress, this decides.
 */
export function decideReveal(
  seats: readonly SeatProgress[],
  callerSeatIndex: number,
): RevealDecision {
  const caller = seats.find((seat) => seat.seatIndex === callerSeatIndex);
  if (caller === undefined) return { allowed: false, reason: 'unknown-seat' };
  if (!caller.completed) {
    return { allowed: false, reason: 'caller-incomplete' };
  }

  const seatIndexes = seats
    .filter((seat) => seat.completed)
    .map((seat) => seat.seatIndex)
    .sort((a, b) => a - b);
  return { allowed: true, seatIndexes };
}
