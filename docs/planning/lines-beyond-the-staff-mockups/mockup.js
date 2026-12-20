/**
 * mockup.js — the lines beyond the staff (session 93), for the operator's
 * review of docs/planning/lines-beyond-the-staff-design.md.
 *
 * Drawn with the app's own modules: the grid (CNBGrid), staff lines
 * (CNBStaffLine), the noteheads as the rules resolve them (CNBConfig,
 * CNBNotehead), the engine's stems (CNBStem), ledgers (CNBLedgerLine,
 * CNBLedgerSet), the step list (CNBStepNav) and the staff editor
 * (CNBStaffRuleEditor), with the app's stylesheet. Which lines a note takes
 * is rule.js, the design's prototype. The four reference notations are
 * their fixtures (cnb/fixtures: kite-4-369, oval-4-369, oval-3-3579,
 * oval-3-48). Only the music is laid out here, in a plain row of notes.
 *
 * Sections:
 *   editor-staff, editor-ledgers  the proposed controls in their steps
 *                                 (?custom shows Line style's Custom…)
 *   cards-<fixture>               the cards 0–24: today, D and B
 *   music-<fixture>               the sweep and the Trainer mock-up's two
 *                                 melodies: today, D in the three line
 *                                 styles, and B like the staff lines
 */
import { CNBConfig } from "../../../cnb/src/cnb-config.js";
import { CNBGrid } from "../../../cnb/src/cnb-grid.js";
import { CNBStaff } from "../../../cnb/src/cnb-staff.js";
import { CNBStaffLine } from "../../../cnb/src/cnb-staff-line.js";
import { CNBNotehead } from "../../../cnb/src/cnb-notehead.js";
import { CNBStem } from "../../../cnb/src/cnb-stem.js";
import { CNBLedgerLine } from "../../../cnb/src/cnb-ledger-line.js";
import { CNBLedgerSet } from "../../../cnb/src/cnb-ledger-set.js";
import { CNBConfigIO } from "../../../cnb/ui/config-io.js";
import { CNBStepNav } from "../../../cnb/ui/steps.js";
import { CNBStaffRuleEditor } from "../../../cnb/ui/staff-rule-editor.js";
import { linesFor, engravedLines } from "./rule.js";

export const NOTATIONS = [
  { fixture: "kite-4-369", name: "Kite 4-369" },
  { fixture: "oval-4-369", name: "Oval-4-369" },
  { fixture: "oval-3-3579", name: "Oval-3-3579" },
  { fixture: "oval-3-48", name: "Oval-3-48" },
];

/** The engine's lines, in staff spaces: a staff line, a ledger, and a ledger's length in notehead widths. */
export const STAFF_LINE = 0.1, LEDGER = 0.2, LEDGER_LENGTH = 1.5;
/** A beam's thickness and the step between two beams, staff spaces (LilyPond's). */
const BEAM = 0.48, BEAM_STEP = 0.75;
/** The canvas's size (its Medium, the default), and the music's, px a semitone. */
const CARD_PX = 11, MUSIC_PX = 8.25;

/** The line styles: [thickness in staff spaces, isolated length in notehead widths, joined, drawn as a ledger]. */
export const STYLES = {
  staff: { name: "like the staff lines", thickness: STAFF_LINE, length: 2, join: true },
  ledgers: { name: "like ledger lines", thickness: LEDGER, length: LEDGER_LENGTH, join: false, ledger: true },
  thin: { name: "custom: a staff line's thickness, 2 notehead widths, not joined", thickness: STAFF_LINE, length: 2, join: false },
};

const pc = s => ((s % 12) + 12) % 12;
export const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const NS = "http://www.w3.org/2000/svg";

export function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

// ── Today's lines ────────────────────────────────────────────────────────

/** The notation's own ledgers for a note (its templates), as the cards draw them. */
const own = (config, s) => CNBLedgerSet.ledgersFor(config, [s], { minSemi: s - 12, maxSemi: s + 12 });

