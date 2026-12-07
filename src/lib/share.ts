export interface InviteMessageInput {
  url: string;
  recipientName: string;
  hostName: string;
}

export function inviteUrl(origin: string, code: string): string {
  return `${origin.replace(/\/+$/, '')}/b/${code}`;
}

/** Paste-ready text for any chat app. Original copy, no names required. */
export function inviteMessage(input: InviteMessageInput): string {
  const recipient = input.recipientName.trim();
  const host = input.hostName.trim();
  const opening = recipient
    ? `${recipient}, your half is waiting.`
    : 'Your half is waiting.';
  const from = host
    ? `${host} took four poses. Add yours and the strip comes to life:`
    : 'Four poses are already in. Add yours and the strip comes to life:';
  return `${opening} ${from} ${input.url}`;
}
