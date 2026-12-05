# HALVES — the photobooth for people who aren't in the same room

Working title: **Halves**. Check domain and handle availability before committing to it. Everything below is written so Claude Code can build the product end to end from this one file.

---

## 0. One-line pitch

You take 4 poses in a browser photobooth. Your friend, partner or family member opens a link, sees "your half is waiting", takes 4 poses of their own, and the two of you come out as one strip that looks like you shared a booth. No app, no sign-up, works on a phone.

## 1. What the reference reel does (observed)

Source: an Instagram reel by itsmaddykim. The caption says "now anyone can join the trend", and the on-screen text says she coded the viral photobooth so she and a long-distance friend can join the trend. The viewer comments "friends" to get the link, and the reel has 28K+ comments.

What the screen showed:

- A black-and-white film strip with 4 rows and 2 columns. Her half is filled in and the other half is empty.
- Copy: "4 poses, 1 song, 2 cities", "your half is waiting", "I'll give it to someone special" with a name blank.
- A song caption per pose, tied to the Last Christmas trend audio.
- The funnel: comment a keyword, get the link.

What that tells us:

- The product is async. One person shoots first, the other completes it later.
- The viral unit is the half-finished strip. Every strip made creates at least one new user, because the other half needs a person.
- It is seasonal and trend-bound. The trend audio carries it, not the tool.

## 2. How we beat it

The reel is a demo of one trick. We build the whole product around the trick.

1. **Real reveal.** The other person's half is never sent to your browser until you finish yours. The server enforces it, so it is not a CSS blur.
2. **More than couples.** Duo and Trio now, bigger crews later. Decks of pose prompts for long-distance couples, besties, families, teams and clubs.
3. **Signature moment.** A curtain opens, the strip drops out of a slot, and it develops from blur to sharp over about 5 seconds. This is the part people screen-record.
4. **Original audio, no licence risk.** 4 short loops generated in the browser with Web Audio, so the 4 shutters land on the beat. The song title on the strip is a text field the user types ("1 song" stays a feature without us shipping copyrighted audio or lyrics).
5. **Footers that tell the story.** "4 poses · 1 song · 2 cities" is built from real data: the typed song title, the two cities, the date.
6. **Every export people want.** Strip PNG, 9:16 story, print-ready 4x6, and a short "developing" MP4/GIF.
7. **Instagram in-app browser handled.** Most traffic will arrive from Instagram. Detect in-app browsers and show a clear "open in Safari/Chrome" step, because camera access is unreliable there. Test this on real phones.
8. **Privacy by default.** No account, no public gallery, photos auto-delete after 14 days unless the host keeps them, EXIF stripped, report button.
9. **Event mode (later).** Branded link for a wedding, college fest or brand launch. This is the revenue path (see GO_TO_MARKET.md).

## 3. Who it is for

- Long-distance couples. Valentine's Day is the biggest peak.
- Besties in different cities or colleges.
- Families at the holidays, so the UI must be grandparent-simple: big buttons, no jargon.
- Teams, clubs, college fests.
- Events: weddings, brand activations.
- Creators who want a "comment for the link" funnel.

## 4. Core flows

### A. Host creates and shoots

1. Landing page: one headline, one button, 3-second looping demo of a strip developing.
2. Choose: Duo or Trio, a pose deck, a look (Mono, Warm Film, Flash Y2K, Soft Pastel), and an audio loop (or silent).
3. Optional fields: your first name, your city, song title, "I'll give it to \_\_\_".
4. Camera permission screen with plain-language explanation and a recovery path if denied.
5. Curtain opens. Pose card shows the prompt. 3-2-1 on the beat. Flash. Repeat 4 times with about 3 seconds between shots.
6. Review: retake any single pose once.
7. "Send my half": upload, then the share screen with the link, QR, native share button, and a ready-to-paste message.

### B. Guest joins

