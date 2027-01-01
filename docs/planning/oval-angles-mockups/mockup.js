/**
 * mockup.js — the ovals at five angles (session 84), for the operator to
 * confirm before they are built in.
 *
 * Two parts, as the operator asked after the first, larger sheet:
 *
 * 1. The ovals' SVGs drawn large, each with its stem rects, on a semitone
 *    grid: the ten of cnb/assets/shapes/ovals/ (written by build-ovals.mjs
 *    there), and the built-in ellipse-45deg (axes 5 : 3), which the operator
 *    compared with the 1.42 : 1 oval at 45° and kept beside it.
 * 2. Each oval with the Configurator's own cards (CNBCollection), one
 *    chromatic octave of octave chords, crotchets, solid and hollow by turns
 *    (the chords below the staff's middle take their stems up, the rest
 *    down), with each staff's Automatic ledgers: on 3-6-9 at 4 semitones
 *    tall, its pitch in its middle; on 4-8 and 3-5-7-9 at 3 tall, its pitch
 *    2/3 of the way up (the shape's reference point, set as a designer sets
 *    it in the notehead panel).
 *
 * Each shape is read from its SVG's text by the SVG importer, as an imported
 * file is. The case configs are exported for
 * cnb/tests/oval-angles-mockup-tests.js; the page draws only in a browser.
 */
import { CNBConfig } from "../../../cnb/src/cnb-config.js";
import { CNBCollection } from "../../../cnb/src/cnb-collection.js";
import { CNBStaffRuleEditor } from "../../../cnb/ui/staff-rule-editor.js";
import { CNBSvgImporter } from "../../../cnb/ui/svg-importer.js";
import { CNBBuiltinShapes } from "../../../cnb/ui/builtin-shapes.js";

/** The ovals, in the order the page draws them. */
export const OVALS = [
  { name: "ellipse-20deg", angle: 20, stems: "middle" },
  { name: "ellipse-25deg", angle: 25, stems: "middle" },
  { name: "ellipse-30deg", angle: 30, stems: "middle" },
  { name: "ellipse-45deg", angle: 45, stems: "middle", source: "builtin" },
  { name: "ellipse-45deg-1p42", angle: 45, stems: "middle" },
  { name: "ellipse-60deg", angle: 60, stems: "middle" },
  { name: "ellipse-20deg-side", angle: 20, stems: "sides" },
  { name: "ellipse-25deg-side", angle: 25, stems: "sides" },
  { name: "ellipse-30deg-side", angle: 30, stems: "sides" },
  { name: "ellipse-45deg-side", angle: 45, stems: "sides" },
  { name: "ellipse-60deg-side", angle: 60, stems: "sides" },
];

export const STAVES = {
  "48": { name: "4-8", semitonePattern: [4, 8], midpoint: 12, semitonesPerStaffSpace: 4 },
  "369": { name: "3-6-9", semitonePattern: [3, 6, 9], midpoint: 12, semitonesPerStaffSpace: 3 },
  "3579": { name: "3-5-7-9", semitonePattern: [3, 5, 7, 9], midpoint: 12, semitonesPerStaffSpace: 2 },
};

/** The staffs each oval is drawn on, its height there and where its pitch sits (a share of the way up). */
export const CASES = [
  { staff: "369", height: 4, pitchPoint: 1 / 2 },
  { staff: "48", height: 3, pitchPoint: 2 / 3 },
  { staff: "3579", height: 3, pitchPoint: 2 / 3 },
];

/** The stem's thickness in staff spaces, as the engine draws it (CNBStem). */
const STEM = 0.13;
/** How far the stem rects reach from the head, in SVG units (build-ovals.mjs). */
const STEM_LENGTH = 350;

/**
 * An oval's shape from its SVG's text, as the SVG importer reads an
 * imported file; `parser` is a DOMParser (Node passes a stand-in).
 */
export function readOval(name, svgText, parser) {
  const { shape, error } = CNBSvgImporter.parseSvgText(svgText, name + ".svg", parser ? { parser } : {});
  if (error) throw new Error(`${name}.svg: ${error}`);
  return shape;
}

/**
 * The shape with its reference point (Y down, native units) put where a
 * pitch `pitchPoint` of the way up the head sits; none in the middle.
 */
export function withPitchPoint(shape, pitchPoint) {
  const copy = JSON.parse(JSON.stringify(shape));
  delete copy.reference;
  const y = -(pitchPoint - 1 / 2) * copy.naturalHeight;
  if (Math.abs(y) > 1e-9) copy.reference = { x: 0, y };
  return copy;
}

/**
 * A notation of one oval, `height` semitones tall in its own proportions,
 * its pitch `pitchPoint` of the way up, black, solid on C, D, E, F♯, G♯
 * and A♯ and hollow between, on the staff named, with its Automatic ledgers.
 */
export function caseConfig({ name, shape, staff, height, pitchPoint = 1 / 2 }) {
  const config = CNBConfig.createDefault();
  const s = STAVES[staff];
  config.shapes = { [name]: withPitchPoint(shape, pitchPoint) };
  config.staff = { semitonePattern: s.semitonePattern, midpoint: s.midpoint, semitonesPerStaffSpace: s.semitonesPerStaffSpace };
  config.ledgers = { templates: CNBStaffRuleEditor.automaticTemplates(s.semitonePattern), proximityRule: true };
  const width = height * shape.naturalWidth / shape.naturalHeight;
  config.noteheadRules = [
    { name: `Default (${name}, solid)`, priority: 0,
      match: { pitchClasses: "all", durations: "all", keys: "all" },
      apply: { shape: name, hollow: false, color: null, offKeyMark: false, heightSemis: height, widthSemis: width } },
    { name: "Every other pitch is hollow", priority: 1,
      match: { pitchClasses: [1, 3, 5, 7, 9, 11], durations: "all", keys: "all" },
      apply: { hollow: true } },
  ];
  config.meta = { ...config.meta, configName: `${name}, ${height} tall, ${s.name}`,
    fileSuffix: `-${name}-${height}-${staff}`, notationLabel: `${name}, ${height} tall, ${s.name}`,
    description: "Session 84 mock-up of a built-in oval; not a fixture." };
  return config;
}

