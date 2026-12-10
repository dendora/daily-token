// Renders the Napi Token favicons from the site's own font: a "T" in Geist Bold
// on an accent tile. Writes public/favicon.svg, public/favicon.png (96 px) and
// public/apple-touch-icon.png (180 px, square).
// Run: node scripts/favicon.mjs
import { readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

const font = readFileSync(new URL("../src/assets/fonts/Geist-Bold.ttf", import.meta.url));
const tile = "#2dd4bf";
const ink = "#0a0b0d";

async function svg(size, radius) {
  return satori(
    {
      type: "div",
      props: {
        style: {
          width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center",
          background: tile, borderRadius: radius, color: ink,
          fontFamily: "Geist", fontWeight: 700, fontSize: size * 0.74, lineHeight: 1,
        },
        children: "T",
      },
    },
    { width: size, height: size, fonts: [{ name: "Geist", data: font, weight: 700, style: "normal" }] },
  );
}

const png = (s, size) => new Resvg(s, { fitTo: { mode: "width", value: size } }).render().asPng();

const icon = await svg(96, 21);
writeFileSync(new URL("../public/favicon.svg", import.meta.url), icon);
writeFileSync(new URL("../public/favicon.png", import.meta.url), png(icon, 96));
writeFileSync(new URL("../public/apple-touch-icon.png", import.meta.url), png(await svg(180, 0), 180));
