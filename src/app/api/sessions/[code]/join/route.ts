import {
  clientKey,
  guarded,
  jsonError,
  parseJson,
  rateLimited,
  type CodeRouteContext,
} from '@/server/http';
import { joinLimiter } from '@/server/limits';
import { joinSchema } from '@/server/schemas';
import { loadSession } from '@/server/seat-auth';
import { claimSeat } from '@/server/sessions';

export async function POST(
  request: Request,
  ctx: CodeRouteContext,
): Promise<Response> {
  return guarded('POST /api/sessions/[code]/join', async () => {
    const limit = joinLimiter.check(clientKey(request));
    if (!limit.allowed) return rateLimited(limit.retryAfterMs);

    const { code } = await ctx.params;
    const body = await parseJson(request, joinSchema);
    if (!body.ok) return body.response;

    const session = await loadSession(code);
    if (session === null) return jsonError('Session not found.', 404);

    const claim = await claimSeat(session, body.data);
    if (claim === null) return jsonError('This session is full.', 409);
    return Response.json(claim, { status: 201 });
  });
}
