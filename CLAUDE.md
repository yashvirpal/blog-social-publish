# blog-social-publish

Next.js + Node app. See `FEATURES.md` for the full pipeline (email ingest →
summarize EN/HI → review → article → publish → video → social).

## Infra

- Docker Compose; the `app` service attaches to the external `db-network`
  (see `../database`). Do not add a new database service to this project's
  `docker-compose.yml` — connect to the shared stack's containers
  (`db-postgres`, `db-redis`, `db-mongo`, ...) by name instead.
- `database/` (sibling project) must be `docker compose up -d` before this
  app starts, since `db-network` is declared `external: true` here.

## Auth

- Single-user login via Auth.js (`next-auth@beta`) Credentials provider —
  see `auth.ts`. Credentials are `ADMIN_EMAIL` + `ADMIN_PASSWORD_HASH_B64`
  (base64 of a bcrypt hash) in `.env`.
- `ADMIN_PASSWORD_HASH_B64` is base64-encoded, not a raw bcrypt hash,
  because both Next.js's own `.env` loader and docker-compose's `env_file`
  loader interpolate literal `$` in `.env` values, which corrupts a bcrypt
  hash (`$2b$10$...`). Base64 sidesteps that entirely.
- Rotate the password with:
  `node -e "console.log(Buffer.from(require('bcryptjs').hashSync('NEW_PASSWORD', 10)).toString('base64'))"`
  then update `ADMIN_PASSWORD_HASH_B64` in `.env` and `docker compose up -d --build`.
- `cacheComponents`/`partialPrefetching` are disabled in `next.config.ts`:
  they fought with per-request session rendering (`DYNAMIC_SERVER_USAGE`
  in the production build). Leave them off unless a page actually needs
  partial prerendering.

## Data / pipeline

- Prisma 7 (`prisma/schema.prisma`) against `db-postgres` — models for
  `Source`, `EmailItem`, `Summary`, `Article`, `VideoPost`, `GoogleAccount`.
  Prisma 7's new `prisma-client` generator has no Rust engine or implicit
  `DATABASE_URL` connection: `lib/db.ts` must construct the client with an
  explicit `@prisma/adapter-pg` adapter, and the client is imported from
  `@/app/generated/prisma/client` (not the bare `.../prisma` directory —
  that generator emits no `index`).
- After any `schema.prisma` change: `npx prisma migrate dev --name <x>`
  run against `DATABASE_URL=postgresql://postgres:<pw>@localhost:5432/blog_social_publish`
  (host port, not `db-postgres`, since migrations run from the host) — the
  real Postgres password is in `database/.env`, not the `changeme`
  placeholder in this repo's `.env.example`.
- `instrumentation.ts` registers a `node-cron` job on server start (every
  `EMAIL_POLL_INTERVAL_HOURS`) that calls `lib/pipeline.ts`'s
  `pollAndSummarize()` if Gmail is connected. `/inbox` also has a manual
  "Poll now" button that calls the same function.
- Gmail (`lib/gmail.ts`): OAuth2 via `googleapis`, connected once from
  `/settings` → `/api/google/connect` → `/api/google/callback`. The
  refresh token is stored in the `GoogleAccount` singleton row, not just
  `.env`, so it survives container restarts. These routes live under
  `/api/google/*`, not `/api/auth/*`, specifically so `proxy.ts`'s auth
  matcher (which excludes all of `api/auth/`) still gates them — only
  `api/auth/[...nextauth]` should be unauthenticated.
- Summarization (`lib/summarizer.ts`) is a placeholder behind a
  `Summarizer` interface — it truncates text instead of calling an LLM.
  Swap in a real provider there once one is chosen; nothing else in the
  pipeline depends on the implementation.
- Blog publishing (`lib/blog-publisher.ts`) POSTs a generic
  `{title, body, status}` payload with a Bearer key — a guess, not a
  contract from yashvirpal.com/thecreativecoders.com's real API. Fix the
  path/payload there once that's known.
- Video generation and the actual Instagram/YouTube/LinkedIn posting are
  **not implemented**. "Queue video" on an article just creates `PENDING`
  `VideoPost` rows per platform (see `/videos`) so the rest of the pipeline
  has something to point at later.
- When testing a `<form action={serverAction}>` with `curl` instead of a
  browser: Next.js encodes which action to run as a hidden
  `$ACTION_ID_<hash>` (or `$ACTION_REF_n`/`$ACTION_n:0` for a closure)
  field — match it to the right `<form>` in the rendered HTML (e.g. the
  nav's sign-out form is on every page) and send it as a multipart field,
  or the wrong action runs.
