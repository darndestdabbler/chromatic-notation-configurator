/**
 * mockup.js — Oval-4-3579: the oval's rotation and proportions (session 83).
 *
 * Draws index.html's cases with the Configurator's own modules: one
 * chromatic octave of octave-chord cards (CNBCollection), the ovals solid and
 * hollow by turns, on the 3-5-7-9 staff (lines ±3, 5, 7 and 9 semitones from
 * the middle, 2 semitones a staff space) and the 3-6-9 staff (±3, 6 and 9, 3
 * a staff space), at the canvas's Medium size (11 px a semitone) and drawn
 * small (5 px), and a few chords in one column on the 3-5-7-9 staff.
 *
 * The oval is computed, not imported: an ellipse with the operator's mockup's
 * proportions (docs/planning/oval-4-3579-mockups/Oval-4-3579-Notation.svg;
 * major to minor axis 1.42, its hole 0.828 of the major axis and 0.515 of the
 * minor, measured from the engraving), turned by an angle and scaled so that
 * its height is the notehead's height in semitones. The stems start on the
 * oval's outline on its vertical centre line. It is a sketch for the
 * operator's decisions, not the build.
 *
 * trialConfig is exported so that engraving.ly can be generated from the
 * same config (see engraving.ly's header); the page draws only in a browser.
 */
import { CNBConfig } from "../../../cnb/src/cnb-config.js";
import { CNBNotehead } from "../../../cnb/src/cnb-notehead.js";
import { CNBCollection } from "../../../cnb/src/cnb-collection.js";
import { CNBGrid } from "../../../cnb/src/cnb-grid.js";
import { CNBStaff } from "../../../cnb/src/cnb-staff.js";
import { CNBLedgerSet } from "../../../cnb/src/cnb-ledger-set.js";
import { CNBStaffRuleEditor } from "../../../cnb/ui/staff-rule-editor.js";
import { CNBBuiltinClefs } from "../../../cnb/ui/builtin-clefs.js";

/** The mockup's oval: major ÷ minor axis, and its hole's axes as shares of the oval's. */
export const MOCKUP_RATIO = 1.42;
const HOLE = { major: 0.828, minor: 0.515 };
const UNITS = 100;            // SVG units a semitone, as the toolkit draws
const K = 0.5522847498;       // a quarter ellipse as one cubic Bézier

export const STAVES = {
  "3579": { name: "3-5-7-9", semitonePattern: [3, 5, 7, 9], midpoint: 12, semitonesPerStaffSpace: 2 },
  "369": { name: "3-6-9", semitonePattern: [3, 6, 9], midpoint: 12, semitonesPerStaffSpace: 3 },
};

/**
 * An ellipse with half-axes a and b, its major axis turned `angle` degrees
 * up to the right, about its centre, as an SVG path (Y down).
 */
function ellipsePath(a, b, angle) {
  const t = angle * Math.PI / 180;
  const u = [Math.cos(t), -Math.sin(t)];   // the major axis, up to the right
  const v = [Math.sin(t), Math.cos(t)];    // the minor axis
  const P = (s) => [a * Math.cos(s) * u[0] + b * Math.sin(s) * v[0], a * Math.cos(s) * u[1] + b * Math.sin(s) * v[1]];
  const D = (s) => [-a * Math.sin(s) * u[0] + b * Math.cos(s) * v[0], -a * Math.sin(s) * u[1] + b * Math.cos(s) * v[1]];
  const f = (n) => (Math.round(n * 1000) / 1000).toString();
  let d = `M ${f(P(0)[0])} ${f(P(0)[1])}`;
  for (let i = 0; i < 4; i++) {
    const s0 = i * Math.PI / 2, s1 = s0 + Math.PI / 2;
    const p0 = P(s0), p1 = P(s1), d0 = D(s0), d1 = D(s1);
    d += ` C ${f(p0[0] + K * d0[0])} ${f(p0[1] + K * d0[1])} ${f(p1[0] - K * d1[0])} ${f(p1[1] - K * d1[1])} ${f(p1[0])} ${f(p1[1])}`;
  }
  return `${d} Z`;
}

/**
 * The oval's geometry in semitones: for a head `height` tall, axis ratio
 * `ratio`, turned `angle` degrees. width and height are its box; step is the
 * least distance two heads in one column can be apart without touching (the
 * vertical chord through its centre: two copies of a centrally symmetric
 * shape touch when one is moved by the shape's own diameter in that
 * direction); area is its ink.
 */
