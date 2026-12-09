# Plan: daily site and Grok editor

Status: draft for review. Author: planning session (Opus). Builder: a cheaper model, one PR per part.

## Flow

1. We develop the site here, in PRs, as today.
2. Every morning a scheduled job (the "editor") asks Grok for the day's AI news, validates the answer, writes `src/content/daily/hu/YYYY-MM-DD.md` and `src/content/daily/en/YYYY-MM-DD.md`, and opens a PR from branch `daily/YYYY-MM-DD`.
3. Workers Builds builds the branch; Cloudflare's app posts the preview link (`https://daily-yyyy-mm-dd-ai-daily.speier.workers.dev`) on the PR.
4. The user reads the preview and merges, which deploys production. The editor never merges and never pushes to `main`.

## Part A: site (PR `site/daily`)

### Content model

`src/content.config.ts`, one collection `daily`, glob loader `daily/{hu,en}/*.md` under `src/content`. Entry id `hu/2026-12-10`.

Frontmatter (zod), everything the page shows is structured so the build rejects a malformed day:

```yaml
date: 2026-12-10          # must equal the file name
lang: hu                  # must equal the folder
title: "…"                # the day's headline, ≤ 90 chars
summary: "…"              # one sentence, ≤ 200 chars; meta description, RSS, archive
items:                    # 3–8
  - title: "…"            # ≤ 100 chars
    body: "…"             # 2–4 sentences, plain text, no markdown
    sources:              # ≥ 1
      - name: "The Verge"
        url: "https://…"  # https only
```

Markdown body: unused (empty). Build-time checks in the collection schema or a small `src/lib/validate-days.ts` run from `astro:build:start`:
- every `hu` day has an `en` day with the same date, same item count and the same source URLs per item, and the reverse;
- source URLs are https and unique within a day.

### Routes

| URL hu | URL en | Page |
|---|---|---|
| `/` | `/en/` | latest day in full; under it the previous 7 days (date + title links); before the first day: the current coming-soon content |
| `/YYYY-MM-DD/` | `/en/YYYY-MM-DD/` | one day |
| `/archivum/` | `/en/archive/` | every day, newest first, grouped by month |
| `/rss.xml` | `/en/rss.xml` | last 30 days, one entry per day (`@astrojs/rss`) |
| `/sitemap-index.xml` | | `@astrojs/sitemap` with i18n hu/en |
| `/404` | | bilingual 404 (both languages on one page, links to both homes) |

