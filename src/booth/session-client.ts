import { z } from 'zod';
import { RequestError } from './request-error';

const createdSchema = z.object({ code: z.string(), seatToken: z.string() });
const signedSchema = z.object({ uploadUrl: z.string().url() });
const joinedSchema = z.object({
  seatIndex: z.number().int(),
  seatToken: z.string(),
});

export interface CreateSessionRequest {
  mode: 'duo';
  deck: string;
  look: string;
  audio: string | null;
  songTitle?: string;
  recipientName?: string;
  displayName?: string;
  city?: string;
}

export interface JoinRequest {
  displayName?: string;
  city?: string;
}

export async function errorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: unknown };
    if (typeof body.error === 'string') return body.error;
  } catch {
    // Body was not JSON; fall through to the generic message.
  }
  return `Request failed (${response.status}).`;
}

async function postJson<T>(
  url: string,
  body: unknown,
  schema: z.ZodType<T>,
): Promise<T> {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    throw new RequestError(await errorMessage(response), response.status);
  }
  return schema.parse(await response.json());
}

export function createSession(
  input: CreateSessionRequest,
): Promise<z.infer<typeof createdSchema>> {
  return postJson('/api/sessions', input, createdSchema);
}

export function joinSession(
  code: string,
  input: JoinRequest,
): Promise<z.infer<typeof joinedSchema>> {
  return postJson(`/api/sessions/${code}/join`, input, joinedSchema);
}

export async function signFrame(
  code: string,
  seatToken: string,
  poseIndex: number,
): Promise<string> {
  const signed = await postJson(
    `/api/sessions/${code}/frames/sign`,
    { seatToken, poseIndex },
    signedSchema,
  );
  return signed.uploadUrl;
}

export async function completeSeat(
  code: string,
  seatToken: string,
  details: JoinRequest = {},
): Promise<void> {
  await postJson(
    `/api/sessions/${code}/complete`,
    { seatToken, ...details },
    z.object({ complete: z.literal(true) }).passthrough(),
  );
}
