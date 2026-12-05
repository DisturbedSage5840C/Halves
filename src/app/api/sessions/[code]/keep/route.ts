import { guarded, jsonError, type CodeRouteContext } from '@/server/http';
import { authenticateBearer } from '@/server/seat-auth';
import { getSupabaseAdmin } from '@/server/supabase';

const HOST_SEAT_INDEX = 0;

/** Host-only: exempts the session from the 14-day auto-delete. */
export async function POST(
  request: Request,
  ctx: CodeRouteContext,
): Promise<Response> {
  return guarded('POST /api/sessions/[code]/keep', async () => {
    const { code } = await ctx.params;
    const auth = await authenticateBearer(request, code);
    if (!auth.ok) return auth.response;
    const { session, caller } = auth.context;
    if (caller.seat_index !== HOST_SEAT_INDEX) {
      return jsonError('Only the host can keep a session.', 403);
    }

    const { error } = await getSupabaseAdmin()
      .from('sessions')
      .update({ kept: true })
      .eq('id', session.id);
    if (error) throw error;
    return Response.json({ kept: true });
  });
}
