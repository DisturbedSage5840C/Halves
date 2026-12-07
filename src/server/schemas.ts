import { z } from 'zod';
import type decks from '@/booth/decks.json';
import type { LookId } from '@/booth/looks';

export const MAX_NAME_LENGTH = 40;
export const MAX_SONG_TITLE_LENGTH = 48;
export const MAX_REPORT_LENGTH = 500;

const DECK_IDS = [
  'besties',
  'couples',
  'family',
  'squad',
] as const satisfies readonly (keyof typeof decks)[];
const LOOK_IDS = [
  'mono',
  'warm-film',
  'flash-y2k',
  'soft-pastel',
] as const satisfies readonly LookId[];
const BEAT_IDS = ['84', '96', '108', '120'] as const;

export const sessionCodeSchema = z.string().regex(/^[A-Za-z0-9_-]{8}$/);
export const seatTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

const nameSchema = z.string().trim().max(MAX_NAME_LENGTH);

export const createSessionSchema = z.object({
  // Trio ships later; the column and constraint already allow it.
  mode: z.literal('duo'),
  deck: z.enum(DECK_IDS).default('besties'),
  look: z.enum(LOOK_IDS).default('mono'),
  audio: z.enum(BEAT_IDS).nullable().default(null),
  songTitle: z.string().trim().max(MAX_SONG_TITLE_LENGTH).optional(),
  recipientName: nameSchema.optional(),
  displayName: nameSchema.optional(),
  city: nameSchema.optional(),
});

export const joinSchema = z.object({
  displayName: nameSchema.optional(),
  city: nameSchema.optional(),
});

export const signFrameSchema = z.object({
  seatToken: seatTokenSchema,
  poseIndex: z.number().int().min(0).max(3),
});

export const completeSchema = z.object({
  seatToken: seatTokenSchema,
  // Guests claim a seat before typing their details, so they arrive here.
  displayName: nameSchema.optional(),
  city: nameSchema.optional(),
});

export const reportSchema = z.object({
  code: sessionCodeSchema.optional(),
  reason: z.string().trim().min(1).max(MAX_REPORT_LENGTH),
});

export type CreateSessionInput = z.infer<typeof createSessionSchema>;
export type JoinInput = z.infer<typeof joinSchema>;
export type SignFrameInput = z.infer<typeof signFrameSchema>;
export type CompleteInput = z.infer<typeof completeSchema>;
export type ReportInput = z.infer<typeof reportSchema>;