/** LilyPond's ledger every staff space beyond the staff (from the session-91 mock-ups). */
function lilypondGrid(config, s) {
  const { midpoint: m, semitonesPerStaffSpace: sps } = config.staff;
  const lines = engravedLines(config).map(l => 2 * (l - m) / sps);
  const top = Math.max(...lines), bottom = Math.min(...lines);
  const p = 2 * (s - m) / sps;
  const r = Math.sign(p) * Math.round(Math.abs(p));
  const out = [];
  for (let q = top + 2; q <= r; q += 2) out.push(q);
  for (let q = bottom - 2; q >= r; q -= 2) out.push(q);
  return out.map(q => m + q * sps / 2);
}

/**
 * A note's lines, { continued, guides }: "today" what the export engraves
 * now, all ledgers (the cards' pitches their own rules; beyond them session
 * 90's rule where a fixture sets it, else LilyPond's); "group" or "line" the
 * design's rule.
 */
export function noteLines(config, s, reveal) {
  if (reveal !== "today") return linesFor(config, s, reveal);
  if (s >= 0 && s <= 24) return { continued: [], guides: own(config, s) };
  const beyond = config.ledgers.beyondStaff === "octave-groups"
    ? CNBLedgerSet.octaveGroupLedgers(config, s) : lilypondGrid(config, s);
  return { continued: [], guides: beyond };
}

// ── The music ────────────────────────────────────────────────────────────

/**
 * The Trainer mock-up's passages (ledger-models-consult-2/gen2.ts), in the
 * Configurator's semitones (MIDI − 60, 12 the staff's middle). Each event:
 * [semitone or "r", duration in quarters]; a bar is 4.
 */
export const ABOVE = [[21, .5], [23, .5], [24, .5], [26, .5], [28, .5], [29, .5], [31, .5], [33, .5],
  [35, 1], ["r", .5], [36, .5], [33, 1], [29, 1],
  [26, 2], ["r", 1], [24, 1],
  [22, .25], [24, .25], [26, .25], [28, .25], [29, .25], [31, .25], [33, .25], [35, .25], [36, 1], [31, 1],
  [36, 4]];
export const BELOW = [[2, .5], [0, .5], [-1, .5], [-3, .5], [-5, .5], [-7, .5], [-8, .5], [-10, .5],
  [-12, 1], ["r", .5], [-8, .5], [-5, 1], [-1, 1],
  [2, 2], ["r", 1], [-3, 1],
  [-7, .25], [-8, .25], [-10, .25], [-12, .25], [-10, .25], [-8, .25], [-7, .25], [-5, .25], [-3, 1], [0, 1],
  [-12, 4]];

/** The chromatic sweep beyond the staff, C3 to C7 (−12 to 36), crotchets, one system each side. */
function sweep(config, side) {
  const lines = engravedLines(config);
  const out = [];
  if (side === "below") for (let s = -12; s < lines[0]; s++) out.push([s, 1]);
  else for (let s = lines[lines.length - 1] + 1; s <= 36; s++) out.push([s, 1]);
  return out;
}

/** A head as the rules resolve it at crotchet, and its measure at a size. */
export function head(config, s, px) {
  const r = CNBConfig.resolveNotehead(config, pc(s), "crotchet", null);
  const shape = config.shapes[r.shape];
  const m = CNBNotehead.measure(shape, px, { heightSemis: r.heightSemis, widthSemis: r.widthSemis });
  return { shape, hollow: r.hollow, color: r.color || "#000000", m };
}

/**
 * One system: the engraved staff and the events in a row. Each note takes
 * its lines under `reveal`; its continued lines in `style`, joined across
 * neighbouring notes when the style joins; its gap guides as ledgers.
 * Repeat mode, as the four notations are: a minim two heads, a semibreve
 * four, each overlapping the last by a third.
 */
