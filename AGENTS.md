# daily-token

Dendora Daily Token: a daily AI news site, English by default at https://token.dendora.hu, Hungarian at https://token.dendora.hu/hu/ ("Dendora Napi Token"). Until 2026-12-10 it was the reverse; `worker/redirects.ts` sends the old `/en/…` and `/archivum/` URLs to their new place. Repo docs, code and commits are in English.

## Stack

- Astro (static output in `./dist`), Node LTS (`.nvmrc`). i18n in `astro.config.mjs`: `en` is the default locale without a prefix, `hu` lives under `/hu/`. Every page exists in both languages and links its counterpart with `hreflang`.
- Cloudflare Worker `daily-token` with static assets (`wrangler.jsonc`). `worker/index.ts` runs first on every request and adds `X-Robots-Tag: noindex` on every host except `token.dendora.hu`, so workers.dev and preview URLs stay out of search engines.
- `token.dendora.hu` is a Worker custom domain: Cloudflare owns its DNS record, don't edit it by hand.

## Deploy and previews

Cloudflare Workers Builds (connected to this repo in Cloudflare; no GitHub Actions, no repo secrets):

- `main`: `npm ci`, `npm run build`, `npx wrangler deploy` to production.
- Any other branch: same build, then `npx wrangler versions upload`, which gives the branch a preview URL `https://<branch>-daily-token.<subdomain>.workers.dev`. Cloudflare's GitHub app posts it on the PR and reports the build as a check, so a failed build is red before merge.
- Site changes (code, design, docs) are pushed to `main` directly once the user has seen them; pull requests are only for daily content from Grok.
- Daily PRs publish themselves (decided 2026-12-10): `scripts/edit-pass.sh` (systemd user timer `daily-token-edit` on rubicon, weekdays every 5 minutes from 06:30 to 09:00 for Grok's 06:30 PR, otherwise every 30 minutes; units in `scripts/systemd/`) fetches the sources as text (Codex has no network), edits with Codex (which may drop items their sources don't back, keeping at least 3), gates on its verdict plus build and tests, and squash-merges. A PR that changes anything but one day's hu/en files, fails the build or gets a HOLD verdict is labelled `hold` and waits for the user; removing the label publishes it. ntfy pushes (topic in `~/.config/daily-token/env` on rubicon, not in the repo) report each hold and each published day.

## Content rule

Content changes arrive as PRs, one file per day and language: `src/content/daily/hu/YYYY-MM-DD.md` (source) and `src/content/daily/en/YYYY-MM-DD.md`. A content PR touches only that day's files unless it changes the site itself. The brief for the writer and the frontmatter format are in `docs/DAILY.md`; the schema (and the hu/en pair checks that fail the build) is `src/lib/days.ts`. Test fixtures live in `test/fixtures/`, never in `src/content/`.

## Checks

```sh
npm ci && npm run build
npx vitest run
npx wrangler deploy --dry-run
```

## Code Review Rules

For pull requests from `daily/*` branches (daily content): review the text, not code. Follow `docs/EDITING.md`. Flag as P1 any claim not supported by its linked source, any changed or missing source URL, and any hu/en mismatch; flag clumsy or translated-sounding Hungarian with a suggested rewrite.
