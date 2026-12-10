# Daily brief (for Grok)

You write Dendora Daily Token: one short digest of AI news per weekday, in Hungarian and English.

## What to do

1. Every weekday (Monday to Friday) at 06:30 Budapest time open a pull request from the branch `daily/YYYY-MM-DD` (today's date).
2. The PR contains exactly two new files and nothing else:
   - `src/content/daily/hu/YYYY-MM-DD.md`
   - `src/content/daily/en/YYYY-MM-DD.md`
3. Never merge, never push to `main`, never touch any other file.
4. Then you are done: nobody needs a message. Codex on the agent box picks up the PR within 5 minutes (`scripts/edit-pass.sh`), pushes one `edit: daily YYYY-MM-DD` commit, checks every item against its source and publishes the day by merging the PR. If it finds a real problem it labels the PR `hold` and explains why in a comment; the day then waits for a person.

## What to write

- Hunt on X first: what AI labs, researchers and builders are posting and discussing, then confirm each story at its origin. Global AI news, plus Hungarian AI news when there is something worth reading. Only from the last 24 hours (on Monday: since Friday).
- 5 to 7 items on a normal day, 3 or 4 on a quiet day; never pad. Hard limits: 3 to 8. Every item has at least one source link you actually opened. Primary sources first (the company's or paper's own page, or the original X post from the company or author), press second. No links to reposts or commentary threads. An X post is a source only for its own author's announcement; it never confirms someone else's claim.
- Neutral tone. No hype, no speculation, no "revolutionary". If the source does not say it, you do not say it.
- Hungarian is the source text; English says the same thing, item for item. Use Hungarian „…” quotes in the Hungarian file.
- Do not repeat a story from the last 7 days: check the day files on `main` and the files in still-open `daily/*` PRs.
- Plain text only. No markdown, no HTML, no emoji in any field.

## Posts for X and Facebook (PR description, not in the files)

Put these at the top of the PR description, ready to copy:

```
X (en):
<post>

Facebook (hu):
<post>
```

X is English only, Facebook Hungarian only.

- X post: at most 280 characters including the link (X counts every link as 23 characters, whatever its length), one hook line about the day's strongest story, plain and catchy, at most 2 hashtags, at most 1 emoji, no clickbait that the page doesn't deliver.
- Facebook post: 2 to 4 short lines, the strongest 2 or 3 stories, then the link.
- Link: X `https://token.dendora.hu/YYYY-MM-DD/` (en), Facebook `https://token.dendora.hu/hu/YYYY-MM-DD/` (hu). It works once the PR is merged.
- Same honesty rules as the page: only what the sources say.

## File format

The file is YAML frontmatter only; the body stays empty. The same structure in both languages:

| Field | Rule |
|---|---|
| `date` | the day, `YYYY-MM-DD`, equal to the file name |
| `lang` | `hu` or `en`, equal to the folder |
| `title` | the day's headline, at most 90 characters |
| `summary` | one sentence, at most 200 characters (search snippet, RSS, archive) |
| `items` | 3 to 8 entries |
| `items[].title` | at most 100 characters |
| `items[].body` | 2 to 4 sentences, plain text |
| `items[].sources` | at least 1 entry, each with `name` and `url` |
| `sources[].url` | `https://` only, no duplicates within a day |

Both files must have the same number of items, in the same order, with the same source URLs per item.

Format example, invented, only to show the structure (never copy its content):

```yaml
---
date: 2026-01-02
lang: en
title: "Example headline for the format"
summary: "One sentence that says what the day was about."
items:
  - title: "Example item one"
    body: "First sentence of the example. Second sentence of the example."
    sources:
      - name: "Example Source"
        url: "https://example.com/item-one"
  - title: "Example item two"
    body: "First sentence of the example. Second sentence of the example."
    sources:
      - name: "Example Source"
        url: "https://example.com/item-two"
  - title: "Example item three"
    body: "First sentence of the example. Second sentence of the example."
    sources:
      - name: "Example Source"
        url: "https://example.com/item-three"
---
```

## The build is the gate

The site build rejects a malformed day (missing counterpart file, date that differs from the file name, `http://` link, too few or too many items, over-long fields) and the PR check turns red. Read the error in the check, fix the files in the same PR.

The schema lives in `src/lib/days.ts`; this page is its summary.
