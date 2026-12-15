/** Mirrors the server's seat token shape; the server module is not browser-safe. */
const LINK_HASH = /^#k=([A-Za-z0-9_-]{43})$/;

/**
 * A link that carries the seat token in the fragment, which browsers never send
 * to a server.
 */
export function privateLink(
  origin: string,
  code: string,
  seatToken: string,
): string {
  return `${origin.replace(/\/+$/, '')}/s/${code}#k=${seatToken}`;
}

export function readLinkToken(hash: string): string | null {
  return LINK_HASH.exec(hash)?.[1] ?? null;
}
