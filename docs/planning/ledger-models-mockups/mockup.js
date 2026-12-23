/**
 * mockup.js — ledger models for staves whose line groups repeat by octave
 * (session 91), for the operator to choose from. The consult is
 * docs/planning/ledger-models-consult.md.
 *
 * Each staff is a reference notation's own config (cnb/fixtures:
 * kite-4-369, oval-3-48, oval-3-3579), drawn with the app's own modules: the
 * grid (CNBGrid), the staff lines (CNBStaffLine), the noteheads as the rules
 * resolve them (CNBConfig, CNBNotehead), the engine's stems (CNBStem), the
 * ledgers (CNBLedgerLine, CNBLedgerSet). Only the music is laid out here, in
 * a plain row of notes. Four models give each note its lines:
 *
 *   (a) LilyPond's ledgers: the notation's own ledgers on the cards'
 *       pitches (0–24), LilyPond's ledger every staff space beyond them —
 *       what 3-48 and 3-3579 engrave today;
 *   (b) the octave groups in ledger style (CNBLedgerSet.octaveGroupLedgers,
 *       session 90's rule) — what 4-369 engraves today;
 *   (c) the same lines, those where the staff's octave groups have a line
 *       drawn as group lines, a staff line's thickness, 2 or 2½ notehead
 *       widths long; a gap ledger of the notation's own stays a ledger;
 *   (d) for comparison, the nearest one or two group lines only.
 *
 * The ledger models are exported for a check against the engine's
 * engraving; the page draws only in a browser.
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

export const STAVES = [
  { id: "4-369", fixture: "kite-4-369", title: "4-369 (Kite 4-369): lines 3 6 9 · 15 18 21, noteheads 4 semitones tall" },
  { id: "3-48", fixture: "oval-3-48", title: "3-48 (Oval-3-48): lines 4 8 · 16 20, noteheads 3 semitones tall, the C ledger for B, C, C♯ and D" },
  { id: "3-3579", fixture: "oval-3-3579", title: "3-3579 (Oval-3-3579): lines 3 5 7 9 · 15 17 19 21, noteheads 3 semitones tall, C on the B ledger, C♯ on its own" },
];

/** The models: each line's style is "ledger" or "group"; `length` is a group line's, in notehead widths. */
export const MODELS = [
  { id: "a", name: "(a) LilyPond's ledgers", length: null,
    note: "The notation's own ledgers on the cards' pitches (0–24); beyond them LilyPond's ledger every staff space. What 3-48 and 3-3579 engrave today." },
  { id: "b", name: "(b) The octave groups, ledger style", length: null,
    note: "Session 90's rule: every line of the octave groups the note passes, the one it is on, the next one beyond it in a group or, strictly nearer, in a gap; ordinary ledgers. What 4-369 engraves today." },
  { id: "c2", name: "(c) Group lines, 2 notehead widths", length: 2,
    note: "The lines of (b) where the octave groups have a line, drawn as group lines: a staff line's thickness, 2 notehead widths long (a ledger is 1.5). A gap ledger of the notation's own stays a ledger." },
  { id: "c25", name: "(c) Group lines, 2½ notehead widths", length: 2.5,
    note: "As above, 2½ notehead widths long." },
  { id: "d", name: "(d) The nearest two lines only", length: 2,
    note: "For comparison: only the one or two group lines nearest the note (both when it is inside a group), not those it passes; group lines 2 notehead widths long." },
];

/** A ledger's and a staff line's thickness, and a ledger's length, as the engine draws them. */
const LEDGER_THICKNESS = 0.2, STAFF_LINE_THICKNESS = 0.1, LEDGER_LENGTH = 1.5;
/** A beam's thickness and the step between two beams, staff spaces (LilyPond's). */
const BEAM = 0.48, BEAM_STEP = 0.75;
/** The canvas's size (its Medium, the default) and 75% of it, px a semitone; the enlarged strips at its Large. */
export const SIZES = [{ px: 11, label: "the canvas's size (11 px a semitone)" }, { px: 8.25, label: "75% (8.25 px a semitone)" }];
const ENLARGED = { px: 16, label: "enlarged (16 px a semitone, the canvas's Large)" };