1. Opens the link. Page shows "Maya's half is waiting" with a silhouette strip. The OG preview shows only this stylized placeholder, never a real photo.
2. Same booth flow, same pose prompts, matching look.
3. On finish, the server marks the seat complete, the reveal endpoint unlocks, and the curtain/strip-drop animation plays with both halves.
4. Result screen: download, story export, print PDF, copy link, "Start your own".

### C. Result for the host

- If the host's page is open, it updates in real time when the guest completes. Otherwise the same link shows the finished strip.
- Optional email/web push is out of scope for v1.

### D. Live mode (Phase 6)

Both people online at once. A synchronized countdown (server-time offset) so both shutters fire together. Live video of the partner is a later step with WebRTC.

## 5. Tech stack

- **Next.js (App Router) + TypeScript**, deployed on **Vercel**.
- **Tailwind CSS**, **Motion** (framer-motion) for the curtain/strip animations, **Zustand** for booth state.
- **Supabase**: Postgres, Storage, Realtime.
- **Canvas 2D** for all compositing and looks, done in the browser. WebGL only if grain/curves are too slow on low-end phones.
- **Web Audio API** for the loops and shutter sound.
- **gifenc** for GIF. MP4/WebM through `canvas.captureStream` + `MediaRecorder`, with GIF as the fallback where MP4 is unsupported.
- **@vercel/og** for the OG image route.
- **PostHog** for product analytics (events in section 11).
- **Vitest** for unit tests, **Playwright** for end-to-end with a fake camera.
- Payments in Phase 5: Razorpay for INR, Stripe for everything else.

Keep dependencies lean. No auth library in v1.

## 6. Data model (Supabase / Postgres)

All access goes through Next.js API routes using the service role key. The browser never talks to tables directly. RLS is enabled with no anon policies.

```sql
create table sessions (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,                -- 8 chars, url-safe, unguessable
  mode text not null check (mode in ('duo','trio')),
  seats int not null check (seats between 2 and 3),
  deck text not null default 'besties',
  look text not null default 'mono',
  audio text,                               -- loop id or null
  song_title text,
  recipient_name text,
  status text not null default 'open',      -- open | complete | expired
  kept boolean not null default false,
  event_id uuid,                            -- Phase 5
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '14 days'
);

create table seats (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  seat_index int not null,
  token_hash text not null,                 -- sha256 of the seat secret
  display_name text,
  city text,
  joined_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (session_id, seat_index)
);

create table frames (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references sessions(id) on delete cascade,
  seat_index int not null,
  pose_index int not null check (pose_index between 0 and 3),
  storage_path text not null,
  created_at timestamptz not null default now(),
  unique (session_id, seat_index, pose_index)
);

create table reports (
  id uuid primary key default gen_random_uuid(),
  session_id uuid references sessions(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);
```

Storage: private bucket `frames`, path `sessions/{code}/{seat}/{pose}.jpg`. A scheduled job (pg_cron or a Supabase scheduled function) deletes expired sessions and their storage objects every hour.

## 7. API surface

- `POST /api/sessions` creates a session and seat 0. Returns `{ code, seatToken }`. The token is a random 32-byte secret kept in `localStorage`; the server stores only its hash.
- `GET /api/sessions/[code]` returns public metadata only: deck, look, seats filled, host first name and city. No images.
- `POST /api/sessions/[code]/join` claims the next free seat. Returns `{ seatIndex, seatToken }`.
- `POST /api/sessions/[code]/frames/sign` takes `{ seatToken, poseIndex }` and returns a signed upload URL. The client uploads the JPEG straight to storage.
- `POST /api/sessions/[code]/complete` verifies all 4 frames exist for that seat, sets `completed_at`, and flips the session to `complete` when all seats are done.
- `GET /api/sessions/[code]/reveal` returns signed read URLs for every seat's frames only if the caller's seat is complete. This is the real reveal gate.
- `POST /api/sessions/[code]/keep` (host token) sets `kept = true`.
- `POST /api/report` stores a report.
- `GET /api/og/[code]` returns the stylized OG image. It shows "{FirstName}'s half is waiting" over a silhouette strip. It never includes a real photo.

