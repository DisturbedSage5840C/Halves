import { clientKey, guarded, parseJson, rateLimited } from '@/server/http';
import { reportLimiter } from '@/server/limits';
import { reportSchema } from '@/server/schemas';
import { getSupabaseAdmin } from '@/server/supabase';

export async function POST(request: Request): Promise<Response> {
  return guarded('POST /api/report', async () => {
    const limit = reportLimiter.check(clientKey(request));
    if (!limit.allowed) return rateLimited(limit.retryAfterMs);

    const body = await parseJson(request, reportSchema);
    if (!body.ok) return body.response;

    const db = getSupabaseAdmin();
    let sessionId: string | null = null;
    if (body.data.code !== undefined) {
      const { data, error } = await db
        .from('sessions')
        .select('id')
        .eq('code', body.data.code)
        .maybeSingle<{ id: string }>();
      if (error) throw error;
      sessionId = data?.id ?? null;
    }

    const { error } = await db
      .from('reports')
      .insert({ session_id: sessionId, reason: body.data.reason });
    if (error) throw error;
    return Response.json({ received: true }, { status: 201 });
  });
}
