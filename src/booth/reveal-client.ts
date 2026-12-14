import { z } from 'zod';
import { RequestError } from './request-error';
import { errorMessage } from './session-client';

const metaSchema = z.object({
  code: z.string(),
  mode: z.string(),
  seats: z.number().int(),
  deck: z.string(),
  look: z.string(),
  audio: z.string().nullable(),
  status: z.string(),
  kept: z.boolean(),
  createdAt: z.string(),
  expiresAt: z.string(),
  joined: z.number().int(),
  completed: z.number().int(),
  songTitle: z.string().nullable(),
  recipientName: z.string().nullable(),
  hostName: z.string().nullable(),
});

const revealSchema = z.object({
  you: z.number().int(),
  seats: z.array(
    z.object({
      seatIndex: z.number().int(),
      displayName: z.string().nullable(),
      city: z.string().nullable(),
      frames: z.array(z.url()),
    }),
  ),
});

export type SessionMeta = z.infer<typeof metaSchema>;
export type Reveal = z.infer<typeof revealSchema>;

async function getJson<T>(
  url: string,
  schema: z.ZodType<T>,
  headers: Record<string, string> = {},
): Promise<T> {
  const response = await fetch(url, { method: 'GET', headers });
  if (!response.ok) {
    throw new RequestError(await errorMessage(response), response.status);
  }
  return schema.parse(await response.json());
}

/** Public session status: never tokens, hashes or frames. */
export function fetchSessionMeta(code: string): Promise<SessionMeta> {
  return getJson(`/api/sessions/${code}`, metaSchema);
}

/** Another seat's frames. The server answers 403 until the caller's seat is complete. */
export function fetchReveal(code: string, seatToken: string): Promise<Reveal> {
  return getJson(`/api/sessions/${code}/reveal`, revealSchema, {
    Authorization: `Bearer ${seatToken}`,
  });
}