export function system(config, events, { reveal, style, px, numbers = false, linesOf = null, extent = null }) {
  const { midpoint, semitonesPerStaffSpace: sps } = config.staff;
  const cfg = { ...config, display: { ...config.display, pxPerSemi: px } };
  const hw = head(config, 12, px).m.pixelWidth;
  const st = STYLES[style];

  // Lay out: x by duration, a bar line after every 4 quarters.
  let x = 1.4 * hw, beat = 0;
  const cols = [], bars = [];
  for (const [s, d] of events) {
    const heads = s === "r" ? 0 : d >= 4 ? 4 : d >= 2 ? 2 : 1;
    const step = (1 - (config.durations.repeatOverlap ?? 1 / 3)) * hw;
    cols.push({ s, d, x, beat, heads, offsets: Array.from({ length: heads }, (_, i) => (i - (heads - 1) / 2) * step) });
    x += (numbers ? 2.5 : 1.3 + 1.7 * Math.sqrt(d * 2)) * hw + (heads > 1 ? (heads - 1) * step : 0);
    beat += d;
    if (!numbers && beat % 4 === 0 && cols.length < events.length) { bars.push(x - 0.7 * hw); x += 0.4 * hw; }
  }
  const width = x;

  // Each note's lines, and the view.
  for (const c of cols) {
    if (c.s === "r") { c.lines = { continued: [], guides: [] }; continue; }
    c.lines = linesOf ? linesOf(c.s) : noteLines(config, c.s, reveal);
    c.left = c.x + c.offsets[0] - hw / 2;
    c.right = c.x + c.offsets[c.offsets.length - 1] + hw / 2;
  }
  const notes = cols.filter(c => c.s !== "r");
  for (const c of notes) c.dir = CNBStem.direction((c.d < 1 ? beamGroup(cols, c) : [c]).map(g => g.s), midpoint);
  const stemSemis = 4.5 * sps;
  const all = notes.flatMap(c => [c.s - 2.5, c.s + 2.5, ...c.lines.continued, ...c.lines.guides]);
  const ends = notes.filter(c => c.d < 4).map(c => c.s + (c.dir === "up" ? stemSemis : -stemSemis));
  const staff = engravedLines(config);
  const hi = Math.max(...all, ...ends, staff[staff.length - 1]) + 1;
  const lo = Math.min(...all, ...ends, staff[0]) - 1 - (numbers ? 3 : 0);
  const grid = CNBGrid.create(cfg, { minSemi: Math.floor(lo), maxSemi: Math.ceil(hi) });
  const ss = CNBStaff.staffSpacePx(cfg, grid);
  const svg = svgEl("svg", { width: Math.ceil(width), height: Math.ceil(grid.svgHeight),
    viewBox: `0 0 ${Math.ceil(width)} ${Math.ceil(grid.svgHeight)}` });
  svgEl("rect", { x: 0, y: 0, width: "100%", height: "100%", fill: "#ffffff" }, svg);

  for (const l of staff) CNBStaffLine.render(svg, { y: grid.semiToY(l), x1: 0, x2: width, thickness: STAFF_LINE * ss });
  for (const b of bars) svgEl("line", { x1: b, x2: b, y1: grid.semiToY(staff[staff.length - 1]), y2: grid.semiToY(staff[0]),
    stroke: "#000", "stroke-width": 0.16 * ss }, svg);

  // The continued lines: joined runs, or each note its own.
  const heights = [...new Set(notes.flatMap(c => c.lines.continued))];
  for (const h of heights) {
    let run = null;
    const flush = () => {
      if (!run) return;
      const over = st.join ? hw / 2 : (st.length - 1) / 2 * hw;
      drawLine(svg, grid.semiToY(h), run.left - over, run.right + over, st, ss);
      run = null;
    };
    const segs = [];
    for (const c of cols) {
      const takes = c.s !== "r" && c.lines.continued.includes(h);
      if (!takes) { flush(); continue; }
      if (st.join) { run = run ? { ...run, right: c.right } : { left: c.left, right: c.right }; continue; }
      const over = (st.length - 1) / 2 * hw;
      segs.push({ x1: c.left - over, x2: c.right + over, prev: segs.length && cols.indexOf(c) === segs[segs.length - 1].i + 1, i: cols.indexOf(c) });
    }
    flush();
    // Separate lines: where two neighbours' lines would touch, both are shortened.
    const gap = 0.3 * ss;
    for (let i = 1; i < segs.length; i++) {
      if (segs[i].x1 < segs[i - 1].x2 + gap) {
        const mid = (segs[i].x1 + segs[i - 1].x2) / 2;
        segs[i - 1].x2 = mid - gap / 2; segs[i].x1 = mid + gap / 2;
      }
    }
    for (const sg of segs) drawLine(svg, grid.semiToY(h), sg.x1, sg.x2, st, ss);
  }
  // The gap guides, and today's lines: ledgers.
  for (const c of notes) for (const g of c.lines.guides) {
    CNBLedgerLine.render(svg, { y: grid.semiToY(g), centerX: (c.left + c.right) / 2,
      width: c.right - c.left + (LEDGER_LENGTH - 1) * hw, thickness: LEDGER * ss });
  }

  // Heads, stems, beams, rests.
  const stems = [];
  for (const c of cols) {
    if (c.s === "r") { rest(svg, grid, c, ss, midpoint); continue; }
    const h = head(config, c.s, px);
    for (const o of c.offsets) {
      CNBNotehead.render(svg, { shape: h.shape, x: c.x + o, y: grid.semiToY(c.s) + CNBNotehead.referenceShift(h.shape, h.m.scaleY),
        scaleFactor: h.m.scaleFactor, scaleX: h.m.scaleX, scaleY: h.m.scaleY, hollow: h.hollow, color: h.color });
    }
    if (c.d >= 4) continue;
    const group = c.d < 1 ? beamGroup(cols, c) : [c];
    const dir = c.dir;
    const g = CNBStem.geometry(cfg, { gridContext: grid, shape: h.shape, scaleFactor: h.m.scaleFactor, scaleX: h.m.scaleX,
      centerX: c.x, noteYPositions: [grid.semiToY(c.s) + CNBNotehead.referenceShift(h.shape, h.m.scaleY)], direction: dir,
      duration: c.d >= 2 ? "minim" : "crotchet", headOffsets: c.offsets });
    if (g) stems.push({ c, g, dir, group });
    if (numbers) svgEl("text", { x: c.x, y: grid.svgHeight - 4, "text-anchor": "middle", "font-size": numbers === "names" ? 13 : 11,
      fill: numbers === "names" ? "#555555" : "#8a8c92", "font-family": "system-ui, sans-serif" }, svg).textContent =
      (numbers === "names" ? NAMES[pc(c.s)] + " " : "") + String(c.s).replace("-", "−");
    if (extent) {
      // The extent the float test measures for this note, dashed.
      const e = extent(c.s);
      svgEl("rect", { x: c.left - 3, y: grid.semiToY(c.s + e.top), width: c.right - c.left + 6,
        height: grid.semiToY(c.s + e.bottom) - grid.semiToY(c.s + e.top), fill: "none", stroke: "#d0342c",
        "stroke-width": 1.2, "stroke-dasharray": "4 3" }, svg);
    }
  }
  const groups = new Map();
  for (const e of stems) {
    if (e.group.length === 1) { svgEl("line", { x1: e.g.x, x2: e.g.x, y1: e.g.y1, y2: e.g.y2, stroke: "#000", "stroke-width": e.g.thickness }, svg); continue; }
    const k = cols.indexOf(e.group[0]);
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  }
  for (const g of groups.values()) {
    const up = g[0].dir === "up";
    const y = up ? Math.min(...g.map(e => e.g.y2)) : Math.max(...g.map(e => e.g.y2));
    for (const e of g) svgEl("line", { x1: e.g.x, x2: e.g.x, y1: e.g.y1, y2: y, stroke: "#000", "stroke-width": e.g.thickness }, svg);
    const x1 = g[0].g.x - g[0].g.thickness / 2, x2 = g[g.length - 1].g.x + g[0].g.thickness / 2;
    const n = g[0].c.d <= 0.25 ? 2 : 1;
    for (let i = 0; i < n; i++) {
      const yb = up ? y + i * BEAM_STEP * ss : y - BEAM * ss - i * BEAM_STEP * ss;
      svgEl("rect", { x: x1, y: yb, width: x2 - x1, height: BEAM * ss, fill: "#000" }, svg);
    }
  }
  return svg;
}