Rate limits: sessions per IP per hour, frame-sign calls per seat, report calls per IP. Validate every input with zod. Reject non-JPEG uploads and anything over 600 KB.

## 8. The booth, in detail

### Camera

- `getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 960 } }, audio: false })`.
- `<video playsInline muted autoPlay>`, always inside a user gesture. Required for iOS Safari.
- Front/back switch, mirror toggle (default: preview mirrored and saved image matches the preview).
- Permission denied screen with step-by-step recovery for iOS Safari, Android Chrome and desktop.
- **In-app browser detection** (Instagram, TikTok, Facebook, LinkedIn user agents): full-screen "Open in Safari/Chrome" instruction with a copy-link button. Do not try to open the camera there.

### Capture

- Grab a frame to an offscreen canvas, center-crop to the cell aspect ratio, apply the look, export JPEG (~1080 px on the long side, quality 0.85), strip metadata by construction (canvas export has no EXIF).
- Screen-flash: a white overlay for 120 ms at the moment of capture. This also helps in dim rooms.
- Haptic tick via `navigator.vibrate` where supported. Shutter sound via Web Audio (generated, no files).

### Looks (pure functions over ImageData or canvas ops)

- **Mono**: grayscale, S-curve contrast, fine grain, light vignette. The default.
- **Warm Film**: slight warm tint, lifted blacks, grain.
- **Flash Y2K**: high contrast, blown highlights, slight cool shadows.
- **Soft Pastel**: lifted, low contrast, gentle bloom.
  Looks must run in under 80 ms per frame on a mid-range Android. Measure it.

### Beat and timing

- `audio` loops are generated: 4 loops at 84, 96, 108 and 120 BPM using oscillators and a noise hat. No samples, no licences.
- Pose cadence is on the beat grid: pose card appears, 3 beats countdown, shutter on the downbeat, 2 beats rest.
- Silent mode keeps a plain 3-2-1.

### Pose decks (original text, 4 prompts each)

- **Couples**: "Hi, you." / "Pretend we're arguing." / "Forehead energy." / "Miss you already."
- **Besties**: "Hi bestie." / "Chaos." / "Serious faces only." / "Soft launch."
- **Family**: "Official photo." / "Funny face." / "Hug the screen." / "Wave goodbye."
- **Squad/Team**: "Introduce yourself." / "Hype." / "Unhinged." / "Group bow."
  Decks live in a JSON file so new ones are content, not code.

### Strip compositor (the part to get exactly right)

- A pure function `layoutStrip(config) -> { canvasSize, cells[], textBlocks[] }` with unit tests.
- Default Duo digital strip: width 1200, padding 48, gap 24, 4 rows of 2 square cells, header and footer bands. Trio uses 3 columns.
- Variants: story 1080x1920 with safe zones, print 4x6 in at 300 dpi (2x2 grid variant), and a "single column" variant for one seat.
- Footer text is generated: `4 POSES · 1 SONG · 2 CITIES`, then `{City A} × {City B} · {date}` and `♪ {song title}` when provided. Counts come from the data (1 city if both match, 3 cities for Trio).
- Paper texture, film-edge sprockets and a tiny "made with Halves" mark (removable on paid exports later).

### Signature animation

1. Curtain opens on first load of the booth.
2. After the last shot, a slot appears at the bottom of the screen.
3. The strip slides out of the slot, starting blurred and desaturated, and develops to sharp over about 5 seconds.
4. The guest's seat, when revealed, slides in on the empty half with a short flash.
   Respect `prefers-reduced-motion`: replace with a simple fade.

### Exports

- PNG strip (1200 wide), story PNG (1080x1920), print PDF (4x6 in, 300 dpi, using canvas to PDF with a tiny lib or plain canvas -> blob -> pdf-lib).
- Animated "developing" clip: render 30 frames of the blur-to-sharp pass, encode GIF with gifenc; MP4/WebM via MediaRecorder where available.
- Web Share API with files on mobile, download fallback on desktop.

