#!/usr/bin/env bash
# Renders the share images public/og-hu.png and public/og-en.png (1200x630),
# dark theme, with headless Chrome and the site's own fonts. The decorative grid
# field is the site's fieldSvg() on a fixed made-up day (seed "napi-token").
# Rerun after a brand change.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

(cd "$root" && npx esbuild src/lib/cover.ts --bundle --format=esm --platform=node --outfile="$tmp/cover.mjs" --log-level=error)
field=$(node --input-type=module -e "
import { fieldSvg } from '$tmp/cover.mjs';
const sizes = [400, 250, 320, 120, 200, 60, 300, 160];
const items = sizes.map((n, i) => ({ title: 'T', body: 'word '.repeat(n), sources: [{ name: 's', url: 'https://example.com/' + i }] }));
process.stdout.write(fieldSvg({ date: 'napi-token', items }, { cols: 100, rowsPerItem: 1, cell: 10, gap: 2 }));
")

render() { # lang name tagline
  cat > "$tmp/$1.html" <<HTML
<!doctype html><html lang="$1"><meta charset="utf-8"><style>
@font-face{font-family:Geist;font-weight:100 900;src:url("file://$root/public/fonts/geist-latin-ext-wght-normal.woff2");unicode-range:U+0100-02BA}
@font-face{font-family:Geist;font-weight:100 900;src:url("file://$root/public/fonts/geist-latin-wght-normal.woff2");unicode-range:U+0000-00FF,U+2000-206F}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#0a0b0d;color:#e7e9ec;font-family:Geist}
body{position:relative}
.top{position:absolute;left:72px;top:52px;right:72px}
.brand{display:flex;align-items:center;gap:16px;font-weight:700;font-size:30px;letter-spacing:-.02em}
.tile{display:flex;align-items:center;justify-content:center;width:56px;height:56px;border-radius:22%;background:#2dd4bf;color:#0a0b0d;font-weight:700;font-size:40px;line-height:1}
h1{position:absolute;left:68px;top:150px;margin:0;font-weight:700;font-size:150px;line-height:1;letter-spacing:-.045em}
p{position:absolute;left:72px;top:330px;margin:0;color:#9aa1ab;font-size:40px;line-height:1.2;letter-spacing:-.01em}
.field{position:absolute;left:0;bottom:0;color:#2dd4bf;line-height:0}
.field svg{display:block}
</style><body><div class="top"><div class="brand"><span class="tile">T</span></div></div><h1>$2</h1><p>$3</p><div class="field">$field</div></body></html>
HTML
  google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1200,630 --virtual-time-budget=3000 --allow-file-access-from-files \
    --screenshot="$root/public/og-$1.png" "file://$tmp/$1.html" 2>/dev/null
}

render hu "Napi Token" "A mesterséges intelligencia hírei, minden hétköznap"
render en "Daily Token" "AI news, every weekday"
