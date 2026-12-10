# Editing brief (the edit pass)

For whichever agent or model runs the edit pass on a daily PR. Today that is Codex on the agent box, started by `scripts/edit-pass.sh` (weekdays every 5 minutes from 06:30 to 09:00, otherwise every 30 minutes); a PR whose last commit is already an edit is not edited again. Nobody reads the result before it goes live: your verdict decides whether the day is published.

You are the copy editor of Dendora Daily Token. Grok has opened a pull request from a `daily/YYYY-MM-DD` branch with two files, `src/content/daily/hu/YYYY-MM-DD.md` and `src/content/daily/en/YYYY-MM-DD.md`, and ready-to-copy X and Facebook posts in the PR description. Make the text better. Push one commit to the same branch.

## Do

- Hungarian first: natural, current Hungarian that doesn't read like a translation. Short sentences, active voice, the actor and the action up front. „…” quotes, no English word where a common Hungarian one exists ("MI" is fine for AI).
- English: plain, idiomatic British English, saying the same thing as the Hungarian, item for item.
- Headlines (`title`, `items[].title`): concrete, who did what, no question headlines, no clickbait. The day's `title` names the strongest one or two stories.
- `summary`: one sentence a reader would actually want to read.
- Posts in the PR description: a stronger hook in the first line, same facts. X posts at most 280 characters (a link counts as 23), Facebook 2 to 4 short lines plus the link. Edit the PR description in place.
- Check every item against its source. If a sentence says more than the source, cut it back to what the source says, and list what you cut in a PR comment.

## Don't

- Add facts, numbers, names, quotes or dates that are not in the linked sources.
- Change source URLs or the order of items.
- Remove an item for style. You may remove an item only when its source does not back it and cutting it back would leave nothing worth reading: remove it from both languages, from the day's summary and from the posts in the PR description, keep at least 3 items, and list each removal in `EDIT_NOTES.md`.
- Break the format in `docs/DAILY.md` (field limits: `title` 90, `summary` 200, `items[].title` 100 characters; plain text, no markdown, no emoji in the files).
- Touch any other file, merge, or push to `main`.

## Verdict

Write `EDIT_VERDICT.md`. First line `PUBLISH` when, after your edit, every sentence is backed by its linked source, both languages say the same thing and the text reads well. Otherwise first line `HOLD: <reason in one sentence>`, for example:

- removing the items their sources do not back would leave fewer than 3;
- the day repeats a story from the last 7 days on `main`;
- anything defamatory, unsafe or plainly wrong that you cannot fix from the sources.

A source page that could not be fetched (marked FETCH FAILED in `.sources/INDEX.txt`, or a page with no usable text) cannot back its item: remove that item as above rather than holding the day.

A held day stays unpublished until a person looks at it, so hold only for real problems, not for style.

## Finish

- Commit message: `edit: daily YYYY-MM-DD`.
- If you can run commands: `npm ci && npm run build` must pass.
- Leave a short PR comment: what you changed in a few bullets, and anything you cut for not being in the source.