// ── The models ───────────────────────────────────────────────────────────

const pc = s => ((s % 12) + 12) % 12;

/** The engraved staff: the pattern over the 24 semitones centred on the middle (LY spec §5.1a). */
export function engravedLines(config) {
  const m = config.staff.midpoint;
  return CNBStaff.getPositions(config, { minSemi: m - 12, maxSemi: m + 11 }).filter(s => s >= m - 12 && s < m + 12);
}

/** The staff's lines repeated by octave, between lo and hi. */
function patternLines(config, lo, hi) {
  const out = [];
  for (let s = Math.floor(lo); s <= hi; s++) if (config.staff.semitonePattern.includes(pc(s))) out.push(s);
  return out;
}

/** The notation's own ledgers for a note (its templates). */
const own = (config, s) => CNBLedgerSet.ledgersFor(config, [s], { minSemi: s - 12, maxSemi: s + 12 });

/**
 * LilyPond's own ledgers beyond the staff: a ledger every staff space from
 * the outer line out to the note's staff position, rounded half away from
 * zero (checked against the engine's engraving).
 */
function lilypondGrid(config, s) {
  const { midpoint: m, semitonesPerStaffSpace: sps } = config.staff;
  const lines = engravedLines(config).map(l => 2 * (l - m) / sps);
  const top = Math.max(...lines), bottom = Math.min(...lines);
  const p = 2 * (s - m) / sps;
  const r = Math.sign(p) * Math.round(Math.abs(p));
  const out = [];
  for (let q = top + 2; q <= r; q += 2) out.push(q);
  for (let q = bottom - 2; q >= r; q -= 2) out.push(q);
  return out.map(q => m + q * sps / 2).sort((a, b) => a - b);
}

/** The nearest one or two group lines of a note beyond the staff, and its own ledgers. */
function nearestTwo(config, s) {
  const lines = engravedLines(config);
  const bottom = lines[0], top = lines[lines.length - 1];
  const result = new Set(own(config, s));
  if (s >= bottom && s <= top) return [...result];
  const below = s < bottom;
  const all = patternLines(config, s - 13, s + 13);
  if (all.includes(s)) result.add(s);
  else {
    const near = below ? Math.min(...all.filter(l => l > s)) : Math.max(...all.filter(l => l < s));
    const far = below ? Math.max(...all.filter(l => l < s)) : Math.min(...all.filter(l => l > s));
    const inGroup = Math.abs(far - near) <= config.staff.semitonesPerStaffSpace;
    const onStaff = l => l >= bottom && l <= top;
    if (inGroup) { if (!onStaff(near)) result.add(near); result.add(far); }
    else if (Math.abs(s - far) < Math.abs(s - near)) result.add(far);
    else if (!onStaff(near)) result.add(near);
  }
  return [...result].sort((a, b) => a - b);
}

/** The lines a model gives one note: [{ semi, style: "ledger" | "group" }]. */
export function linesFor(config, model, s) {
  const groupStyle = model === "c2" || model === "c25" || model === "d";
  let semis;
  if (model === "a") semis = s >= 0 && s <= 24 ? own(config, s) : lilypondGrid(config, s);
  else if (model === "d") semis = nearestTwo(config, s);
  else semis = CNBLedgerSet.octaveGroupLedgers(config, s);
  return semis.map(semi => ({ semi,
    style: groupStyle && config.staff.semitonePattern.includes(pc(semi)) ? "group" : "ledger" }));
}

// ── The music ────────────────────────────────────────────────────────────

const crotchets = semis => semis.map(s => ({ notes: [s] }));
const mirror = s => 24 - s;

/** The chromatic sweep across each edge, about −24 to 48. */
export function sweep(edge) {
  const out = [];
  if (edge === "lower") for (let s = -24; s <= 3; s++) out.push(s);
  else for (let s = 21; s <= 48; s++) out.push(s);
  return [{ label: edge === "lower" ? "−24 … 3" : "21 … 48", events: crotchets(out), numbers: true }];
}

