// Writes figure.svg beside this script: the operator's pitch-point examples
// in one figure. The reference drawing (TwoThirdsPitchPointExample3.svg, its
// three staves labelled by the operator) on the left; on the right each
// staff of TwoThirdsPitchPointExamples.svg (the ovals turned 45°, 60° and
// 90°), cropped, labelled and set beside the reference staff of its row.
// The originals are read as they are; only Inkscape's editor data is left
// out and their ids are prefixed so the two drawings cannot clash.
//
//   node docs/planning/pitch-point/build-figure.mjs          writes figure.svg
//   node docs/planning/pitch-point/build-figure.mjs --check  exits 1 if figure.svg is not current
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const read = (f) => readFileSync(path.join(here, f), "utf8").replace(/\r\n/g, "\n");

// The inside of an Inkscape SVG, without its editor data, ids prefixed.
function inner(svg, prefix) {
  return svg
    .slice(svg.indexOf(">", svg.indexOf("<svg")) + 1, svg.lastIndexOf("</svg>"))
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<sodipodi:namedview[^>]*\/>/, "")
    .replace(/<sodipodi:namedview[\s\S]*?<\/sodipodi:namedview>/, "")
    .replace(/\s(inkscape|sodipodi):[\w-]+="[^"]*"/g, "")
    .replace(/\sid="([^"]+)"/g, ` id="${prefix}$1"`)
    .replace(/url\(#([^)]+)\)/g, `url(#${prefix}$1)`)
    .replace(/href="#([^"]+)"/g, `href="#${prefix}$1"`)
    .replace(/\n\s*\n/g, "\n")
    .trim();
}

const W = 158;                     // each column's width, in the reference drawing's units (mm)
const M = 8;                       // margin
const GAP = 16;                    // between the columns
const TOP = 22;                    // room for the column headings
const REF = { x: 24, y: 30, w: W, h: 246 };   // the reference drawing's crop
const RIGHT = M + W + GAP;
const fy = (y) => TOP + (y - REF.y);          // a reference-drawing y in the figure

// Each row: the reference staff's label baseline and middle, and the
// angled staff's crop in TwoThirdsPitchPointExamples.svg's units.
const ROWS = [
  { base: 41.5, mid: 73, crop: [1, 34.6, 117, 21.2], label: "3 - 48, ovals at 45°, 2/3 pitch point" },
  { base: 129.3, mid: 161, crop: [1, 73.8, 117, 25.1], label: "3 - 3579, ovals at 60°, 2/3 pitch point" },
  { base: 219.3, mid: 251, crop: [1, 118.4, 117, 24.9], label: "3 - 3579, ovals at 90°, 2/3 pitch point" },
];
const k = W / 117;
const n = (v) => +v.toFixed(3);
const label = (x, y, text, size, weight = 400) =>
  `<text x="${n(x)}" y="${n(y)}" text-anchor="middle" font-family="'Times New Roman', Times, serif" font-size="${size}" font-weight="${weight}" fill="#000">${text}</text>`;

const height = fy(REF.y + REF.h) + M;
const width = RIGHT + W + M;
const out = [
  `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${width} ${n(height)}" width="${width * 4}" height="${n(height * 4)}" color="#000">`,
  `<!-- Written by build-figure.mjs from the operator's examples beside it. Do not edit by hand. -->`,
  `<rect width="100%" height="100%" fill="#fff"/>`,
  label(M + W / 2, 12, "The reference drawing", 7, 700),
  label(RIGHT + W / 2, 12, "The ovals turned", 7, 700),
  `<svg x="${M}" y="${TOP}" width="${REF.w}" height="${REF.h}" viewBox="${REF.x} ${REF.y} ${REF.w} ${REF.h}">`,
  inner(read("TwoThirdsPitchPointExample3.svg"), "ref-"),
  `</svg>`,
  `<defs><g id="ovals">`,
  inner(read("TwoThirdsPitchPointExamples.svg"), "ovals-"),
  `</g></defs>`,
  ...ROWS.flatMap(({ base, mid, crop: [cx, cy, cw, ch], label: text }) => [
    label(RIGHT + W / 2, fy(base), text, 8.467),
    `<svg x="${RIGHT}" y="${n(fy(mid) - (ch * k) / 2)}" width="${W}" height="${n(ch * k)}" viewBox="${cx} ${cy} ${cw} ${ch}"><use href="#ovals" xlink:href="#ovals"/></svg>`,
  ]),
  `</svg>`,
  "",
].join("\n");

const file = path.join(here, "figure.svg");
if (process.argv.includes("--check")) {
  let current = "";
  try { current = readFileSync(file, "utf8").replace(/\r\n/g, "\n"); } catch {}
  if (current !== out) {
    console.error("figure.svg is not current: run node docs/planning/pitch-point/build-figure.mjs");
    process.exit(1);
  }
} else {
  writeFileSync(file, out);
}
