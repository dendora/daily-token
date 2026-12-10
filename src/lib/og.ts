import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import satori from "satori";
import { Resvg } from "@resvg/resvg-js";
import { coverSvg, COVER } from "./cover";
import { longDate, type DayData } from "./days";
import logo from "../assets/dendora-d.svg?raw";

export const OG = { width: 1200, height: 630 } as const;

const fontDir = resolve(process.cwd(), "src/assets/fonts");
type Font = { name: string; data: Buffer; weight: 400 | 700; style: "normal" };
let fonts: Promise<Font[]> | undefined;
function loadFonts() {
  fonts ??= Promise.all([
    readFile(resolve(fontDir, "InstrumentSerif-Regular.ttf")),
    readFile(resolve(fontDir, "Inter-Regular.ttf")),
    readFile(resolve(fontDir, "Inter-Bold.ttf")),
  ]).then(([serif, regular, bold]): Font[] => [
    { name: "Instrument Serif", data: serif, weight: 400, style: "normal" },
    { name: "Inter", data: regular, weight: 400, style: "normal" },
    { name: "Inter", data: bold, weight: 700, style: "normal" },
  ]);
  return fonts;
}

const dataUri = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;

/** Largest title size that should fit in 3 lines (Instrument Serif is narrow: about 0.45em per character, with slack). */
function titleSize(title: string): number {
  const room = OG.width - 2 * 72;
  const size = [84, 76, 68, 60, 54].find((s) => Math.ceil((title.length * 0.45 * s) / room) <= 3);
  return size ?? 52;
}

export async function ogPng(day: DayData): Promise<Buffer> {
  const name = day.lang === "hu" ? "Dendora · Napi Token" : "Dendora · Daily Token";
  const mark = logo.replace("currentColor", COVER.accent);
  const stripHeight = 130;
  const tree = {
    type: "div",
    props: {
      style: { width: OG.width, height: OG.height, display: "flex", flexDirection: "column", background: COVER.paper, color: "#111827", fontFamily: "Inter" },
      children: [
        {
          type: "div",
          props: {
            style: { display: "flex", flexDirection: "column", flexGrow: 1, padding: "48px 72px 0" },
            children: [
              {
                type: "div",
                props: {
                  style: { display: "flex", alignItems: "center", gap: 14, fontSize: 28, fontWeight: 700 },
                  children: [
                    { type: "img", props: { src: dataUri(mark), width: 36, height: 34 } },
                    { type: "div", props: { children: name } },
                  ],
                },
              },
              { type: "div", props: { style: { marginTop: 28, fontSize: 30, color: "#4b5563" }, children: longDate(day.date, day.lang) } },
              {
                type: "div",
                props: {
                  style: { marginTop: 14, fontFamily: "Instrument Serif", fontSize: titleSize(day.title), lineHeight: 1.05, letterSpacing: -1, lineClamp: 3 },
                  children: day.title,
                },
              },
            ],
          },
        },
        { type: "img", props: { src: dataUri(coverSvg(day, { width: OG.width, height: stripHeight })), width: OG.width, height: stripHeight } },
      ],
    },
  };
  const svg = await satori(tree as never, { ...OG, fonts: await loadFonts() });
  return Buffer.from(new Resvg(svg, { fitTo: { mode: "width", value: OG.width } }).render().asPng());
}