## 9. Design direction (original, not a copy of the reel)

- Mood: a real booth at night. Warm paper, ink black, one red accent (the curtain).
- Colors: paper `#F2ECE2`, ink `#15120F`, curtain red `#C8312B`, flash white `#FFFFFF`, muted `#7A7167`.
- Type: a high-contrast serif for headlines (for example Fraunces or DM Serif Display), a clean grotesque for UI (Inter or Geist), and a monospace for the little labels and dates.
- The reel's black-and-white grotesque layout and exact wording ("your half is waiting") are theirs. Keep the concept, make the look and the copy our own.
- Mobile first. One column, thumb-reachable buttons, no horizontal scroll at 360 px width.
- Copy tone: warm, a little dry, never cringe.

## 10. Repo structure

```
halves/
  CLAUDE.md                  # short rules for Claude Code (generated in Phase 0)
  BUILD.md
  README.md
  .env.example
  src/
    app/
      page.tsx               # landing
      b/new/page.tsx         # host setup + booth
      b/[code]/page.tsx      # guest join + booth + reveal
      s/[code]/page.tsx      # finished strip permalink
      e/[slug]/page.tsx      # event mode (Phase 5)
      privacy/ terms/
      api/ ...               # routes from section 7
    booth/
      camera.ts  capture.ts  looks.ts  beat.ts  sound.ts  haptics.ts
      decks.json  store.ts   inapp-browser.ts
    strip/
      layout.ts  render.ts  exports.ts  gif.ts  pdf.ts
    components/
      Curtain.tsx  PoseCard.tsx  Countdown.tsx  StripDrop.tsx  ShareSheet.tsx
    lib/
      supabase.ts  tokens.ts  ratelimit.ts  analytics.ts  zod.ts
  supabase/
    migrations/
  tests/
    unit/  e2e/
```

## 11. Analytics events

`landing_view`, `booth_start`, `camera_granted`, `camera_denied`, `inapp_browser_blocked`, `pose_captured`, `half_sent`, `link_shared` (with channel), `guest_open`, `guest_joined`, `guest_completed`, `reveal_viewed`, `export_downloaded` (with type), `start_your_own_clicked`.

North-star metric: **guest completion rate** (guest_completed / guest_open). Second: **invites per host** (link_shared per half_sent).

## 12. Privacy, safety, legal

- Photos are processed in the browser. Nothing is analyzed for faces or identity.
- Upload only the final cropped frames, over HTTPS, to private storage with signed URLs.
- Auto-delete after 14 days unless the host taps Keep. State this plainly on the share screen.
- No public gallery or discovery in v1. Links are unguessable.
- A visible Report link on the reveal page. Admin can delete by code.
- Plain-language consent line before the first photo: what is stored, for how long, who can see it.
- Age: ask people to confirm they are 13+ (16+ in the EU). Do not market to children.
- Music: only generated loops ship. Never ship copyrighted audio or lyrics. The song-title field is text only.
- Photos of other people: the guest only sees the host's half after they complete their own, and both must have chosen to take part.
- Review India's DPDP Act and GDPR obligations before any marketing push that collects emails.

## 13. Testing

- **Unit**: `layoutStrip` (all variants, 1/2/3 cities footer text), looks (output dimensions and non-identity), token hashing, zod schemas, rate limiter.
- **E2E (Playwright)**: Chromium with `--use-fake-device-for-media-stream --use-fake-ui-for-media-stream`. Full flow with two browser contexts: host sends half, guest opens link, reveal is blocked before completion (assert API returns 403), reveal works after completion.
- **Real-device checklist** (do not skip, this decides virality):
  - iPhone Safari, Android Chrome, desktop Chrome and Safari.
  - Opening the link from the Instagram in-app browser and from WhatsApp.
  - Low light, front/back camera switch, rotate, backgrounding the tab mid-session.
  - Slow 3G upload retry, and resume after a failed frame upload.
