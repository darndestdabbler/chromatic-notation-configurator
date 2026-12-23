/**
 * build-ovals.mjs — draw the built-in ovals at five angles (session 84).
 *
 * One oval, an ellipse with axes 1.42 : 1 (the operator's Oval-4-3579
 * mockup's, docs/planning/oval-4-3579-investigation.md §1), its hole an
 * ellipse at the same angle in ellipse-45deg's proportions to its oval (0.9
 * of the major axis, 0.5 of the minor; cnb/fixtures/45deg.svg), turned 20,
 * 25, 30, 45 and 60 degrees up to the right and scaled so that its drawn box
 * is 4 semitones tall. Each is written as an SVG in music-glyph-toolkit
 * format, beside this script: 100 units a semitone, origin at the oval's
 * centre, the viewBox its box, the notehead and hollow paths with their
 * data-semitone-height and data-lilypond-* attributes (semitones, Y up), and
 * the stem-up and stem-down rects, 0.13 staff spaces wide at 3 semitones a
 * staff space (39 units), whose near ends are the stems' anchors:
 *
 * - ellipse-<angle>deg (20, 25, 30, 60) and ellipse-45deg-1p42: stems
 *   through the middle, as ellipse-45deg's: centred on x 0, the end on the
 *   outline where both of the rect's corners are inside it. The 45° one is
 *   named apart from ellipse-45deg (axes 5 : 3, Oval-4-369's notehead), which
 *   is unchanged; the operator chose to offer both (session 84).
 * - ellipse-<angle>deg-side (20, 25, 30, 45, 60): the up stem's right edge
 *   on the head's right side and the down stem's left edge on its left,
 *   each ending where the outline is widest.
 *
 * Usage:
 *   node cnb/assets/shapes/ovals/build-ovals.mjs           write the SVGs
 *   node cnb/assets/shapes/ovals/build-ovals.mjs --check   exit 1 if out of date
 */

import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";
import { CNBNotehead } from "../../../src/cnb-notehead.js";

const RATIO = 1.42;                       // major ÷ minor axis
const HOLE = { major: 0.9, minor: 0.5 };  // ellipse-45deg's hole, as shares of its oval's axes
const HEIGHT = 400;                       // 4 semitones, 100 units each
const STEM = 39;                          // 0.13 staff spaces at 3 semitones a staff space
const STEM_LENGTH = 350;
const K = 0.5522847498;                   // a quarter ellipse as one cubic Bézier

export const CENTRE_ANGLES = [20, 25, 30, 45, 60];
export const SIDE_ANGLES = [20, 25, 30, 45, 60];

const round = (n, d) => { const v = Math.round(n * 10 ** d) / 10 ** d; return Object.is(v, -0) ? 0 : v; };
const f3 = (n) => String(round(n, 3));
const f4 = (n) => String(round(n, 4));

/** A point of the ellipse (half-axes a, b, major axis `t` radians up to the right) at parameter s, Y down. */
function point(a, b, t, s) {
  return [a * Math.cos(s) * Math.cos(t) + b * Math.sin(s) * Math.sin(t),
          -a * Math.cos(s) * Math.sin(t) + b * Math.sin(s) * Math.cos(t)];
}

function tangent(a, b, t, s) {
  return [-a * Math.sin(s) * Math.cos(t) + b * Math.cos(s) * Math.sin(t),
          a * Math.sin(s) * Math.sin(t) + b * Math.cos(s) * Math.cos(t)];
}

/** The ellipse as four cubic Béziers from s = 0: [start, [c1, c2, end] × 4]. */
function quarters(a, b, t) {
  const start = point(a, b, t, 0);
  const curves = [];
  for (let i = 0; i < 4; i++) {
    const s0 = i * Math.PI / 2, s1 = s0 + Math.PI / 2;
    const p0 = point(a, b, t, s0), p1 = point(a, b, t, s1), d0 = tangent(a, b, t, s0), d1 = tangent(a, b, t, s1);
    curves.push([[p0[0] + K * d0[0], p0[1] + K * d0[1]], [p1[0] - K * d1[0], p1[1] - K * d1[1]], p1]);
  }
  return { start, curves };
}

function svgPath({ start, curves }) {
  const pt = (p) => `${f3(p[0])} ${f3(p[1])}`;
  return `M ${pt(start)} ` + curves.map(c => `C ${c.map(pt).join(" ")}`).join(" ") + " Z";
}

/** The same path in the toolkit's LilyPond units: semitones, Y up. */
function lilypondPath({ start, curves }) {
  const pt = (p) => `${f4(round(p[0], 3) / 100)} ${f4(-round(p[1], 3) / 100)}`;
  const lines = [`    (moveto ${pt(start)})`, ...curves.map(c => `    (curveto ${c.map(pt).join(" ")})`), "    (closepath))"];
  return "'(\n" + lines.join("\n");
}

/** The outline's top (most negative y) over x, on the exact ellipse. */
function topAt(a, b, t, x) {
  const R = Math.hypot(a * Math.cos(t), b * Math.sin(t));
  const phi = Math.atan2(b * Math.sin(t), a * Math.cos(t));
  const d = Math.acos(Math.max(-1, Math.min(1, x / R)));
  return Math.min(point(a, b, t, phi + d)[1], point(a, b, t, phi - d)[1]);
}

