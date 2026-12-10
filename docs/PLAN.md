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

## Part D: "token stream" revamp (2026-12-10)

Goal: a modern end-of-2026 AI/tech look, approved by the user. Everything visual is still generated from the day's own file; no invented data, no client framework, no Tailwind.

### Theme

- Tokens stay in `Base.astro` global CSS, written with `light-dark()` and `color-scheme: light dark`.
- Dark: bg `#0a0b0d`, surface `#15171a`, ink `#e7e9ec`, ink-soft `#9aa1ab`, accent `#2dd4bf`. Light: bg `#fafaf9`, surface `#f0f0ee`, ink `#0a0b0d`, ink-soft `#52565c`, accent `#0f766e`. Every text/background pair AA (check ink-soft on surface too).
- Follows `prefers-color-scheme`. Header button (Lucide sun/moon inline SVG, `aria-pressed`, label "Sötét téma"/"Dark theme") flips the effective theme and stores `localStorage.theme = "light" | "dark"`. A tiny inline script in `<head>` (before CSS paints) sets `document.documentElement.dataset.theme` from storage, so no flash; `html[data-theme=light|dark]` sets `color-scheme`. Two `theme-color` metas with `media`.

### Type

- Geist (variable woff2, latin + latin-ext from `@fontsource-variable/geist`, copied into `public/fonts/`) for everything; Geist Mono (same source) only for machine details: story numbers `01`, source domains, dates in lists, the counter. Licence text `public/fonts/Geist-OFL.txt`. Preload only the latin Geist file.
- Remove Instrument Serif and Inter (woff2, TTF, licence, preloads, `@font-face`). Satori TTFs in `src/assets/fonts/`: `Geist-Regular.ttf`, `Geist-Bold.ttf`, `GeistMono-Regular.ttf` (static TTFs from github.com/vercel/geist-font `fonts/*/ttf/`; satori can't read variable fonts).
- Scale (about six tokens): display h1 `clamp(2.5rem, 1.25rem + 4.5vw, 5.25rem)` 700, `letter-spacing: -0.045em`, `line-height: 1`; h2 story `1.375rem`/600; lead `1.1875rem`; body `1.0625rem`; small `0.875rem`; mono `0.8125rem`. Nothing under 13px. `text-wrap: balance` on headings, `pretty` on paragraphs, `tabular-nums` on the counter.

### Token stream (signature)

- `src/lib/tokens.ts`: `tokenize(text): string[]` and `countTokens(day): number` using `gpt-tokenizer` (o200k_base, the tokenizer of OpenAI's current models) at build time only. The count is the day's visible text: title + summary + every item title and body (not URLs, not source names). Doc comment says exactly this.
- Day header: long date (as now), then the h1. The h1 holds the full title once for assistive tech (`<span class="visually-hidden">`) plus an `aria-hidden` copy split into real tokens (`<span style="--i:n">` per token, after `typo()`), revealed by CSS only: each token fades in with `animation-delay: calc(var(--i) * 45ms)`, total capped (delay step shrinks for long titles: `step = min(45, 1400 / tokens)` ms, computed at build), then a block caret in accent blinks 3 times and disappears. No JS needed.
- Counter in mono next to/below the h1: `7 hír · 1 243 token` / `7 stories · 1,243 tokens` (`Intl.NumberFormat`, hu grouping uses nbsp).
- `prefers-reduced-motion: reduce`: no animation, no caret, text shown at once.

### Grid field (replaces the wave cover)

- `src/lib/cover.ts` → `fieldSvg(day, { cols, rowsPerItem, cell, gap, colors? })`: one dithered bar per story, top to bottom in story order. A bar's length is the story's token count over the largest story's (min 15% of the row); solid for its first 60%, then it breaks up towards its end. Which tail cells light up, and how bright, is seeded by date + the story's first source domain, so the same day always gives the same picture. Default colors `currentColor` (page sets `color: var(--accent)`), explicit hex for satori. `aria-hidden`; unlit cells are a faint `<pattern>`.
- Page: full-bleed band under the day header, 96 columns from 48rem, 32 on phones (two SVGs, one shown), two rows per story. Load motion: cells appear column by column (`--c` per cell, 12 ms step), once; static under reduced motion.
- Archive/home lists: the same field as a ~120×40 thumbnail.
- Update `test/cover.test.ts` (deterministic, differs per date, lit share follows token count); add `test/tokens.test.ts`.

### Layout

- Masthead: T tile mark (same as favicon) + "Napi Token"/"Daily Token" in Geist 700, links home; right: language switch (Magyar/English, current one marked) and the theme button. The big serif wordmark row goes. Footer: D mark + "A Dendora projektje" link to https://dendora.hu, AI note.
- Day: header (date, h1 stream, summary, counter), grid band, then stories. Story: mono number `01` in accent, h2, body, source chips (mono, `openai.com` from the URL host without `www.`, link to the URL, `title` = source name; surface-coloured pill, accent on hover/focus). First story not styled differently beyond the number.
- Desktop ≥ 64rem: sticky story index on the left (mono numbers + titles, links to `#hir-n`/`#item-n`), stories right, max ~42rem. Phone: `<details>` at the top of the stories, summary `7 hír`/`7 stories` (mono), open shows the same numbered list; collapsed by default. Phone header: date and counter on one mono line above the h1, h1 sized so a 90-character title fits ~5 lines at 360 px.
- Previous/next day pager and "previous days" list as now, restyled; archive grouped by month with mono dates and field thumbs.
- Zero days: coming-soon page in the new style (same copy: name huge in Geist, lead, "Hamarosan indul."), no field (no data). 404 restyled, bilingual as now.

### Brand images

- `scripts/favicon.mjs`: "T" in Geist Bold, `#0a0b0d` on a `#2dd4bf` tile (`rx` ≈ 22%), writes favicon.svg, favicon.png (96), apple-touch-icon.png (180, square).
- `scripts/og-image.sh`: static `og-hu.png`/`og-en.png` in the dark theme: T mark + name, tagline, a decorative grid field (fixed seed, e.g. the literal string "napi-token"), Geist fonts.
- `src/lib/og.ts`: per-day dark card: T mark + "Napi Token"/"Daily Token", long date + counter in Geist Mono, title in Geist Bold (shrink to fit 3 lines), the day's field as the bottom strip.

### Must not change

Schema and validation, routes, archive, RSS, sitemap, hreflang, canonical, 404, AI note in the footer, `typo()` on every content text, the noindex Worker, the zero-day state.

### Acceptance

- `npm ci && npm run build && npx vitest run && npx wrangler deploy --dry-run` pass.
- Screenshots at 360 and 1440, hu and en, light and dark: home, day page, archive; both OG images and the favicon viewed.
- Taste Skill `inspect.mjs` on a production build (`npx wrangler dev` or `astro preview`): no FAIL except `--allow headline-lines,hero-words,eyebrow,mono,numbering,few-pictures,no-footage,still-page`: headlines are the day's news titles (up to 90 characters), the mono date/counter line and story numbers are the approved direction, and a digest has no photos or video by design. No horizontal scroll 320–1920, visible focus on every control, reduced motion static, no theme flash on reload with a stored choice.

## Part F: time machine (2026-12-10)

Goal: reach other days from the top of the page, not only from the footer. Approved by the user.

- `src/components/Timeline.astro`: every published day of the language as a vertical bar, oldest left, newest right, grouped by month (mono month label). Bar height = the day's token count over the largest day's (`countTokens`, min 8%). Each bar is a link to the day; its visible text is the day number, the rest of the long date and the token count are visually hidden so the accessible name contains the visible text. The current day: `aria-current="page"`, full accent; others accent at lower opacity, full on hover/focus.
- Day header (home and day pages): the date in the mono meta line becomes the control `‹ [date ▾] ›`. ‹ › are links to the previous/next day (`rel=prev/next`), shown dimmed and inert when there is none; the date is a `<button popovertarget>` (label "Időgép: másik nap" / "Time machine: pick a day") opening a `popover` panel with the Timeline and a link to the archive. Desktop: panel fixed under the header; phone: bottom sheet. Popover gives light dismiss and Esc for free; works without JS.
- Small inline JS: on open, scroll the strip to the current day; ←/→ go to the previous/next day when focus is not in a form field and no modifier is held; inside the open panel ←/→ move focus between bars.
- Archive page: the same Timeline at the top, above the month lists. Footer archive link stays.
- Touch targets ≥ 44 px; phones wrap the counter under the control row. Reduced motion: no panel animation.
- Acceptance: build, tests (Timeline heights follow tokens, current day marked), screenshots 360/1440 hu/en light/dark with the panel open, keyboard path (Tab to the button, Enter, arrows, Esc returns focus), no horizontal scroll.

## Part G: language swap and "How it works" (2026-12-10)

- English is the default at `/`, Hungarian at `/hu/` (user's call). `worker/redirects.ts` 301s `/en/…` → `/…` and `/archivum/` → `/hu/archivum/`; old Hungarian day URLs now show the English day.
- `/how-it-works/` and `/hu/hogyan-keszul/`: the publishing pipeline as five steps on one line with tokens flowing along it (horizontal from 64rem, vertical on phones, still under reduced motion), plus real counts from the published days. Linked from the footer of content pages. It also serves as the AI-generated-text disclosure now that no person reviews each day.
