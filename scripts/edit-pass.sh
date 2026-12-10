#!/usr/bin/env bash
# Edit pass for daily PRs, run by Codex (GPT) on the agent box.
# For every open PR from a daily/* branch without an "edit:" commit yet:
# Codex edits the two day files and the posts per docs/EDITING.md, the script
# checks that only those files changed and the build passes, then pushes one
# commit, updates the PR description and comments a short summary.
# Safe to rerun: an edited PR is skipped. Model: EDIT_MODEL (default gpt-6.2-sol).
set -euo pipefail
repo=dendora/daily-token
work=$(mktemp -d)
email=$(git config --global user.email)
model=${EDIT_MODEL:-gpt-6.2-sol}
trap 'rm -rf "$work"' EXIT

prs=$(gh pr list -R "$repo" --state open --json number,headRefName \
  -q '.[] | select(.headRefName | startswith("daily/")) | "\(.number) \(.headRefName)"')
[ -z "$prs" ] && { echo "no open daily PR"; exit 0; }

while read -r num branch; do
  if gh api "repos/$repo/pulls/$num/commits" -q '.[].commit.message' | grep -q '^edit: '; then
    echo "PR #$num already edited"; continue
  fi
  date=${branch#daily/}
  dir="$work/$num"
  git clone -q --depth 20 --branch "$branch" "https://github.com/$repo.git" "$dir"
  gh pr view "$num" -R "$repo" --json body -q .body > "$work/body-$num.md"
  cp "$work/body-$num.md" "$dir/PR_BODY.md"
  : > "$dir/EDIT_NOTES.md"

  codex exec -C "$dir" -s workspace-write --ephemeral -m "$model" \
    -o "$work/last-$num.txt" \
    "You are the edit pass for the daily PR of $date. Follow docs/EDITING.md exactly. Edit only src/content/daily/hu/$date.md, src/content/daily/en/$date.md and PR_BODY.md (the PR description with the X and Facebook posts; keep its structure and any HTML comments). Write your short change summary for the PR comment into EDIT_NOTES.md (a few bullets, plus anything you cut for not being in the source). You may open the source URLs to check claims. Do not run git commands and do not touch any other file." \
    > "$work/codex-$num.log" 2>&1 || { echo "PR #$num: codex failed, see log"; tail -20 "$work/codex-$num.log"; continue; }

  cd "$dir"
  changed=$(git status --porcelain | awk '{print $2}' | grep -vxE "PR_BODY.md|EDIT_NOTES.md" || true)
  allowed=$(printf '%s\n' "src/content/daily/hu/$date.md" "src/content/daily/en/$date.md")
  if [ -n "$(comm -23 <(echo "$changed" | sort) <(echo "$allowed" | sort) | grep . || true)" ]; then
    echo "PR #$num: codex touched other files, skipping:"; echo "$changed"; cd - >/dev/null; continue
  fi
  if [ -z "$changed" ]; then echo "PR #$num: no changes"; cd - >/dev/null; continue; fi
  if ! (npm ci --silent && npm run build) > "$work/build-$num.log" 2>&1; then
    echo "PR #$num: build failed after edit, not pushing"; tail -20 "$work/build-$num.log"; cd - >/dev/null; continue
  fi
  git add -- $changed
  git -c user.name="Codex edit pass" -c user.email="$email" commit -q -m "edit: daily $date" -m "Model: $model"
  git push -q origin "HEAD:$branch"
  cmp -s PR_BODY.md "$work/body-$num.md" || gh pr edit "$num" -R "$repo" --body-file PR_BODY.md >/dev/null
  printf '\n\nEdited by Codex, model `%s`.\n' "$model" >> EDIT_NOTES.md
  [ -s EDIT_NOTES.md ] && gh pr comment "$num" -R "$repo" --body-file EDIT_NOTES.md >/dev/null
  echo "PR #$num edited: $(git rev-parse --short HEAD)"
  cd - >/dev/null
done <<< "$prs"