/**
 * One oval: its paths, its box and its stem rects.
 * @param {number} angle  degrees, the major axis up to the right
 * @param {boolean} side  stems on the head's sides, else through the middle
 */
export function oval(angle, side) {
  const t = angle * Math.PI / 180;
  // Size the exact ellipse 4 semitones tall, then rescale so the drawn
  // Béziers' box is.
  let b = HEIGHT / 2 / Math.sqrt(RATIO ** 2 * Math.sin(t) ** 2 + Math.cos(t) ** 2);
  const drawnHeight = (bb) => {
    const box = CNBNotehead.box({ svgPath: svgPath(quarters(RATIO * bb, bb, t)) });
    return box.y[1] - box.y[0];
  };
  b *= HEIGHT / drawnHeight(b);
  const a = RATIO * b;
  const outline = quarters(a, b, t);
  const hole = quarters(a * HOLE.major, b * HOLE.minor, t);
  const d = svgPath(outline);
  const box = CNBNotehead.box({ svgPath: d });
  const half = box.x[1];
  let up, down;
  if (side) {
    // The rightmost point of the exact ellipse, where the outline is widest.
    const s0 = Math.atan2(b * Math.sin(t), a * Math.cos(t));
    const y = point(a, b, t, s0)[1];
    up = { x: half - STEM, y: y - STEM_LENGTH };
    down = { x: -half, y: -y };
  } else {
    const y = Math.max(topAt(a, b, t, -STEM / 2), topAt(a, b, t, STEM / 2));
    up = { x: -STEM / 2, y: y - STEM_LENGTH };
    down = { x: -STEM / 2, y: -y };
  }
  return { a, b, d, holeD: svgPath(hole), ly: lilypondPath(outline), holeLy: lilypondPath(hole), box, up, down };
}

/** The file name (without .svg) of an oval. */
export const ovalName = (angle, side) =>
  `ellipse-${angle}deg${side ? "-side" : angle === 45 ? "-1p42" : ""}`;

const attr = (s) => s.replace(/\n/g, "&#10;");

function svg(angle, side) {
  const o = oval(angle, side);
  const w = o.box.x[1] - o.box.x[0], h = o.box.y[1] - o.box.y[0];
  const stems = side
    ? "the up stem's right edge on the head's right side and the down stem's\n       left edge on its left, each ending where the outline is widest"
    : "centred on x 0, each ending on the outline where both of its corners\n       are inside it, as ellipse-45deg's";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${f3(w)}" height="${f3(h)}" viewBox="${f3(o.box.x[0])} ${f3(o.box.y[0])} ${f3(w)} ${f3(h)}">
  <!-- Session 84: a built-in oval, written by build-ovals.mjs beside this
       file; do not edit by hand. music-glyph-toolkit output format, 100 SVG
       units a semitone, origin at the oval's centre, the viewBox its box.
       An ellipse with axes 1.42 : 1, turned ${angle} degrees up to the right
       and scaled to 4 semitones tall; its hole an ellipse at the same angle,
       0.9 of the major axis and 0.5 of the minor, as ellipse-45deg's. Each
       curve is a quarter of the ellipse as one cubic Bezier. The
       data-lilypond-* values are the paths in SEMITONES, Y up. The stem
       rects are 0.13 staff spaces wide at 3 semitones a staff space,
       ${stems}. -->
  <g id="layer1">
    <rect id="stem-down" x="${f3(o.down.x)}" y="${f3(o.down.y)}" width="${STEM}" height="${STEM_LENGTH}" style="fill:#00FFFF;stroke:none"/>
    <rect id="stem-up" x="${f3(o.up.x)}" y="${f3(o.up.y)}" width="${STEM}" height="${STEM_LENGTH}" style="fill:#FF00FF;stroke:none"/>
    <path id="notehead"
          d="${o.d}"
          data-semitone-height="4"
          data-lilypond-notehead="${attr(o.ly)}"
          style="fill:#000000;stroke:none"/>
    <path id="hollow"
          d="${o.holeD}"
          data-lilypond-hollow="${attr(o.holeLy)}"
          style="fill:#FFFFFF;stroke:none"/>
  </g>
</svg>
`;
}

const isMain = process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url;
if (isMain) {
  const here = dirname(fileURLToPath(import.meta.url));
  const check = process.argv.includes("--check");
  const stale = [];
  for (const [angles, side] of [[CENTRE_ANGLES, false], [SIDE_ANGLES, true]]) {
    for (const angle of angles) {
      const file = join(here, ovalName(angle, side) + ".svg");
      const text = svg(angle, side);
      if (check) {
        if (!existsSync(file) || readFileSync(file, "utf8") !== text) stale.push(file);
      } else writeFileSync(file, text);
    }
  }
  if (check && stale.length) {
    console.error("out of date (run build-ovals.mjs without --check):\n" + stale.join("\n"));
    process.exit(1);
  }
}
