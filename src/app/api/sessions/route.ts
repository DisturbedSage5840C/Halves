import { clientKey, guarded, parseJson, rateLimited } from '@/server/http';
import { sessionCreateLimiter } from '@/server/limits';
import { createSessionSchema } from '@/server/schemas';
import { createSession } from '@/server/sessions';

export async function POST(request: Request): Promise<Response> {
  return guarded('POST /api/sessions', async () => {
    const limit = sessionCreateLimiter.check(clientKey(request));
    if (!limit.allowed) return rateLimited(limit.retryAfterMs);

    const body = await parseJson(request, createSessionSchema);
    if (!body.ok) return body.response;

    const { code, seatToken } = await createSession(body.data);
    return Response.json({ code, seatToken }, { status: 201 });
  });
}
