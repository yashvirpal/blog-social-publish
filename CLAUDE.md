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
