import {
  guarded,
  jsonError,
  parseJson,
  rateLimited,
  type CodeRouteContext,
} from '@/server/http';
import { frameSignLimiter } from '@/server/limits';
import { signFrameSchema } from '@/server/schemas';
import { authenticateSeat } from '@/server/seat-auth';
import { FRAMES_BUCKET, framePath, getSupabaseAdmin } from '@/server/supabase';

export async function POST(
  request: Request,
  ctx: CodeRouteContext,
): Promise<Response> {
  return guarded('POST /api/sessions/[code]/frames/sign', async () => {
    const { code } = await ctx.params;
    const body = await parseJson(request, signFrameSchema);
    if (!body.ok) return body.response;

    const auth = await authenticateSeat(code, body.data.seatToken);
    if (!auth.ok) return auth.response;
    const { caller } = auth.context;
    if (caller.completed_at !== null) {
      return jsonError('This seat is already complete.', 409);
    }

    const limit = frameSignLimiter.check(`${code}:${caller.seat_index}`);
    if (!limit.allowed) return rateLimited(limit.retryAfterMs);

    const path = framePath(code, caller.seat_index, body.data.poseIndex);
    const { data, error } = await getSupabaseAdmin()
      .storage.from(FRAMES_BUCKET)
      .createSignedUploadUrl(path, { upsert: true });
    if (error) throw error;
    return Response.json({ uploadUrl: data.signedUrl, path });
  });
}