/** The strips around 0, 12 and 24. */
export function strip(centre) {
  const out = [];
  for (let s = centre - 2; s <= centre + 2; s++) out.push(s);
  return [{ label: `around ${centre}`, events: crotchets(out), numbers: true }];
}

/** The musical cases across one edge: below the staff, or mirrored above it. */
export function music(edge, staffId) {
  const f = edge === "lower" ? (s => s) : mirror;
  const map = list => list.map(f);
  const far = { "4-369": -9, "3-48": -8, "3-3579": -9 }[staffId];  // the next group's far line
  const cases = [
    { label: "melody", events: crotchets(map([7, 5, 3, 2, 0, -1, -3, -5, -7, -5, -2, 0, 2, 4])) },
    { label: "octaves", events: [[-1, 11], [-3, 9], [-5, 7], [-8, 4]].map(c => ({ notes: map(c) })) },
    { label: "clusters", events: [[-4, -3], [-7, -6, -3], [-2, -1], [-9, -8, -5]].map(c => ({ notes: map(c) })) },
    { label: "sixteenths", events: map([-2, -3, -4, -5, -6, -7, -8, -9, -8, -6, -4, -3, -5, -7, -9, -11])
      .map((s, i) => ({ notes: [s], sixteenth: true, beam: Math.floor(i / 4) })) },
    { label: "leaps", events: crotchets(map([15, far, 16, far - 1])) },
  ];
  if (staffId === "3-48") cases.push({ label: "gap ledger and group line", events: crotchets(map([-1, 2, -2, 1])) });
  return cases;
}

// ── Drawing ──────────────────────────────────────────────────────────────

const NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** A notehead as the rules resolve it at crotchet, and its measure at a size. */
function head(config, s, pxPerSemi) {
  const r = CNBConfig.resolveNotehead(config, pc(s), "crotchet", null);
  const shape = config.shapes[r.shape];
  const m = CNBNotehead.measure(shape, pxPerSemi, { heightSemis: r.heightSemis, widthSemis: r.widthSemis });
  return { shape, hollow: r.hollow, color: r.color || "#000000", m };
}

/**
 * One system: the engraved staff and the cases' notes in a row, each note
 * with the lines the model gives it.
 */
