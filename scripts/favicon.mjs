// Renders the Napi Token favicons from the site's own font: public/favicon.svg,
// public/favicon.png (96 px) and public/apple-touch-icon.png (180 px).
// Run: node scripts/favicon.mjs
import { readFileSync, writeFileSync } from "node:fs";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";

const font = readFileSync(new URL("../src/assets/fonts/InstrumentSerif-Regular.ttf", import.meta.url));
const tile = "#0f766e";
const ink = "#f9fafb";

async function svg(size, radius) {
  return satori(
    {
      type: "div",
      props: {
        style: {
          width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center",
          background: tile, borderRadius: radius, color: ink,
          fontFamily: "Instrument Serif", fontSize: size * 0.84, letterSpacing: -size * 0.03,
          lineHeight: 1, paddingTop: size * 0.06,
        },
        children: "AI",
      },
    },
    { width: size, height: size, fonts: [{ name: "Instrument Serif", data: font, weight: 400, style: "normal" }] },
  );
}

const png = (s, size) => new Resvg(s, { fitTo: { mode: "width", value: size } }).render().asPng();

const icon = await svg(96, 21);
writeFileSync(new URL("../public/favicon.svg", import.meta.url), icon);
writeFileSync(new URL("../public/favicon.png", import.meta.url), png(icon, 96));
writeFileSync(new URL("../public/apple-touch-icon.png", import.meta.url), png(await svg(180, 0), 180));