Every page links its counterpart with `hreflang` (keep `Placeholder.astro`'s alternates logic, move it to `src/layouts/Base.astro`). Language switch links to the same day in the other language.

### Design

Same family as the coming-soon page (`src/layouts/Placeholder.astro` styles move into `Base.astro`): paper `#f9fafb`, ink `#111827`, ink-soft `#4b5563`, accent `#0f766e`, Instrument Serif display, Inter body. Load `dendora-design` before building.
- Masthead: D mark + "Dendora", "AI Napi"/"AI Daily" wordmark in Instrument Serif (smaller than on the coming-soon page, still the largest thing), language switch.
- Day page: long date in the page language ("2026. december 10., csütörtök" / "Thursday, 10 December 2026", `Intl.DateTimeFormat`, timezone `Europe/Budapest`), the day's title as h1, items as h2 + paragraph + sources line ("Forrás:" / "Source:", source names as links; external links say where they go via the name). No numbering, no cards, no icons. Prose max width ~40rem.
- Previous/next day links at the bottom.
- Hungarian typography: nbsp after one-letter words applied at render by `src/lib/typo.ts` (pure function over plain text fields), unit-tested.
- Footer: "A Dendora projektje" / "A Dendora project" link to https://dendora.hu, plus one line saying the summaries are written by AI from the linked sources and checked by an editor ("Az összefoglalókat mesterséges intelligencia írja a hivatkozott források alapján; megjelenés előtt ember ellenőrzi." / "Summaries are written by AI from the linked sources and reviewed by a person before publishing."). Honest and required since the text is generated.

### Tests (load `dendora-testing`)

Vitest: `typo.ts` cases, the day-pair validator (missing en, mismatched sources, date ≠ file name), date formatting in both languages. Fixtures live in `test/fixtures/`, never in `src/content/`.

### Acceptance

- `npm ci && npm run build && npx vitest run && npx wrangler deploy --dry-run` pass.
- With zero days the home pages look exactly like today's coming-soon page (no regression for production).
- With one real day (see "First issue" below) on a scratch branch: home, day page, archive, RSS and sitemap render in both languages; 360 px and 1440 px screenshots checked; WCAG AA; no horizontal scroll.
- A deliberately broken fixture (missing en file, http source) fails the build with a clear message.

## Part B: editor (PR `editor/grok`)

A separate Worker `ai-daily-editor` in `editor/` (own `package.json`, `wrangler.jsonc`, no routes, `workers_dev: false`). Kept apart from the site Worker so the xAI key and the GitHub token never sit on the public Worker or its preview versions.

### Run

- Cron `0 4 * * *` (UTC; 05:00 Budapest in winter, 06:00 in summer).
- `editor/src/run.ts` holds the whole job using only `fetch`, so the same code runs in the Worker's `scheduled` handler and locally: `npm run editor:once [--date YYYY-MM-DD] [--dry-run]` (Node, secrets from `editor/.dev.vars`, gitignored). `--dry-run` writes the two files to `dist-editor/` instead of opening a PR.
- Date = today in `Europe/Budapest`.

### Steps

1. Stop quietly if branch `daily/<date>` or `src/content/daily/hu/<date>.md` on `main` already exists (rerun-safe).
2. Read the source URLs of the last 7 days from `main` (GitHub contents API) and pass them to Grok as already covered.
3. One call to `POST https://api.x.ai/v1/responses`: model from var `XAI_MODEL` (default `grok-4.7`), tools `web_search` and `x_search` (`from_date` = yesterday), `text.format` = json_schema of the day in both languages (`title_hu/en`, `summary_hu/en`, items with `title_hu/en`, `body_hu/en`, `sources[{name,url}]`). Prompt in `editor/prompt.md` (editable without code changes): last 24 hours only, 3–8 items, neutral tone, no hype words, no speculation, prefer primary sources (company blog, paper, official post), Hungarian with „…” quotes. One retry on 5xx/timeout.
4. Validate with the same zod schema as the site (`src/lib/day-schema.ts`, imported by both). Drop an item whose source URL is not in the response's `citations` (Grok never opened it) or whose GET fails (404/5xx/DNS). A 401/403 (bot blocking) keeps the item and lists it under "check by hand" in the PR body.
5. Fewer than 3 items left, or the API fails twice: open a GitHub issue "Daily <date> failed" with the reason, no PR.
6. Serialize both files with the `yaml` package (deterministic key order), commit them as one commit via the git data API (blob, tree, commit, ref `daily/<date>`), open the PR: title "Napi: <date>", body = hu item titles with sources, the "check by hand" list, model and usage (tokens, searches, X posts fetched) from `usage.server_side_tool_usage_details`. No auto-merge, ever.

### Secrets and setup (one-time)

- `XAI_API_KEY`, `GITHUB_TOKEN` as Worker secrets (`cf-token` + `wrangler secret put` from stdin). The token is a fine-grained PAT the user creates: repo `dendora/ai-daily` only, Contents: write, Pull requests: write, Issues: write; max 1 year expiry, rotation date noted in `editor/README.md`.
- Second Workers Builds connection for `ai-daily-editor`: root `editor/`, deploy on `main`, build watch path `editor/**`. The site's build watch path excludes `editor/**`.
- Needs the Workers Paid plan (scheduled handlers on Free get 10 ms CPU; Paid allows the 15 min wall clock a 1–3 min Grok call needs).

### Cost (xAI list prices, 2026-12)

grok-4.7 $2/M input, $6/M output; web_search $5 per 1k calls; x_search $5 per 1k posts fetched. Expected well under $1 a day; the PR body shows the real usage, so the estimate is checked from day one.

### Tests

Vitest + MSW: Budapest date across DST, rerun stop, citation filter, URL check outcomes, the <3 items issue path, serializer round trip through the site schema, the GitHub call sequence. No live API calls in tests.

### Acceptance

- `npm run editor:once -- --dry-run` against the real API produces two files that pass the site build.
- One real run against the repo opens a correct `daily/<date>` PR, and its preview shows the day.
- Running it again the same day does nothing.

## First issue

After A and B are merged, the editor's first run opens a normal daily PR. The user reviews its preview like any other day. Nothing is published before that.

## Open questions for the user

- Every day including weekends, or weekdays only?
- Publishing time: PR opened around 05:00–06:00 Budapest time?
- Is the Cloudflare account on Workers Paid ($5/month)? The editor needs it.
- xAI: is there an API key with credit, or does one need creating?
- Focus: global AI news only, or also Hungarian/EU items (regulation, local companies) when there are any?