const fmt = (n, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toFixed(d);

/**
 * How far a side stem's outer edge lands from the head's side, in
 * semitones, at `height` on a staff of `sps` semitones a staff space
 * (positive: outside). The anchor is the stem's centre, so the edge is half
 * the stem outward of it; the anchors are placed for 3 semitones a staff
 * space at 4 tall.
 */
export function sideOffset(shape, height, sps) {
  const scale = height / shape.semitoneHeight;
  const units = shape.naturalHeight / shape.semitoneHeight;
  const half = shape.naturalWidth / 2 / units * scale;
  const anchor = shape.anchors.crotchetUp.x / units * scale;
  return anchor + STEM / 2 * sps - half;
}

/** The title of an oval: its name, angle, stems, axes and width ÷ height. */
export function describe(oval, shape) {
  const stems = oval.stems === "sides" ? "stems on its sides" : "stems through the middle";
  const axes = oval.source === "builtin" ? "5 : 3 (built in already, unchanged)" : "1.42 : 1";
  return `${oval.name}: turned ${oval.angle}°, ${stems}; axes ${axes}; width ÷ height ${fmt(shape.naturalWidth / shape.naturalHeight)}.`;
}

/** The caption of one staff case. */
export function caseNote(oval, shape, { staff, height, pitchPoint }) {
  const s = STAVES[staff];
  const width = height * shape.naturalWidth / shape.naturalHeight;
  let text = `${s.name}, ${height} semitones tall, pitch ${pitchPoint === 1 / 2 ? "in the middle" : "2/3 of the way up"}: `
    + `${fmt(width / s.semitonesPerStaffSpace)} staff spaces wide`;
  if (oval.stems === "sides") {
    const off = sideOffset(shape, height, s.semitonesPerStaffSpace);
    text += `; stem edge ${Math.abs(off) < 0.005 ? "on the side" : `${fmt(Math.abs(off))} semitones ${off > 0 ? "outside" : "inside"} the side`}`;
  }
  return text + ".";
}

// ── The page ─────────────────────────────────────────────────────────────

const NS = "http://www.w3.org/2000/svg";

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

function svgEl(tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  return e;
}

/** An oval's SVG drawn large: its stem rects, its head and hole, on a grid a line each semitone. */
function drawing(oval, shape) {
  const cell = el("div", "drawing");
  const units = shape.naturalHeight / shape.semitoneHeight;
  const stem = STEM * 3 * units;                 // the rects' width, 3 semitones a staff space
  const halfW = Math.max(shape.naturalWidth / 2, 270), top = 200 + STEM_LENGTH;
  const svg = svgEl("svg", { viewBox: `${-halfW} ${-top} ${2 * halfW} ${2 * top}`, width: 2 * halfW * 0.4, height: 2 * top * 0.4 });
  for (let y = -500; y <= 500; y += units) {
    svg.appendChild(svgEl("line", { x1: -halfW, x2: halfW, y1: y, y2: y, stroke: y === 0 ? "#c9a227" : "#e2e0da", "stroke-width": 2 }));
  }
  const a = shape.anchors;
  svg.appendChild(svgEl("rect", { x: a.crotchetUp.x - stem / 2, y: a.crotchetUp.y - STEM_LENGTH, width: stem, height: STEM_LENGTH, fill: "#ff00ff" }));
  svg.appendChild(svgEl("rect", { x: a.crotchetDown.x - stem / 2, y: a.crotchetDown.y, width: stem, height: STEM_LENGTH, fill: "#00c8c8" }));
  svg.appendChild(svgEl("path", { d: shape.svgPath, fill: "#000000" }));
  svg.appendChild(svgEl("path", { d: shape.svgHollowPath, fill: "#ffffff" }));
  cell.appendChild(svg);
  cell.appendChild(el("div", "caption", describe(oval, shape)));
  return cell;
}

async function draw() {
  const shapes = {};
  for (const oval of OVALS) {
    shapes[oval.name] = oval.source === "builtin"
      ? CNBBuiltinShapes.get(oval.name)
      : readOval(oval.name, await (await fetch(`../../../cnb/assets/shapes/ovals/${oval.name}.svg`)).text());
  }
  const svgs = document.getElementById("svgs-grid");
  for (const oval of OVALS) svgs.appendChild(drawing(oval, shapes[oval.name]));

  const root = document.getElementById("staff-cases");
  for (const oval of OVALS) {
    const shape = shapes[oval.name];
    const card = el("section", "notation");
    card.id = oval.name;
    card.appendChild(el("h3", null, describe(oval, shape)));
    const row = el("div", "variants");
    for (const c of CASES) {
      const cell = el("div", "variant");
      cell.appendChild(el("div", "caption", caseNote(oval, shape, c)));
      const config = caseConfig({ name: oval.name, shape, ...c });
      config.display.pxPerSemi = 6;
      CNBCollection.render(cell, config, { durations: ["crotchet"] });
      row.appendChild(cell);
    }
    card.appendChild(row);
    root.appendChild(card);
  }
  document.body.dataset.ready = "true";
}

if (typeof document !== "undefined") draw();
