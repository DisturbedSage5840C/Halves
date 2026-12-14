import { guarded, jsonError, type CodeRouteContext } from '@/server/http';
import { loadSeats, loadSession } from '@/server/seat-auth';

/** Public metadata only: never tokens, hashes or frames. */
export async function GET(
  _request: Request,
  ctx: CodeRouteContext,
): Promise<Response> {
  return guarded('GET /api/sessions/[code]', async () => {
    const { code } = await ctx.params;
    const session = await loadSession(code);
    if (session === null) return jsonError('Session not found.', 404);

    const seats = await loadSeats(session.id);
    return Response.json(
      {
        code: session.code,
        mode: session.mode,
        seats: session.seats,
        deck: session.deck,
        look: session.look,
        audio: session.audio,
        songTitle: session.song_title,
        recipientName: session.recipient_name,
        status: session.status,
        kept: session.kept,
        createdAt: session.created_at,
        expiresAt: session.expires_at,
        joined: seats.length,
        completed: seats.filter((seat) => seat.completed_at !== null).length,
        hostName:
          seats.find((seat) => seat.seat_index === 0)?.display_name ?? null,
      },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  });
}