/** A continued line, as a staff line (square ends) or as a ledger (rounded). */
export function drawLine(svg, y, x1, x2, st, ss) {
  if (st.ledger) CNBLedgerLine.render(svg, { y, centerX: (x1 + x2) / 2, width: x2 - x1, thickness: st.thickness * ss });
  else CNBStaffLine.render(svg, { y, x1, x2, thickness: st.thickness * ss });
}

/** The beamed group a short note is in: eighths by the beat, sixteenths by the beat. */
function beamGroup(cols, c) {
  return cols.filter(o => o.s !== "r" && o.d === c.d && Math.floor(o.beat) === Math.floor(c.beat));
}

/** A rest: a quarter's zigzag or an eighth's hook, on the staff's middle. */
function rest(svg, grid, c, ss, midpoint) {
  const y = grid.semiToY(midpoint), x = c.x;
  if (c.d >= 1) {
    svgEl("polyline", { points: [[x - .3 * ss, y - 1.4 * ss], [x + .35 * ss, y - .6 * ss], [x - .3 * ss, y + .1 * ss],
      [x + .3 * ss, y + .8 * ss], [x - .2 * ss, y + .7 * ss], [x + .15 * ss, y + 1.3 * ss]].map(p => p.join(",")).join(" "),
      fill: "none", stroke: "#000", "stroke-width": .22 * ss, "stroke-linejoin": "round" }, svg);
  } else {
    svgEl("circle", { cx: x - .3 * ss, cy: y - .5 * ss, r: .22 * ss, fill: "#000" }, svg);
    svgEl("path", { d: `M ${x - .35 * ss} ${y - .35 * ss} Q ${x} ${y - .2 * ss} ${x + .4 * ss} ${y - .7 * ss} L ${x - .1 * ss} ${y + 1 * ss}`,
      fill: "none", stroke: "#000", "stroke-width": .16 * ss }, svg);
  }
}

