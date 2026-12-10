# Dendora Daily Token

A daily digest of AI news, in Hungarian first and in English too: https://token.dendora.hu (Hungarian, "Dendora Napi Token") and https://token.dendora.hu/en/ (English).

Each day page has a generated cover and a per-day share image (`/og/YYYY-MM-DD-<lang>.png`, built with satori and resvg from the day's own file; fonts in `src/assets/fonts/`: Instrument Serif and Inter, both SIL OFL).

Until the first day is published, `/` and `/en/` show a coming-soon page; from the first day on they show the latest digest.

## Stack

- [Astro](https://astro.build) static site, Node LTS (see `.nvmrc`), i18n with Hungarian as the default locale at `/` and English under `/en/`.
- Served by the Cloudflare Worker `daily-token` with static assets, custom domain `token.dendora.hu`.
- Off production (workers.dev, preview URLs) every response carries `X-Robots-Tag: noindex`.
- Brand assets copied from the dendora.hu site: self-hosted Inter and Instrument Serif in `public/fonts/` (both under the SIL Open Font License; Instrument Serif's licence text is `public/fonts/InstrumentSerif-OFL.txt`), the D mark in `src/assets/dendora-d.svg`. The Napi Token favicons (`public/favicon.svg`, `favicon.png`, `apple-touch-icon.png`) are its own mark, not the Dendora D: rebuild them with `node scripts/favicon.mjs`. Share images `public/og-hu.png` and `public/og-en.png` come from `scripts/og-image.sh` (headless Chrome); rerun it after a brand change.

## Develop

```sh
npm ci
npm run dev        # Astro dev server
npm run build      # outputs ./dist
npm run preview    # the built site through the Worker (wrangler dev)
```

## Deploy and previews

Cloudflare Workers Builds builds the repo; nothing runs in GitHub Actions and there are no repo secrets.

- Merge to `main` deploys production (`wrangler deploy`).
- Every other branch gets a preview at `https://<branch>-daily-token.<subdomain>.workers.dev` (`wrangler versions upload`). Cloudflare's GitHub app posts the link on the PR and reports the build as a check, so a failed build is visible before merge.

## Content

Content changes arrive as PRs, one file per day and language:

```
src/content/daily/hu/YYYY-MM-DD.md   # Hungarian (default)
src/content/daily/en/YYYY-MM-DD.md   # English
```

The Hungarian file is the source; the English one carries the same day. The format and the writing rules are in `docs/DAILY.md`; the schema is `src/lib/days.ts` and the build rejects a malformed day.

Tests: `npm test` (Vitest, fixtures in `test/fixtures/`, never in `src/content/`).
x
