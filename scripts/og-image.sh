#!/usr/bin/env bash
# Renders the share images public/og-hu.png and public/og-en.png (1200x630)
# with headless Chrome and the site's own fonts. Rerun after a brand change.
set -euo pipefail
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
logo=$(sed 's/<svg /<svg class="mark" /' "$root/src/assets/dendora-d.svg")

render() { # lang name tagline
  cat > "$tmp/$1.html" <<HTML
<!doctype html><html lang="$1"><meta charset="utf-8"><style>
@font-face{font-family:Inter;font-weight:100 900;src:url("file://$root/public/fonts/inter-latin.woff2")}
@font-face{font-family:Inter;font-weight:100 900;src:url("file://$root/public/fonts/inter-latin-ext.woff2");unicode-range:U+0100-02BA}
@font-face{font-family:"Instrument Serif";src:url("file://$root/public/fonts/instrument-serif-regular.woff2")}
html,body{margin:0;width:1200px;height:630px;overflow:hidden;background:#f9fafb;color:#111827;font-family:Inter}
body{box-sizing:border-box;padding:64px 72px;display:flex;flex-direction:column;justify-content:space-between}
.brand{display:flex;align-items:center;gap:16px;font-weight:600;font-size:34px;letter-spacing:-.01em}
.mark{width:48px;height:auto}
h1{margin:0 0 0 -6px;font:400 240px/0.9 "Instrument Serif";letter-spacing:-.03em}
p{margin:44px 0 0;color:#0f766e;font-family:"Instrument Serif";font-size:52px;line-height:1.1}
</style><body><div class="brand">$logo Dendora</div><div><h1>$2</h1><p>$3</p></div></body></html>
HTML
  google-chrome --headless=new --no-sandbox --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
    --window-size=1200,630 --virtual-time-budget=3000 --allow-file-access-from-files \
    --screenshot="$root/public/og-$1.png" "file://$tmp/$1.html" 2>/dev/null
}

render hu "Napi Token" "A mesterséges intelligencia hírei, minden hétköznap"
render en "Daily Token" "AI news, every weekday"
