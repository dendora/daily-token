# ai-daily

Dendora AI Napi: a daily Hungarian AI news site at https://ai.dendora.hu.

## Stack

- Astro (static output in `./dist`), Node LTS (`.nvmrc`).
- Cloudflare Worker `ai-daily` with static assets (`wrangler.jsonc`). `worker/index.ts` runs first on every request and adds `X-Robots-Tag: noindex` on every host except `ai.dendora.hu`, so workers.dev and preview URLs stay out of search engines.
- `ai.dendora.hu` is a Worker custom domain: Cloudflare owns its DNS record, don't edit it by hand.

## Deploy and previews

`.github/workflows/deploy.yml`, repo secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`:

- Push to `main`: `npm ci`, `npm run build`, `wrangler deploy` to production.
- Pull request from a branch of this repo: build, then `wrangler versions upload --preview-alias pr-<N>`. One sticky PR comment holds the preview URL `https://pr-<N>-ai-daily.<subdomain>.workers.dev`. A failed build fails the check.
- Never push to `main` directly; everything arrives as a PR.

## Content rule

Content changes arrive as PRs, one file per day: `src/content/daily/YYYY-MM-DD.md`. A content PR touches only that day's file unless it changes the site itself.

## Checks

```sh
npm ci && npm run build
npx wrangler deploy --dry-run
```