function system(config, model, cases, pxPerSemi) {
  const { midpoint, semitonesPerStaffSpace: sps } = config.staff;
  const cfg = { ...config, display: { ...config.display, pxPerSemi } };
  const hw = head(config, 0, pxPerSemi).m.pixelWidth;
  const modelDef = MODELS.find(x => x.id === model);

  // Lay the notes out: crotchets 2.9 notehead widths apart (2.6 in a sweep
  // or strip), sixteenths 1.7, and a barline between the cases.
  let x = 1.6 * hw;
  const placed = [];
  const bars = [];
  cases.forEach((c, ci) => {
    if (ci > 0) { bars.push(x - 0.6 * hw); x += 0.9 * hw; }
    c.events.forEach(ev => {
      placed.push({ ...ev, x, case: ci, labelled: c.numbers });
      x += (ev.sixteenth ? 1.7 : c.numbers ? 2.6 : 2.9) * hw;
    });
  });
  const width = x + 0.4 * hw;

  // The view: every note, its stem and beams, and a margin.
  const stemSemis = 3.5 * sps + 2;
  let lo = Infinity, hi = -Infinity;
  for (const p of placed) {
    const up = CNBStem.direction(p.notes, midpoint) === "up";
    const extra = p.sixteenth ? 1.5 * sps : 0;
    lo = Math.min(lo, Math.min(...p.notes) - (up ? 3 : stemSemis + extra));
    hi = Math.max(hi, Math.max(...p.notes) + (up ? stemSemis + extra : 3));
  }
  const top = Math.ceil(hi), bottom = Math.floor(lo) - (cases.some(c => c.numbers) ? 2 : 0);
  const grid = CNBGrid.create(cfg, { minSemi: bottom, maxSemi: top });
  const ss = CNBStaff.staffSpacePx(cfg, grid);
  const svg = svgEl("svg", { width: Math.ceil(width), height: Math.ceil(grid.svgHeight),
    viewBox: `0 0 ${Math.ceil(width)} ${Math.ceil(grid.svgHeight)}` });
  svgEl("rect", { x: 0, y: 0, width: "100%", height: "100%", fill: "#ffffff" }, svg);

  // The staff, and the barlines between the cases.
  const lines = engravedLines(config);
  for (const l of lines) CNBStaffLine.render(svg, { y: grid.semiToY(l), x1: 0, x2: width, thickness: STAFF_LINE_THICKNESS * ss });
  for (const b of bars) {
    svgEl("line", { x1: b, x2: b, y1: grid.semiToY(lines[lines.length - 1]), y2: grid.semiToY(lines[0]),
      stroke: "#000", "stroke-width": 0.16 * ss }, svg);
  }

  // Each event: its heads (a second's displaced to the far side of the stem), its lines, its stem.
  const stemEnds = [];
  for (const p of placed) {
    const dir = p.sixteenth ? beamDirection(placed, p, midpoint) : CNBStem.direction(p.notes, midpoint);
    const order = [...p.notes].sort((a, b) => dir === "up" ? a - b : b - a);
    const heads = [];
    let prev = null;
    for (const s of order) {
      const shifted = prev && !prev.shifted && Math.abs(s - prev.s) <= (config.engine?.collisionThreshold ?? 2);
      const cur = { s, shifted, x: p.x + (shifted ? (dir === "up" ? 1 : -1) * hw : 0), h: head(config, s, pxPerSemi) };
      heads.push(cur);
      prev = cur;
    }
    const left = Math.min(...heads.map(h => h.x)) - hw / 2;
    const right = Math.max(...heads.map(h => h.x)) + hw / 2;

    const lineSet = new Map();
    for (const s of p.notes) for (const l of linesFor(config, model, s)) {
      if (!lineSet.has(l.semi) || l.style === "group") lineSet.set(l.semi, l.style);
    }
    for (const [semi, style] of lineSet) {
      const y = grid.semiToY(semi);
      if (style === "group") {
        const over = (modelDef.length - 1) / 2 * hw;
        CNBStaffLine.render(svg, { y, x1: left - over, x2: right + over, thickness: STAFF_LINE_THICKNESS * ss });
      } else {
        const over = (LEDGER_LENGTH - 1) / 2 * hw;
        CNBLedgerLine.render(svg, { y, centerX: (left + right) / 2, width: right - left + 2 * over, thickness: LEDGER_THICKNESS * ss });
      }
    }

    for (const h of heads) {
      CNBNotehead.render(svg, { shape: h.h.shape, x: h.x, y: grid.semiToY(h.s) + CNBNotehead.referenceShift(h.h.shape, h.h.m.scaleY),
        scaleFactor: h.h.m.scaleFactor, scaleX: h.h.m.scaleX, scaleY: h.h.m.scaleY, hollow: h.h.hollow, color: h.h.color });
    }
    const main = heads.filter(h => !h.shifted);
    const g = CNBStem.geometry(cfg, { gridContext: grid, shape: main[0].h.shape, scaleFactor: main[0].h.m.scaleFactor,
      scaleX: main[0].h.m.scaleX, centerX: p.x, noteYPositions: p.notes.map(s => grid.semiToY(s)), direction: dir, duration: "crotchet" });
    if (g) stemEnds.push({ p, g, dir });
    else if (p.labelled) { /* a stemless shape: nothing to draw */ }

    if (p.labelled) {
      svgEl("text", { x: p.x, y: grid.svgHeight - 4, "text-anchor": "middle", "font-size": Math.max(10, 0.9 * pxPerSemi),
        fill: "#8a8c92", "font-family": "system-ui, sans-serif" }, svg).textContent = String(p.notes[0]).replace("-", "−");
    }
  }

  // Stems, the sixteenths' carried to their beams.
  const beams = new Map();
  for (const e of stemEnds) {
    if (e.p.sixteenth) {
      const key = `${e.p.case}:${e.p.beam}`;
      if (!beams.has(key)) beams.set(key, []);
      beams.get(key).push(e);
    } else svgEl("line", { x1: e.g.x, x2: e.g.x, y1: e.g.y1, y2: e.g.y2, stroke: "#000", "stroke-width": e.g.thickness }, svg);
  }
  for (const group of beams.values()) {
    const up = group[0].dir === "up";
    const y = up ? Math.min(...group.map(e => e.g.y2)) - 0.5 * ss : Math.max(...group.map(e => e.g.y2)) + 0.5 * ss;
    for (const e of group) svgEl("line", { x1: e.g.x, x2: e.g.x, y1: e.g.y1, y2: y, stroke: "#000", "stroke-width": e.g.thickness }, svg);
    const x1 = group[0].g.x - group[0].g.thickness / 2, x2 = group[group.length - 1].g.x + group[0].g.thickness / 2;
    for (let i = 0; i < 2; i++) {
      const yb = y + (up ? 1 : -1) * (i * BEAM_STEP * ss) + (up ? 0 : -BEAM * ss);
      svgEl("rect", { x: x1, y: yb, width: x2 - x1, height: BEAM * ss, fill: "#000" }, svg);
    }
  }
  return svg;
}

