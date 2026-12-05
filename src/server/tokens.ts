import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const SEAT_TOKEN_BYTES = 32;
const SESSION_CODE_BYTES = 6;
const SEAT_TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const SHA256_HEX_PATTERN = /^[0-9a-f]{64}$/;
const BEARER_PATTERN = /^Bearer ([A-Za-z0-9_-]{43})$/;

/** 32 random bytes, base64url encoded (43 characters). Kept only on the device. */
export function generateSeatToken(): string {
  return randomBytes(SEAT_TOKEN_BYTES).toString('base64url');
}

/** 8 url-safe characters (48 bits of entropy) for the share link. */
export function generateSessionCode(): string {
  return randomBytes(SESSION_CODE_BYTES).toString('base64url');
}

export function hashSeatToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

/** Constant-time comparison of a presented token against a stored hash. */
export function tokenMatchesHash(token: string, storedHash: string): boolean {
  if (!SHA256_HEX_PATTERN.test(storedHash)) return false;
  const presented = Buffer.from(hashSeatToken(token), 'hex');
  const stored = Buffer.from(storedHash, 'hex');
  return timingSafeEqual(presented, stored);
}

export function isWellFormedSeatToken(value: string): boolean {
  return SEAT_TOKEN_PATTERN.test(value);
}

/** Extracts a seat token from an `Authorization: Bearer <token>` header. */
export function parseBearerToken(header: string | null): string | null {
  if (header === null) return null;
  const match = BEARER_PATTERN.exec(header);
  return match === null ? null : match[1];
}