// ── The cards ────────────────────────────────────────────────────────────

/**
 * The cards 0–24 in one row, as the canvas lays them out: each an octave
 * chord (the pitch and an octave above), the staff continuous behind them,
 * each note's lines one column's (no joining), its continued lines in the
 * style, its gap guides as ledgers. The row's grid grows to hold every line.
 */
export function cardRow(config, reveal, px, style = "staff", linesOf = null) {
  const { midpoint, semitonesPerStaffSpace: sps } = config.staff;
  const cfg = { ...config, display: { ...config.display, pxPerSemi: px } };
  const hw = head(config, 12, px).m.pixelWidth;
  const colW = Math.max(2.6 * hw, 40);
  const st = STYLES[style];
  const cards = [];
  for (let s = 0; s <= 12; s++) {
    const lines = t => (linesOf ? linesOf(t) : noteLines(config, t, reveal));
    const a = lines(s), b = lines(s + 12);
    cards.push({ s, continued: [...new Set([...a.continued, ...b.continued])], guides: [...new Set([...a.guides, ...b.guides])]
      .filter(g => !a.continued.includes(g) && !b.continued.includes(g)) });
  }
  const all = cards.flatMap(c => [c.s - 2.5, c.s + 14.5, ...c.continued, ...c.guides]);
  const stemSemis = 4 * sps;
  const ends = cards.map(c => CNBStem.direction([c.s, c.s + 12], midpoint) === "up" ? c.s + 12 + stemSemis : c.s - stemSemis);
  const staff = engravedLines(config);
  const lo = Math.min(...all, ...ends, staff[0]) - 1, hi = Math.max(...all, ...ends, staff[staff.length - 1]) + 1;
  const grid = CNBGrid.create(cfg, { minSemi: Math.floor(lo), maxSemi: Math.ceil(hi) });
  const ss = CNBStaff.staffSpacePx(cfg, grid);
  const label = 22;
  const width = cards.length * colW;
  const svg = svgEl("svg", { width: Math.ceil(width), height: Math.ceil(grid.svgHeight + label),
    viewBox: `0 0 ${Math.ceil(width)} ${Math.ceil(grid.svgHeight + label)}` });
  svgEl("rect", { x: 0, y: 0, width: "100%", height: "100%", fill: "#ffffff" }, svg);
  for (const l of staff) CNBStaffLine.render(svg, { y: grid.semiToY(l), x1: 0, x2: width, thickness: STAFF_LINE * ss });
  cards.forEach((c, i) => {
    const x = (i + 0.5) * colW;
    const over = (st.length - 1) / 2 * hw;
    for (const h of c.continued) drawLine(svg, grid.semiToY(h), x - hw / 2 - over, x + hw / 2 + over, st, ss);
    for (const g of c.guides) CNBLedgerLine.render(svg, { y: grid.semiToY(g), centerX: x, width: LEDGER_LENGTH * hw, thickness: LEDGER * ss });
    const h = head(config, c.s, px);
    for (const s of [c.s, c.s + 12]) {
      CNBNotehead.render(svg, { shape: h.shape, x, y: grid.semiToY(s) + CNBNotehead.referenceShift(h.shape, h.m.scaleY),
        scaleFactor: h.m.scaleFactor, scaleX: h.m.scaleX, scaleY: h.m.scaleY, hollow: h.hollow, color: h.color });
    }
    const g = CNBStem.geometry(cfg, { gridContext: grid, shape: h.shape, scaleFactor: h.m.scaleFactor, scaleX: h.m.scaleX,
      centerX: x, noteYPositions: [c.s, c.s + 12].map(s => grid.semiToY(s) + CNBNotehead.referenceShift(h.shape, h.m.scaleY)),
      direction: CNBStem.direction([c.s, c.s + 12], midpoint), duration: "crotchet" });
    if (g) svgEl("line", { x1: g.x, x2: g.x, y1: g.y1, y2: g.y2, stroke: "#000", "stroke-width": g.thickness }, svg);
    svgEl("text", { x, y: grid.svgHeight + 16, "text-anchor": "middle", "font-size": 14, fill: "#555555",
      "font-family": "Oswald, system-ui, sans-serif" }, svg).textContent = NAMES[pc(c.s)];
  });
  return svg;
}

