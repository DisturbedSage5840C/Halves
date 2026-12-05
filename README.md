# Halves

Halves is a browser photobooth for two or three people in different places. Each person takes four poses; together they make one film strip.

## Local development

Requires Node.js 20 or later.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). Copy `.env.example` to `.env.local` when Phase 2 adds Supabase.

## Commands

```bash
npm run lint
npm run format:check
npm test
npm run test:e2e
npm run build
```

## Privacy

There are no accounts or public galleries. Photos will be stored privately and deleted after 14 days unless the host chooses to keep a session. The browser will only receive another participant's frames after its own seat is complete.
