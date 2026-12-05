import { describe, expect, test } from 'vitest';
import {
  generateSeatToken,
  generateSessionCode,
  hashSeatToken,
  parseBearerToken,
  tokenMatchesHash,
} from '@/server/tokens';

describe('generateSeatToken', () => {
  test('returns 32 random bytes as 43 url-safe characters', () => {
    expect(generateSeatToken()).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  test('never repeats across calls', () => {
    const tokens = new Set(Array.from({ length: 200 }, generateSeatToken));

    expect(tokens.size).toBe(200);
  });
});

describe('generateSessionCode', () => {
  test('returns 8 url-safe characters', () => {
    expect(generateSessionCode()).toMatch(/^[A-Za-z0-9_-]{8}$/);
  });

  test('never repeats across calls', () => {
    const codes = new Set(Array.from({ length: 200 }, generateSessionCode));

    expect(codes.size).toBe(200);
  });
});

describe('hashSeatToken', () => {
  test('returns the sha256 hex digest', () => {
    expect(hashSeatToken('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    );
  });

  test('is deterministic and token specific', () => {
    expect(hashSeatToken('one')).toBe(hashSeatToken('one'));
    expect(hashSeatToken('one')).not.toBe(hashSeatToken('two'));
  });
});

describe('tokenMatchesHash', () => {
  test('accepts the token that produced the hash', () => {
    const token = generateSeatToken();

    expect(tokenMatchesHash(token, hashSeatToken(token))).toBe(true);
  });

  test('rejects a different token', () => {
    const hash = hashSeatToken(generateSeatToken());

    expect(tokenMatchesHash(generateSeatToken(), hash)).toBe(false);
  });

  test('rejects a malformed stored hash without throwing', () => {
    expect(tokenMatchesHash('abc', 'not-a-hash')).toBe(false);
    expect(tokenMatchesHash('abc', '')).toBe(false);
  });
});

describe('parseBearerToken', () => {
  const token = generateSeatToken();

  test('extracts a well formed bearer token', () => {
    expect(parseBearerToken(`Bearer ${token}`)).toBe(token);
  });

  test('returns null when the header is missing or not bearer', () => {
    expect(parseBearerToken(null)).toBeNull();
    expect(parseBearerToken(token)).toBeNull();
    expect(parseBearerToken(`Basic ${token}`)).toBeNull();
  });

  test('returns null when the token has the wrong shape', () => {
    expect(parseBearerToken('Bearer short')).toBeNull();
    expect(parseBearerToken(`Bearer ${token}extra`)).toBeNull();
  });
});