// ── The page ─────────────────────────────────────────────────────────────

const REVEALS = { today: "Today", group: "D, the whole group", line: "B, line by line" };

function panel(caption, svg) {
  const cell = el("div", "panel");
  cell.appendChild(el("div", "caption", caption));
  cell.appendChild(svg);
  return cell;
}

function todayNote(config) {
  return config.ledgers.beyondStaff === "octave-groups"
    ? "today: ledgers, session 90's rule beyond the cards' pitches"
    : "today: ledgers, LilyPond's every staff space beyond the cards' pitches";
}

function cardsSection(section, n, config) {
  section.appendChild(el("h2", null, `${n.name}: the cards, 0–24, at the canvas's size`));
  section.appendChild(el("p", "note", "Each card is one note column, so it shows which lines a note takes and their " +
    "style (like the staff lines: 0.1 staff spaces, 2 notehead widths), never their joining. Gap guides are ledgers. " +
    "Each row's grid holds every line its cards draw, so a row that reveals a group is taller."));
  for (const r of ["today", "group", "line"]) {
    section.appendChild(panel(r === "today" ? `Today (${todayNote(config)})` : REVEALS[r], cardRow(config, r, CARD_PX)));
  }
}

function musicSection(section, n, config) {
  section.appendChild(el("h2", null, `${n.name}: the sweep and the two melodies, at 75% of the canvas's size`));
  const rows = [
    ["today", "ledgers", `Today (${todayNote(config)})`],
    ["group", "staff", "D, like the staff lines: joined"],
    ["group", "ledgers", "D, like ledger lines"],
    ["group", "thin", "D, custom: thin, not joined"],
    ["line", "staff", "B, like the staff lines: joined"],
  ];
  const passages = [
    ["The chromatic sweep below the staff, C3 up to the staff", sweep(config, "below"), true],
    ["The chromatic sweep above the staff, up to C7", sweep(config, "above"), true],
    ["Melody above the staff", ABOVE, false],
    ["Melody below the staff", BELOW, false],
  ];
  for (const [title, events, numbers] of passages) {
    section.appendChild(el("h3", null, title));
    for (const [reveal, style, caption] of rows) {
      section.appendChild(panel(caption, system(config, events, { reveal, style, px: MUSIC_PX, numbers })));
    }
  }
}

// ── The editor's steps ───────────────────────────────────────────────────

