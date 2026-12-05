# Halves development rules

## Stack and commands

- Next.js App Router, TypeScript, Tailwind CSS, Motion, Zustand.
- Supabase is accessed only through Next.js API routes with the service-role key.
- Run `npm run lint`, `npm test`, and `npm run build` before every commit.
- Run `npm run test:e2e` for route and flow changes.

## Commit rules

- Use conventional commit messages, such as `feat(booth): add camera capture`.
- Commit and push after every numbered build step.
- Never add co-author trailers, session links, generated-by lines, or references to AI tools to commits.

## Privacy and product rules

- No accounts and no public gallery.
- Photos live in private storage and auto-delete after 14 days unless the host keeps them.
- Do not expose Supabase credentials or call Supabase tables from the browser.
- Never return another seat's frames until the caller's own seat is complete; enforce this in the server route and test it.
- Never ship copyrighted audio or lyrics. Audio is generated with Web Audio and the song is user-provided plain text.
- At 360 px there must be no horizontal scroll. Block Instagram, TikTok, Facebook, and LinkedIn in-app browsers before camera access.