export function ovalGeometry({ angle, ratio = MOCKUP_RATIO, height = 4 }) {
  const t = angle * Math.PI / 180, s2 = Math.sin(t) ** 2, c2 = Math.cos(t) ** 2;
  const b = height / (2 * Math.sqrt(ratio * ratio * s2 + c2));
  const a = ratio * b;
  const width = 2 * Math.sqrt(a * a * c2 + b * b * s2);
  const step = 2 * a * b / Math.sqrt(b * b * s2 + a * a * c2);
  return { a, b, height, width, step, area: Math.PI * a * b };
}

/** The oval as a config shape, `height` semitones tall. */
export function ovalShape({ angle, ratio = MOCKUP_RATIO, height = 4 }) {
  const g = ovalGeometry({ angle, ratio, height });
  const a = g.a * UNITS, b = g.b * UNITS;
  const shape = {
    displayName: `Oval ${angle}°`,
    svgPath: ellipsePath(a, b, angle),
    svgHollowPath: ellipsePath(a * HOLE.major, b * HOLE.minor, angle),
    lilypondPath: null,
    lilypondHollowPath: null,
    lilypondAnchors: null,
  };
  const box = CNBNotehead.box(shape);
  shape.naturalHeight = box.y[1] - box.y[0];
  shape.naturalWidth = box.x[1] - box.x[0];
  shape.semitoneHeight = shape.naturalHeight / UNITS;
  const top = g.step / 2 * UNITS;   // the outline on the vertical centre line
  shape.anchors = {
    crotchetUp: { x: 0, y: -top }, crotchetDown: { x: 0, y: top },
    minimUp: { x: 0, y: -top }, minimDown: { x: 0, y: top },
  };
  return shape;
}

/**
 * A notation of ovals, solid on C, D, E, F♯, G♯ and A♯ and hollow between,
 * black, on the staff named, with its automatic ledgers and the dozenal clef.
 */
export function trialConfig({ angle, ratio = MOCKUP_RATIO, height = 4, staff = "3579" }) {
  const config = CNBConfig.createDefault();
  const s = STAVES[staff];
  config.shapes = { oval: ovalShape({ angle, ratio, height }) };
  config.staff = { semitonePattern: s.semitonePattern, midpoint: s.midpoint, semitonesPerStaffSpace: s.semitonesPerStaffSpace };
  config.ledgers = { templates: CNBStaffRuleEditor.automaticTemplates(s.semitonePattern), proximityRule: true };
  config.noteheadRules = [
    { name: "Default (oval, solid)", priority: 0,
      match: { pitchClasses: "all", durations: "all", keys: "all" },
      apply: { shape: "oval", hollow: false, color: null, offKeyMark: false } },
    { name: "Every other pitch is hollow", priority: 1,
      match: { pitchClasses: [1, 3, 5, 7, 9, 11], durations: "all", keys: "all" },
      apply: { hollow: true } },
  ];
  config.clef = { enabled: true, active: "dozenal",
    glyphs: { dozenal: CNBBuiltinClefs.definition(config, "dozenal") }, gutter: { paddingH: 12 } };
  const name = `Oval-${height}-${s.name.replace(/-/g, "")} trial, ${angle}°`;
  config.meta = { ...config.meta, configName: name, fileSuffix: `-Oval-${height}-${staff}-trial`,
    notationLabel: name,
    notationFootnote: `*${name}: ${height}-semitone ovals turned ${angle}°; staff lines at +/- ${s.semitonePattern.map(p => 12 - p).reverse().join(", ")} semitones`,
    description: "Session 83 trial notation for the Oval-4-3579 investigation; not a fixture." };
  return config;
}

/** The cases the page draws. */
export const VARIANTS = [
  { id: "a34", angle: 34, title: "34°, LilyPond's own tilt", note: "LilyPond's quarter notehead leans about 31–34° (Feta, feta-noteheads.mf), the angle a reader knows from conventional music." },
  { id: "a45", angle: 45, title: "45°, the mockup's first system", note: "The angle at which, for a head of a given height, two heads in one column can come closest: the stacking angle." },
  { id: "a60", angle: 60, title: "60°, the mockup's second system", note: "" },
  { id: "a90", angle: 90, title: "90°, the mockup's third system", note: "Upright: the head is as narrow as this oval gets at this height." },
  { id: "a45thin", angle: 45, ratio: 2.3, title: "45°, a slimmer oval (axes 2.3 : 1)", note: "At 45° every oval is as wide as it is tall; a slimmer one lets a minor third (3 semitones) stack in one column at 4 semitones tall." },
  { id: "a45h3", angle: 45, height: 3, title: "45°, 3 semitones tall, as the mockup is drawn", note: "The mockup's heads measure 3 semitones (1.5 staff spaces), not 4." },
];