export function segmented(options, on) {
  const g = el("div", "segmented");
  for (const o of options) {
    const b = el("button", o === on ? "on" : "", o);
    b.type = "button";
    g.appendChild(b);
  }
  return g;
}

export function field(label, control, hint) {
  const f = el("div", "cnb-sre-section mock-field");
  f.appendChild(el("div", "cnb-sre-title", label));
  f.appendChild(control);
  if (hint) f.appendChild(el("div", "cnb-sre-hint", hint));
  return f;
}

/** The app's shell around a step: the top bar, the step list, the step's card and the canvas. */
export function shell(config, current, stepCard, canvas) {
  const app = el("div", "mock-app");
  const top = el("header", "topbar");
  top.appendChild(el("h1", "topbar-app", "Chromatic Notation Configurator"));
  top.appendChild(el("span", "topbar-doc", config.meta.configName));
  top.appendChild(el("span", "topbar-spacer"));
  for (const b of ["Undo", "Redo", "New", "Open…"]) top.appendChild(el("button", "btn-ghost", b));
  top.appendChild(el("button", null, "Save"));
  top.appendChild(el("button", "btn-primary", "Export for LilyPond"));
  app.appendChild(top);
  const sh = el("div", "shell");
  const nav = el("nav", "sidebar");
  const inner = el("div", "sidebar-inner");
  CNBStepNav.renderNav(inner, { current, config, onOpen: () => {} });
  nav.appendChild(inner);
  sh.appendChild(nav);
  const main = el("main", "main");
  const mi = el("div", "main-inner");
  mi.appendChild(canvas);
  mi.appendChild(stepCard);
  main.appendChild(mi);
  sh.appendChild(main);
  app.appendChild(sh);
  return app;
}

export function canvasCard(config, reveal, width) {
  const card = el("section", "card canvas-card");
  const body = el("div", "mock-canvas");
  // The cards at the canvas's size, or smaller to fit the column, as the canvas reflows.
  const hw = head(config, 12, 1).m.pixelWidth;
  const px = Math.min(CARD_PX, (width - 40) / 13 / (2.6 * hw));
  body.appendChild(cardRow(config, reveal, px));
  card.appendChild(body);
  return card;
}

export function stepCard(title, sub) {
  const card = el("section", "card panel");
  const headEl = el("div", "card-head");
  headEl.appendChild(el("h2", null, title));
  headEl.appendChild(el("span", "sub", sub));
  card.appendChild(headEl);
  const body = el("div", "card-body");
  card.appendChild(body);
  return { card, body };
}

/** Line style's Custom… controls (design §5.2), as the custom strip draws them: thin, not joined. */
export function customControls() {
  const grid = el("div", "mock-custom");
  const num = (label, value, unit) => {
    const l = el("label", "mock-num");
    l.appendChild(el("span", null, label));
    const i = el("input"); i.type = "number"; i.value = value; i.step = "0.05";
    l.appendChild(i);
    l.appendChild(el("span", "mock-unit", unit));
    return l;
  };
  grid.appendChild(num("Thickness", "0.1", "staff spaces"));
  const colour = el("label", "mock-num");
  colour.appendChild(el("span", null, "Colour"));
  const ci = el("input"); ci.type = "color"; ci.value = "#000000";
  colour.appendChild(ci);
  grid.appendChild(colour);
  grid.appendChild(num("Length of a line on its own", "2", "notehead widths"));
  const join = el("label", "mock-check");
  const cb = el("input"); cb.type = "checkbox"; cb.checked = false;
  join.appendChild(cb);
  join.appendChild(el("span", null, "Join neighbouring notes"));
  grid.appendChild(join);
  return grid;
}

