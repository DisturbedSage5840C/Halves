import { recordSeatFrames, seatHasAllFrames } from '@/server/frames';
import {
  guarded,
  jsonError,
  parseJson,
  type CodeRouteContext,
} from '@/server/http';
import { completeSchema } from '@/server/schemas';
import { authenticateSeat, loadSeats } from '@/server/seat-auth';
import { getSupabaseAdmin } from '@/server/supabase';

export async function POST(
  request: Request,
  ctx: CodeRouteContext,
): Promise<Response> {
  return guarded('POST /api/sessions/[code]/complete', async () => {
    const { code } = await ctx.params;
    const body = await parseJson(request, completeSchema);
    if (!body.ok) return body.response;

    const auth = await authenticateSeat(code, body.data.seatToken);
    if (!auth.ok) return auth.response;
    const { session, caller } = auth.context;

    if (caller.completed_at === null) {
      if (!(await seatHasAllFrames(code, caller.seat_index))) {
        return jsonError('All four frames must be uploaded first.', 409);
      }
      await recordSeatFrames(session.id, code, caller.seat_index);
      const { error } = await getSupabaseAdmin()
        .from('seats')
        .update({
          completed_at: new Date().toISOString(),
          ...(body.data.displayName !== undefined && {
            display_name: body.data.displayName,
          }),
          ...(body.data.city !== undefined && { city: body.data.city }),
        })
        .eq('session_id', session.id)
        .eq('seat_index', caller.seat_index)
        .is('completed_at', null);
      if (error) throw error;
    }

    const seats = await loadSeats(session.id);
    const everyoneDone =
      seats.length === session.seats &&
      seats.every((seat) => seat.completed_at !== null);
    if (everyoneDone && session.status === 'open') {
      const { error } = await getSupabaseAdmin()
        .from('sessions')
        .update({ status: 'complete' })
        .eq('id', session.id);
      if (error) throw error;
    }
    return Response.json({ complete: true, sessionComplete: everyoneDone });
  });
}