- Lighthouse mobile score of 90+ on the landing page. Booth page must not drop frames during the countdown.

## 14. Phases, in order

Commit and push after every numbered step. Conventional commit messages. **No co-author trailers, no "Generated with" lines, no session links, in any commit.**

### Phase 0 — Scaffold (about 1 hour)

1. Init repo, Next.js + TS + Tailwind, ESLint, Prettier, Vitest, Playwright, `.env.example`, README.
2. Write `CLAUDE.md` with the stack, commands, the commit rules above, and the privacy rules.
3. Design tokens (colors, fonts) and a blank landing page with the real headline.
   Done when: `npm run dev`, `npm test`, `npm run build` all pass.

### Phase 1 — Solo booth, no backend (about half a day)

1. Camera module with permission handling and in-app browser detection.
2. Capture + the four looks, with unit tests.
3. Beat engine and generated loops, shutter sound, haptics.
4. Booth UI: pose card, countdown on the beat, flash, retake once.
5. Strip layout engine + renderer + PNG export. Unit tests for layout.
   Done when: on a real phone I can shoot 4 poses and download a good-looking strip. Single-seat strip first.

### Phase 2 — Duo async (about 1 day)

1. Supabase migration for sessions, seats, frames, reports. Storage bucket and policies.
2. API routes from section 7 with zod validation and rate limits.
3. Host flow: setup, shoot, upload frames with retry, share screen (link, QR, native share, paste-ready text).
4. Guest flow: join page with silhouette, same booth, complete, reveal gate.
5. OG image route and share metadata.
6. Realtime update on the host page when the guest completes.
7. Playwright test for the two-context flow, including the 403-before-complete check.
   Done when: two phones on different networks can complete a strip end to end.

### Phase 3 — The signature moment and polish (about 1 day)

1. Curtain open animation, strip-drop slot, blur-to-sharp develop.
2. Pose decks, generated footers, paper texture, sprockets, final typography.
3. Story export, print PDF, developing GIF/MP4, Web Share with files.
4. Instagram/TikTok in-app browser screen, camera-denied recovery screens.
5. Reduced-motion paths, accessibility pass (labels, focus order, contrast).
6. Performance pass on a mid-range Android.
   **Stop here and ask me to test on my phone before continuing.**

### Phase 4 — Trio, keep, safety

1. Trio mode (3 columns, 3 seats).
2. Keep button, 14-day expiry job, report flow, privacy and terms pages.
3. Analytics events from section 11, a tiny internal `/admin` (token-protected) listing sessions and completion rate.

### Phase 5 — Revenue

1. Event mode: `events` table, `/e/[slug]`, custom frame colors/logo/text, QR poster PDF, per-event gallery for the organizer (opt-in for guests).
2. Checkout (Razorpay INR, Stripe elsewhere): event pass, and per-strip HD + print + no watermark.
3. Organizer dashboard: counts, downloads, export all.

### Phase 6 — Live sync mode

1. Realtime channel per session with server-time offset estimation, synchronized countdown.
2. Optional WebRTC live preview of the other person.

## 15. Non-goals for v1

No accounts or profiles. No public feed. No AI filters or face effects. No video booth. No native app. No friend graph. No paid ads inside the product.

## 16. Definition of done for the MVP (end of Phase 3)

- A stranger can open the link on a phone, understand it in 5 seconds, and finish 4 poses without help.
- Guest completion works from the Instagram in-app browser path (via the "open in browser" step) and from WhatsApp.
- The reveal gate is enforced server-side and covered by an automated test.
- The strip looks good enough that I would post it.
- No crashes on iPhone Safari or Android Chrome.
- Lighthouse mobile 90+ on the landing page.

## 17. Launch checklist

- Domain, privacy policy, terms, favicon, OG image.
- Vercel production env vars, Supabase production project, backups on.
- PostHog events firing, error monitoring on.
- A 20-second screen-recorded demo reel (script in GO_TO_MARKET.md).
- Seed 10 real duo strips with friends before posting anything.
