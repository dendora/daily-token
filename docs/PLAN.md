# Plan: daily site and Grok brief

Status: draft for review. Author: planning session (Opus). Builder: a cheaper model, one PR per part.

## Flow

1. We develop the site here, in PRs, as today.
2. Every weekday morning Grok writes `src/content/daily/hu/YYYY-MM-DD.md` and `src/content/daily/en/YYYY-MM-DD.md`, and opens a PR from branch `daily/YYYY-MM-DD`.
3. Workers Builds builds the branch; Cloudflare's app posts the preview link (`https://daily-yyyy-mm-dd-daily-token.speier.workers.dev`) on the PR.
4. The user reads the preview and merges, which deploys production. Grok never merges and never pushes to `main`.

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
- Masthead: D mark + "Dendora", "Napi Token"/"Daily Token" wordmark in Instrument Serif (smaller than on the coming-soon page, still the largest thing), language switch.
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

## Part B: Grok's brief (same PR as A)

Grok has GitHub access and runs on its own schedule, so there is no editor code. The repo only holds the brief it follows: `docs/DAILY.md`, short and plain:

- Every weekday morning (Monday to Friday, Budapest time): open a PR from branch `daily/YYYY-MM-DD` with exactly two files, `src/content/daily/hu/YYYY-MM-DD.md` and `src/content/daily/en/YYYY-MM-DD.md`, in the frontmatter format above (copy of the schema plus one example).
- Content: global AI news, plus Hungarian AI news when there is something worth reading, from the last 24 hours (Monday covers the weekend), 3–8 items, each with at least one source link you actually opened, primary sources first. Neutral tone, no hype, no speculation. Hungarian is the source text, English says the same. Hungarian „…” quotes.
- Don't repeat stories from the last 7 days' files.
- Never merge, never push to `main`, never touch other files.

The site build is the gate: a malformed day fails the Workers Builds check on the PR.

## First issue

After the site PR is merged, Grok's first run opens a normal daily PR. The user reviews its preview like any other day. Nothing is published before that.

## Decisions

- Weekdays only (2026-12-09; easy to change in `docs/DAILY.md`).
- Global AI news in both languages, Hungarian items too when interesting.
- Every daily PR waits for the user's review and merge.

## Part C: design pass (2026-12-09)

Goal: the day page stops looking like a plain document, without inventing data or adding stock imagery. Everything below is generated from the day's own file at build time; nobody makes images by hand.

### Day cover ("napi jel")

- `src/lib/cover.ts`: pure function `coverSvg(day, { width, height })` returning an SVG string. Deterministic: seeded by the date (same day, same picture; different days differ).
- One smooth horizontal wave per item, stacked top to bottom; each wave's frequency and phase come from a hash of that item's first source domain plus the date, amplitude from the item body length. Paper-coloured strokes (`#f9fafb`, varying opacity 0.35–1) on a flat accent band `#0f766e`. No text inside, `aria-hidden`.
- On the page: a full-bleed band (edge to edge, ~40vh desktop, ~28vh phone) between the masthead and the day's title. One motion: the waves draw in once on load (stroke-dashoffset, ~1.2 s, slight stagger), none under `prefers-reduced-motion`.
- Archive and the home "previous days" list show the same cover as a small thumbnail (~120×48) next to each day.

### Day layout

- Masthead as now. Under the cover: long date, the day's title in Instrument Serif (display size, max 3 lines at 360 px), summary.
- Desktop (≥ 1024 px): two columns. Left a sticky rail (~16rem) with the date and the list of item titles linking to `#hir-1…` / `#item-1…`; right the items (max 40rem). Phone: no rail; items follow the summary.
- First item is the lead: its title one step larger (Instrument Serif); the rest keep the current h2 style. No cards, no icons, no numbering badges.
- Source links show the name as now.

### Per-day share image

- `/og/YYYY-MM-DD-hu.png` and `/og/YYYY-MM-DD-en.png` (1200×630), built at build time with `satori` + `@resvg/resvg-js` in an Astro endpoint. Layout: D mark + "Dendora · Napi Token" small at top, long date, the day's title in Instrument Serif (max 3 lines, shrink to fit), the cover as a strip along the bottom (embedded as an SVG data URI).
- Fonts for satori must be TTF/OTF: commit `src/assets/fonts/InstrumentSerif-Regular.ttf` (from the google/fonts repo, OFL) and `Inter-Regular.ttf`/`Inter-Bold.ttf` (copy from the dendora.hu repo `public/fonts/`).
- Day pages use it as `og:image`; other pages keep `/og-hu.png` / `/og-en.png`.

### Must not change

- With zero days the home pages stay identical to the coming-soon page.
- Schema, routes, RSS, sitemap, hreflang, the AI note in the footer.

### Acceptance

- Build, tests (new: `cover.ts` is deterministic and differs per date; OG endpoint returns a 1200×630 PNG), dry-run deploy pass.
- Screenshots 360 px and 1440 px, hu and en, of the home and a day page, using the real day files from branch `daily/2026-12-09` copied in locally and not committed. One OG image per language viewed. No horizontal scroll, WCAG AA, visible focus, reduced motion respected.
