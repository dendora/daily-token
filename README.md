# Dendora AI Napi

Daily AI news in Hungarian at https://ai.dendora.hu.

## Stack

Astro static site, served by the Cloudflare Worker `ai-daily` (static assets, custom domain `ai.dendora.hu`). Off production (workers.dev, preview URLs) every response carries `X-Robots-Tag: noindex`.

## Develop

```sh
npm ci
npm run dev        # Astro dev server
npm run build      # outputs ./dist
npm run preview    # the built site through the Worker (wrangler dev)
```

## Deploy and previews

- Merge to `main` deploys production (GitHub Actions, `wrangler deploy`).
- Every PR from a branch of this repo gets a preview at `https://pr-<N>-ai-daily.<subdomain>.workers.dev`, posted as one sticky PR comment and updated on each push. A failed build fails the check.
- Repo secrets: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`.

## Content

Content changes arrive as PRs, one file per day: `src/content/daily/YYYY-MM-DD.md`.