const fmt = (n, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toFixed(d);

/** The numbers under a variant's title. */
export function describe(v) {
  const g = ovalGeometry(v);
  const ref = ovalGeometry({ angle: 45, height: v.height ?? 4 });
  const stacks = (k) => g.step < k - 1e-9 ? "stacks" : Math.abs(g.step - k) < 0.02 ? "just touches" : "does not stack";
  return `${fmt(g.height, 1)} semitones tall, ${fmt(g.width)} wide (${fmt(g.width / 2)} staff spaces on 3-5-7-9, `
    + `${fmt(g.width / 3)} on 3-6-9); ink ${Math.round(100 * g.area / ref.area)}% of the 45° head's at this height; `
    + `heads in one column clear at ${fmt(g.step)} semitones apart: a major third ${stacks(4)}, a minor third ${stacks(3)}.`;
}

const NS = "http://www.w3.org/2000/svg";

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** One chromatic octave of cards. */
function octave(v, staff, px, caption) {
  const cell = el("div", "variant");
  cell.appendChild(el("div", "caption", caption));
  const config = trialConfig({ ...v, staff });
  config.display.pxPerSemi = px;
  CNBCollection.render(cell, config, { durations: ["crotchet"] });
  return cell;
}

/**
 * Chords in one column on the 3-5-7-9 staff: a minor third, a major third,
 * and a semitone with its upper head beside the lower, as a second is
 * written across a stem.
 */
function chords(v, px) {
  const cell = el("div", "variant");
  cell.appendChild(el("div", "caption", "Minor third, major third, and a semitone written across the stem"));
  const config = trialConfig({ ...v, staff: "3579" });
  config.display.pxPerSemi = px;
  const grid = CNBGrid.create(config, { minSemi: 12, maxSemi: 22 });
  const shape = config.shapes.oval;
  const m = CNBNotehead.measure(shape, px);
  const colW = Math.max(m.pixelWidth * 2.6, 60);
  const cols = [[15, 18], [15, 19], [16, 17]];
  const width = colW * cols.length + 20;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("width", width);
  svg.setAttribute("height", grid.svgHeight);
  CNBStaff.render(svg, grid, config, width);
  cols.forEach((semis, i) => {
    const cx = 10 + colW * (i + 0.5);
    const second = semis[1] - semis[0] === 1;
    const xs = second ? [cx - m.pixelWidth / 2, cx + m.pixelWidth / 2] : [cx, cx];
    CNBLedgerSet.render(svg, grid, config, semis,
      { centerX: cx, width: CNBLedgerSet.width(second ? m.pixelWidth * 2 : m.pixelWidth) });
    semis.forEach((semi, j) => CNBNotehead.render(svg, {
      shape, x: xs[j], y: grid.semiToY(semi), scaleFactor: m.scaleFactor,
      hollow: semi % 2 === 1, color: "#000000" }));
  });
  cell.appendChild(svg);
  return cell;
}

function draw() {
  const root = document.getElementById("rotation-cases");
  for (const v of VARIANTS) {
    const card = el("section", "notation");
    card.id = v.id;
    card.appendChild(el("h3", null, v.title));
    card.appendChild(el("p", "numbers", describe(v)));
    if (v.note) card.appendChild(el("p", "note", v.note));
    card.appendChild(octave(v, "3579", 11, "3-5-7-9, at the canvas's Medium size (11 px a semitone)"));
    card.appendChild(octave(v, "369", 11, "3-6-9, at the canvas's Medium size"));
    const small = el("div", "variants");
    small.appendChild(octave(v, "3579", 5, "3-5-7-9, drawn small (5 px a semitone)"));
    small.appendChild(octave(v, "369", 5, "3-6-9, drawn small"));
    small.appendChild(chords(v, 11));
    card.appendChild(small);
    root.appendChild(card);
  }
  document.body.dataset.ready = "true";
}

if (typeof document !== "undefined") draw();