/** Step 2, Staff, with the proposed Beyond the staff (design §5.1) and its strip (§4.2). */
export function editorStaff(section, config, custom, width, withStrip = true) {
  const { card, body } = stepCard("Staff", "Where the staff lines are");
  const host = el("div");
  CNBStaffRuleEditor.render(host, { config, parts: ["staff"] });
  body.appendChild(host);

  const beyond = el("div", "mock-beyond");
  beyond.appendChild(el("h3", "mock-h", "Beyond the staff"));
  beyond.appendChild(field("Outside the staff", segmented(["Ordinary ledger lines", "Continue the staff's line groups"],
    "Continue the staff's line groups"),
    "Above and below the staff, notes take the staff's own lines, in their groups, as if the staff went on."));
  beyond.appendChild(field("Show the next lines", segmented(["A whole group at a time", "One line at a time"], "A whole group at a time"),
    "A note past the staff's last line brings in the next group when its notehead floats clear of that line, " +
    "or it is as near the next line."));
  const style = custom ? "Custom…" : "Like the staff lines";
  const styleField = field("Line style", segmented(["Like the staff lines", "Like ledger lines", "Custom…"], style),
    custom ? null : "Thin, and joined across neighbouring notes. Follows the staff lines' thickness and colour.");
  if (custom) styleField.appendChild(customControls());
  beyond.appendChild(styleField);
  const strip = el("div", "mock-strip");
  strip.appendChild(el("div", "cnb-sre-hint", "How the engraving draws them, beside each other (the canvas's cards show one note each):"));
  const up = [[21, .5], [22, .5], [24, .5], [26, .5], [27, .5], [29, .5], [30, .5], [33, .5]];
  const down = up.map(([s, d]) => [24 - s, d]);
  const row = el("div", "mock-strip-row");
  const st = custom ? "thin" : "staff";
  row.appendChild(system(config, up, { reveal: "group", style: st, px: 6 }));
  row.appendChild(system(config, down, { reveal: "group", style: st, px: 6 }));
  strip.appendChild(row);
  if (withStrip) beyond.appendChild(strip);
  else beyond.appendChild(el("div", "cnb-sre-hint", "The canvas's cards show one note each. In the engraving, neighbouring " +
    "notes that take the same line share one line across them; like ledger lines, each note has its own."));
  body.appendChild(beyond);

  section.appendChild(shell(config, "staff", card, canvasCard(config, "group", width - 280)));
}

/** Step 4, Ledger lines, with Gap guides (design §5.2), on Oval-3-48 with its C guide. */
function editorLedgers(section, config, width) {
  const { card, body } = stepCard("Ledger lines", "Short lines in the gaps between the staff's lines");
  const host = el("div");
  CNBStaffRuleEditor.render(host, { config, parts: ["ledgers"] });
  // The proposal's words in place of Automatic / My own rules.
  const mode = host.querySelector(".cnb-sre-ledger-mode");
  const gap = field("Gap guides", segmented(["None", "Regular spacing", "Custom…"], "Custom…"),
    "Gap guides are short lines in the gaps between the staff's lines, in every octave, to help read a note there. " +
    "Beyond the staff, notes also take the staff's line groups (see Staff).");
  if (mode) mode.replaceWith(gap); else host.prepend(gap);
  const t = host.querySelector(".cnb-sre-ledgers > .cnb-sre-title");
  if (t) t.textContent = "Custom gap guides";
  const h = host.querySelector(".cnb-sre-ledgers-staff-hint");
  if (h) h.remove();
  body.appendChild(host);
  section.appendChild(shell(config, "ledger-lines", card, canvasCard(config, "group", width - 280)));
}

async function draw() {
  const params = new URLSearchParams(location.search);
  const width = window.innerWidth;
  const configs = {};
  for (const n of NOTATIONS) {
    const text = await (await fetch(`../../../cnb/fixtures/${n.fixture}-config.json`)).text();
    configs[n.fixture] = CNBConfigIO.loadFromText(text).config;
  }
  editorStaff(document.getElementById("editor-staff"), configs["kite-4-369"], params.has("custom"), width);
  editorLedgers(document.getElementById("editor-ledgers"), configs["oval-3-48"], width);
  for (const n of NOTATIONS) {
    cardsSection(document.getElementById(`cards-${n.fixture}`), n, configs[n.fixture]);
    musicSection(document.getElementById(`music-${n.fixture}`), n, configs[n.fixture]);
  }
  document.body.dataset.ready = "true";
}

if (typeof document !== "undefined" && document.getElementById("editor-staff")) draw().catch(e => { document.body.dataset.error = e.message; throw e; });
