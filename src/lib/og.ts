import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { fieldSize, fieldSvg } from "./cover";
import { longDate, type DayData } from "./days";
import { counterLabel } from "./tokens";
import { typo, WORD_JOINER } from "./typo";

export const OG = { width: 1200, height: 630 } as const;
/** Dark theme tokens, as in the site's CSS. */
export const DARK = { bg: "#0a0b0d", ink: "#e7e9ec", soft: "#9aa1ab", accent: "#2dd4bf" } as const;

const fontDir = resolve(process.cwd(), "src/assets/fonts");
type Font = { name: string; data: Buffer; weight: 400 | 700; style: "normal" };
let fonts: Promise<Font[]> | undefined;
function loadFonts() {
  fonts ??= Promise.all([
    readFile(resolve(fontDir, "Geist-Regular.ttf")),
    readFile(resolve(fontDir, "Geist-Bold.ttf")),
    readFile(resolve(fontDir, "GeistMono-Regular.ttf")),
  ]).then(([regular, bold, mono]): Font[] => [
    { name: "Geist", data: regular, weight: 400, style: "normal" },
    { name: "Geist", data: bold, weight: 700, style: "normal" },
    { name: "Geist Mono", data: mono, weight: 400, style: "normal" },
  ]);
  return fonts;
}

const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

/** Largest title size that should fit in 3 lines (Geist Bold: about 0.54em per character with -0.03em tracking, with slack). */
function titleSize(title: string): number {
  const room = OG.width - 2 * 72;
  const size = [88, 80, 72, 64, 58].find((s) => Math.ceil((title.length * 0.54 * s) / room) <= 3);
  return size ?? 54;
}

/** The T tile: the favicon, drawn with the same font. */
export const tile = (size: number) => ({
  type: "div",
  props: {
    style: {
      width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center",
      background: DARK.accent, borderRadius: size * 0.22, color: DARK.bg,
      fontFamily: "Geist", fontWeight: 700, fontSize: size * 0.72, lineHeight: 1,
    },
    children: "T",
  },
});

const strip = { cols: 100, rowsPerItem: 1, cell: 10, gap: 2 } as const;

export async function ogPng(day: DayData): Promise<Buffer> {
  const name = day.lang === "hu" ? "Napi Token" : "Daily Token";
  const field = fieldSvg(day, { ...strip, colors: { lit: DARK.accent, grid: DARK.accent } });
  const size = fieldSize(day, strip);
  const tree = {
    type: "div",
    props: {
      style: { width: OG.width, height: OG.height, display: "flex", flexDirection: "column", background: DARK.bg, color: DARK.ink, fontFamily: "Geist" },
      children: [
        {
          type: "div",
          props: {
            style: { display: "flex", flexDirection: "column", flexGrow: 1, padding: "52px 72px 0" },
            children: [
              {
                type: "div",
                props: {
                  style: { display: "flex", alignItems: "center", gap: 16, fontSize: 30, fontWeight: 700, letterSpacing: -0.6 },
                  children: [tile(44), { type: "div", props: { children: name } }],
                },
              },
              {
                type: "div",
                props: {
                  style: { marginTop: 36, fontFamily: "Geist Mono", fontSize: 24, color: DARK.soft },
                  children: `${longDate(day.date, day.lang)} · ${counterLabel(day, day.lang)}`,
                },
              },
              {
                type: "div",
                props: {
                  style: { marginTop: 18, fontWeight: 700, fontSize: titleSize(day.title), lineHeight: 1.05, letterSpacing: -titleSize(day.title) * 0.03, lineClamp: 3 },
                  children: typo(day.title, day.lang).replaceAll(WORD_JOINER, ""),
                },
              },
            ],
          },
        },
        { type: "div", props: { style: { display: "flex", paddingBottom: 0 }, children: [{ type: "img", props: { src: dataUri(field), width: size.width, height: size.height } }] } },
      ],
    },
  };
  const svg = await satori(tree as never, { ...OG, fonts: await loadFonts() });
  return Buffer.from(new Resvg(svg, { fitTo: { mode: "width", value: OG.width } }).render().asPng());
}