/** A beamed group's one direction, from its notes' average. */
function beamDirection(placed, p, midpoint) {
  const group = placed.filter(q => q.sixteenth && q.case === p.case && q.beam === p.beam).flatMap(q => q.notes);
  return CNBStem.direction(group, midpoint);
}

/** A panel: a caption and one system. */
function panel(config, model, cases, size, title) {
  const cell = el("div", "panel");
  cell.appendChild(el("div", "caption", title));
  cell.appendChild(system(config, model, cases, size.px));
  return cell;
}

async function draw() {
  const configs = {};
  for (const st of STAVES) {
    const text = await (await fetch(`../../../cnb/fixtures/${st.fixture}-config.json`)).text();
    configs[st.id] = CNBConfigIO.loadFromText(text).config;
  }
  for (const st of STAVES) {
    const config = configs[st.id];
    for (const kind of ["sweep", "edges", "music"]) {
      const section = document.getElementById(`${kind}-${st.id}`);
      section.appendChild(el("h2", null, `${st.title}: ${{ sweep: "the chromatic sweep", edges: "the strips around 0, 12 and 24", music: "the music" }[kind]}`));
      if (kind === "edges") {
        for (const m of MODELS) {
          const row = el("div", "row");
          for (const c of [0, 12, 24]) row.appendChild(panel(config, m.id, strip(c), ENLARGED, `${m.name}, around ${c}, ${ENLARGED.label}`));
          section.appendChild(row);
        }
        continue;
      }
      for (const size of SIZES) {
        section.appendChild(el("h3", null, `At ${size.label}`));
        for (const m of MODELS) {
          const row = el("div", "row");
          for (const edge of ["lower", "upper"]) {
            const where = edge === "lower" ? "below the staff" : "above it";
            if (kind === "sweep") { row.appendChild(panel(config, m.id, sweep(edge), size, `${m.name}, ${where}`)); continue; }
            // The music in two systems: the melody and the leaps, then the chords and the sixteenths.
            const cases = music(edge, st.id);
            for (const part of [cases.filter(c => /melody|leaps/.test(c.label)), cases.filter(c => !/melody|leaps/.test(c.label))]) {
              row.appendChild(panel(config, m.id, part, size, `${m.name}, ${where}: ${part.map(c => c.label).join(" · ")}`));
            }
          }
          section.appendChild(row);
        }
      }
    }
  }
  document.body.dataset.ready = "true";
}

if (typeof document !== "undefined") draw();
