import { signSeatFrames } from '@/server/frames';
import { guarded, jsonError, type CodeRouteContext } from '@/server/http';
import { decideReveal } from '@/server/reveal';
import { authenticateBearer } from '@/server/seat-auth';

/**
 * The reveal gate. Frames of any seat are only signed once the caller's own
 * seat is complete; until then this returns 403 and no URLs at all.
 */
export async function GET(
  request: Request,
  ctx: CodeRouteContext,
): Promise<Response> {
  return guarded('GET /api/sessions/[code]/reveal', async () => {
    const { code } = await ctx.params;
    const auth = await authenticateBearer(request, code);
    if (!auth.ok) return auth.response;
    const { seats, caller } = auth.context;

    const decision = decideReveal(
      seats.map((seat) => ({
        seatIndex: seat.seat_index,
        completed: seat.completed_at !== null,
      })),
      caller.seat_index,
    );
    if (!decision.allowed) {
      return jsonError('Finish your own strip first.', 403);
    }

    const revealed = await Promise.all(
      decision.seatIndexes.map(async (seatIndex) => {
        const seat = seats.find((row) => row.seat_index === seatIndex);
        return {
          seatIndex,
          displayName: seat?.display_name ?? null,
          city: seat?.city ?? null,
          frames: await signSeatFrames(code, seatIndex),
        };
      }),
    );
    return Response.json(
      { seats: revealed, you: caller.seat_index },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  });
}
