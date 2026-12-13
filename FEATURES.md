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
- Scheduled job (cron) polls email every 3–4 hours.

## Pipeline

### 1. Email ingestion
- Poll a mailbox (IMAP, or Gmail API) every 3–4 hours.
- Match configurable sender/subject rules to pick out newsletters
  (e.g. Hacker News Daily, TLDR, and other tech newsletters), each tagged
  by source.
- Mark matched mail as read once processed.

### 2. Summarization
- Summarize each ingested email with an LLM.
- Produce both an English and a Hindi summary.
- Attach a GIF/image only when it adds something (not on every summary).
- Store summary + source link + timestamps + status (new / reviewed).

### 3. Review
- Portal lists summaries for the user to read.
- User marks a summary as understood / ready to write from.

### 4. Article authoring & publishing
- User writes the article in the portal from the reviewed summary.
- User picks the publish target: `yashvirpal.com` or `thecreativecoders.com`.
- Article is pushed to that site via its publish API.

### 5. Video + social publishing
- Generate a short video from the published article.
- Publish the video to Instagram, YouTube, and LinkedIn via their APIs.

## Draft data model

- `Source` — newsletter/sender config (name, match rules)
- `EmailItem` — raw email (source_id, received_at, read_at, status)
- `Summary` — (email_item_id, lang [en|hi], text, media_url, status)
- `Article` — (summary_id, title, body, target_site, published_url, published_at)
- `VideoPost` — (article_id, platform, status, posted_at, url)

## Open questions

- Email provider: Gmail API vs generic IMAP?
- Which LLM for summarization + Hindi translation?
- Video generation approach (text-to-video tool, template-based, or
  AI-assisted manual)?
- Where credentials for the two publish-target APIs and each social
  platform get stored/rotated.
