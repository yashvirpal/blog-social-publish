# blog-social-publish — Feature Spec

A personal content pipeline: ingest newsletter/tech emails → summarize (EN + HI)
→ human review → write & publish an article → generate a video from it →
publish that video to social platforms.

## Stack

- Next.js (App Router, TypeScript) + Node.js
- Docker Compose; the app container attaches to the shared `db-network`
  stack (`../database`) instead of defining its own databases — see
  `database/README.md` for connection strings and container names
  (`db-postgres`, `db-redis`, `db-mongo`, ...).
- Postgres via Prisma (`prisma/schema.prisma`). Scheduled job (`node-cron`,
  registered in `instrumentation.ts`) polls email every
  `EMAIL_POLL_INTERVAL_HOURS`.
- Single-user login (Auth.js Credentials provider) gates the whole portal.

## Pipeline

### 1. Email ingestion — **implemented** (Gmail API)
- `/sources`: add/enable/disable sender+subject match rules (e.g. Hacker
  News Daily, TLDR).
- `/settings`: connect Gmail via OAuth2 (refresh token stored in DB, not
  just `.env`, so it survives restarts).
- `/inbox`: lists ingested emails; manual "Poll now" button, plus the
  scheduled cron job, both call `lib/pipeline.ts`'s `pollAndSummarize()`,
  which fetches unread mail matching enabled sources and marks it read
  after it's stored.

### 2. Summarization — **placeholder**
- `lib/summarizer.ts` defines a `Summarizer` interface; the only
  implementation today truncates the source text into EN/HI stub text
  instead of calling an LLM. Swap in a real provider there — nothing else
  in the pipeline needs to change.
- `/summaries` shows each summary (EN + HI) with a "mark reviewed" action.

### 3. Review — **implemented**
- `/summaries`: mark a summary reviewed, or jump straight to writing an
  article from it.

### 4. Article authoring & publishing — **partially implemented**
- `/articles/new` and `/articles/[id]`: write/edit an article, prefilled
  from a summary if it came from one; pick `yashvirpal.com` or
  `thecreativecoders.com` as the target.
- Publish button calls `lib/blog-publisher.ts`, which POSTs a generic
  `{title, body, status}` payload with a Bearer key to that site's
  `*_API_URL` — a placeholder contract, not the real API shape of either
  site. Needs `*_API_URL`/`*_API_KEY` set in `.env` and the actual
  endpoint/payload fixed once known.

### 5. Video + social publishing — **not implemented**
- An article's page has a "Queue video" action that creates `PENDING`
  `VideoPost` rows for Instagram/YouTube/LinkedIn (tracked at `/videos`).
  No video is actually generated and nothing is posted to any platform
  yet — this stage is schema + UI only, waiting on a video-gen approach
  and the three platforms' publish credentials.

## Data model

- `Source` — newsletter/sender match config (`senderPattern`,
  `subjectPattern`, `enabled`)
- `EmailItem` — ingested email (`gmailMessageId`, `sourceId`, `subject`,
  `fromAddress`, `receivedAt`, `readAt`, `bodyText`, `status`)
- `Summary` — `textEn`, `textHi`, `mediaUrl`, `status`
- `Article` — `title`, `body`, `targetSite`, `status`, `publishedUrl`,
  `publishedAt`
- `VideoPost` — `articleId`, `platform`, `status`, `url`, `postedAt`
- `GoogleAccount` — singleton row holding the Gmail OAuth refresh token

## Open questions

- Which LLM for summarization + Hindi translation (`lib/summarizer.ts`)?
- Video generation approach (text-to-video tool, template-based, or
  AI-assisted manual)?
- The real publish API shape for yashvirpal.com and thecreativecoders.com
  (`lib/blog-publisher.ts` currently guesses one).
- Credentials for Instagram/YouTube/LinkedIn posting — not sourced yet.
