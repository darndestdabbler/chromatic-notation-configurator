/**
 * decisions.js — the figures for the operator's decisions on the lines
 * beyond the staff (session 93, design §10), drawn with the mock-ups'
 * helpers (mockup.js) and the prototype rule (rule.js), whose options draw
 * each alternative beside the proposal. decisions.html holds one section
 * per figure; screenshot.mjs shoots them into shots/decision-*.png, and
 * build-review-form.mjs puts them in the review form.
 */
import { CNBConfig } from "../../../cnb/src/cnb-config.js";
import { CNBConfigIO } from "../../../cnb/ui/config-io.js";
import { CNBGrid } from "../../../cnb/src/cnb-grid.js";
import { CNBStaff } from "../../../cnb/src/cnb-staff.js";
import { CNBStaffLine } from "../../../cnb/src/cnb-staff-line.js";
import { CNBKeySignature } from "../../../cnb/src/cnb-key-signature.js";
import { CNBLedgerSet } from "../../../cnb/src/cnb-ledger-set.js";
import { linesFor, nominalHead, ownHead, engravedLines } from "./rule.js";
import { system, cardRow, editorStaff, el, svgEl, head, drawLine, STYLES, STAFF_LINE, NAMES, segmented, field, shell, canvasCard, stepCard } from "./mockup.js";

const PX = 14;

function panel(caption, node, cls = "") {
  const cell = el("div", "panel " + cls);
  cell.appendChild(el("div", "caption", caption));
  cell.appendChild(node);
  return cell;
}

/** Panels one above the other, so the notes line up; `side` sets narrow ones beside each other. */
function row(...cells) {
  const side = cells[0] === "side";
  if (side) cells = cells.slice(1);
  const r = el("div", side ? "row side" : "row");
  for (const c of cells) r.appendChild(c);
  return r;
}

const notes = semis => semis.map(s => [s, 1]);

/** The rule as the first review was shown it: the first trigger, gap guides not holding a note. */
const R1 = { trigger: "float-or-nearer" };

// ── 1. Gap guides and the reveal ─────────────────────────────────────────

function guides(section, configs) {
  const cases = [
    ["oval-3-48", "Oval-3-48 (its C guide)", [-5, -4, -3, -2, -1, 0, 1, 2, 3], [21, 22, 23, 24, 25, 26, 27, 28]],
    ["oval-3-3579", "Oval-3-3579 (its B and C♯ guides)", [-3, -2, -1, 0, 1, 2], [22, 23, 24, 25, 26, 27]],
  ];
  for (const [f, name, below, above] of cases) {
    const c = configs[f];
    section.appendChild(el("h3", null, name));
    for (const semis of [below, above]) {
      section.appendChild(row(
        panel("Proposed: gap guides do not enter the reveal",
          system(c, notes(semis), { style: "staff", px: PX, numbers: "names", linesOf: s => linesFor(c, s, "group", R1) })),
        panel("Alternative: a gap guide in the gap anchors the note",
          system(c, notes(semis), { style: "staff", px: PX, numbers: "names",
            linesOf: s => linesFor(c, s, "group", { ...R1, guidesAnchor: true }) }))));
    }
  }
}

// ── 2. One head extent, or each head's own ───────────────────────────────

function smallSharps(config) {
  const c = CNBConfig.clone(config);
  const shape = c.shapes[CNBConfig.resolveNotehead(c, 0, "crotchet", null).shape];
  const natural = shape.naturalWidth * shape.semitoneHeight / shape.naturalHeight;
  c.noteheadRules.push({ name: "Smaller sharps", priority: 99,
    match: { pitchClasses: [1, 3, 6, 8, 10], durations: "all", keys: "all" },
    apply: { heightSemis: 2.5, widthSemis: natural * 2.5 / shape.semitoneHeight } });
  return c;
}

function heads(section, configs) {
  const c = smallSharps(configs["oval-4-369"]);
  const nominal = nominalHead(c);
  const above = [21, 22, 23, 24, 25, 26];
  section.appendChild(el("p", "note", `Oval-4-369 with its sharps drawn smaller (2.5 semitones tall, the naturals 4): ` +
    `the notation's one extent is ${(nominal.top - nominal.bottom).toFixed(3)} semitones tall. ` +
    "The dashed box is the extent the float test measures."));
  section.appendChild(row(
    panel("Proposed: one extent for the notation",
      system(c, notes(above), { reveal: "group", style: "staff", px: PX, numbers: "names", extent: () => nominal })),
    panel("Alternative: each pitch's own notehead",
      system(c, notes(above), { style: "staff", px: PX, numbers: "names",
        linesOf: s => linesFor(c, s, "group", { head: "own" }), extent: s => ownHead(c, ((s % 12) + 12) % 12) }))));
}

// ── 3. The tolerance ─────────────────────────────────────────────────────

/** A close-up: a staff line and heads whose edges clear it by several amounts. */
function closeUp() {
  const ss = 120, line = STAFF_LINE * ss;
  const clears = [0, 0.05, 0.1, 0.25, 1 / 3];
  const w = 900, h = 270, y0 = 50;
  const svg = svgEl("svg", { width: w, height: h, viewBox: `0 0 ${w} ${h}` });
  svgEl("rect", { width: w, height: h, fill: "#fff" }, svg);
  CNBStaffLine.render(svg, { y: y0, x1: 20, x2: w - 20, thickness: line });
  clears.forEach((cl, i) => {
    const x = 110 + i * 170, ry = 0.35 * ss;
    const top = y0 + cl * ss;
    svgEl("ellipse", { cx: x, cy: top + ry, rx: 0.5 * ss, ry, fill: "#50b4e9", opacity: 0.9 }, svg);
    svgEl("line", { x1: x - 75, x2: x + 75, y1: top, y2: top, stroke: "#d0342c", "stroke-dasharray": "4 3", "stroke-width": 1.2 }, svg);
    const label = cl === 0 ? "edge on the line's middle" : cl === 0.05 ? "edge on the ink's edge" : "";
    svgEl("text", { x, y: h - 30, "text-anchor": "middle", "font-size": 15, "font-family": "system-ui, sans-serif", fill: "#222" },
      svg).textContent = `${cl === 1 / 3 ? "⅓" : cl} staff space`;
    if (label) svgEl("text", { x, y: h - 10, "text-anchor": "middle", "font-size": 12, "font-family": "system-ui, sans-serif",
      fill: "#666" }, svg).textContent = label;
  });
  return svg;
}

function tolerance(section, configs) {
  section.appendChild(panel("A staff line (0.1 staff spaces thick) and a notehead whose top edge (dashed) is below the line's " +
    "middle by…", closeUp(), "wide"));
  const t = el("table", "verdicts");
  t.innerHTML = "<tr><th>Clear of the line's middle by</th><th>0</th><th>0.05</th><th>0.1</th><th>0.25</th><th>⅓</th></tr>" +
    "<tr><td>Floats, proposed (more than 0.05: any white between head and line)</td><td>no</td><td>no</td><td>yes</td><td>yes</td><td>yes</td></tr>" +
    "<tr><td>Floats, if the gap must be more than ¼ staff space</td><td>no</td><td>no</td><td>no</td><td>no</td><td>yes</td></tr>";
  section.appendChild(t);
  const c = configs["oval-3-48"];
  const below = [-1, 0, 1, 2, 3];
  section.appendChild(el("p", "note", "In the four notations a head clears a line by whole semitones: ⅓ staff space on Kite " +
    "4-369 and Oval-4-369 (3 semitones a staff space), ½ on Oval-3-3579, ¼ on Oval-3-48. So only Oval-3-48 notices the " +
    "difference: its D at 2 clears the line at 4 by one semitone, a quarter staff space."));
  section.appendChild(row(
    panel("Oval-3-48, proposed: more than 0.05 staff spaces",
      system(c, notes(below), { style: "staff", px: PX, numbers: "names", linesOf: s => linesFor(c, s, "group", R1), extent: () => nominalHead(c) })),
    panel("Oval-3-48, alternative: more than ¼ staff space",
      system(c, notes(below), { style: "staff", px: PX, numbers: "names", extent: () => nominalHead(c),
        linesOf: s => linesFor(c, s, "group", { ...R1, tolerance: 0.25 }) }))));
}

// ── 5. The Staff step's strip ────────────────────────────────────────────

function strip(section, configs) {
  const take = withStrip => {
    const tmp = el("div");
    editorStaff(tmp, configs["kite-4-369"], false, 1200, withStrip);
    const beyond = tmp.querySelector(".mock-beyond");
    const box = el("div", "mock-app strip-box");
    box.appendChild(beyond);
    return box;
  };
  section.appendChild(row("side", panel("Proposed: with the strip of a short passage", take(true)),
    panel("Alternative: words only", take(false))));
}

// ── 8. The reference notations ───────────────────────────────────────────

function references(section, configs) {
  for (const [f, name, today] of [["oval-3-3579", "Oval-3-3579", "LilyPond's ledger every staff space"],
    ["oval-3-48", "Oval-3-48", "LilyPond's ledger every staff space"]]) {
    const c = configs[f];
    const lines = engravedLines(c);
    const below = [], above = [];
    for (let s = -12; s < lines[0]; s++) below.push(s);
    for (let s = lines[lines.length - 1] + 1; s <= 36; s++) above.push(s);
    section.appendChild(el("h3", null, name));
    section.appendChild(row(panel(`Today: ${today} beyond the cards' pitches`,
      system(c, notes(below), { reveal: "today", style: "ledgers", px: 8.5, numbers: true })),
    panel("Continued, D, like the staff lines", system(c, notes(below), { style: "staff", px: 8.5, numbers: true, linesOf: s => linesFor(c, s, "group", R1) }))));
    section.appendChild(row(panel("Today", system(c, notes(above), { reveal: "today", style: "ledgers", px: 8.5, numbers: true })),
      panel("Continued, D, like the staff lines", system(c, notes(above), { style: "staff", px: 8.5, numbers: true, linesOf: s => linesFor(c, s, "group", R1) }))));
  }
}

// ── 7. Key-signature marks beyond the staff ──────────────────────────────

function signature(config, keyName, px, continued) {
  const grid = CNBGrid.create({ ...config, display: { ...config.display, pxPerSemi: px } }, { minSemi: -10, maxSemi: 36 });
  const ss = CNBStaff.staffSpacePx(config, grid);
  const width = 260;
  const svg = svgEl("svg", { width, height: Math.ceil(grid.svgHeight), viewBox: `0 0 ${width} ${Math.ceil(grid.svgHeight)}` });
  svgEl("rect", { width: "100%", height: "100%", fill: "#fff" }, svg);
  for (const l of engravedLines(config)) CNBStaffLine.render(svg, { y: grid.semiToY(l), x1: 0, x2: width, thickness: STAFF_LINE * ss });
  document.getElementById("scratch").appendChild(svg);
  const g = CNBKeySignature.render(svg, grid, config, keyName, { marked: true });
  if (g) svg.appendChild(g);
  if (continued) {
    const def = config.keys.definitions.find(d => d.name === keyName);
    const sig = CNBKeySignature.marks(config, def);
    const hw = head(config, 12, px).m.pixelWidth;
    sig.marks.forEach((m, i) => {
      const nodes = [...svg.querySelectorAll(`[data-mark="${i}"]`)];
      if (!nodes.length) return;
      const origin = svg.getBoundingClientRect().left;
      const boxes = nodes.map(n => n.getBoundingClientRect());
      const x = (Math.min(...boxes.map(b => b.left)) + Math.max(...boxes.map(b => b.right))) / 2 - origin;
      for (const h of linesFor(config, m.semi, "group").continued) {
        drawLine(svg, grid.semiToY(h), x - hw, x + hw, STYLES.staff, ss);
      }
    });
  }
  return svg;
}

function keysig(section, configs) {
  for (const [position, words] of [["middle", "in the middle of the staff (Oval-4-369's own)"],
    ["every-set", "on every line set (a setting of the Designer step)"]]) {
    const c = CNBConfig.clone(configs["oval-4-369"]);
    c.keys.definitions = [{ name: "C major", pitchClasses: [0, 2, 4, 5, 7, 9, 11], tonicPc: 0 }];
    c.keys.keySignature.placement = { ...c.keys.keySignature.placement, position };
    section.appendChild(el("h3", null, `C major, ${words}`));
    section.appendChild(row("side",
      panel("Proposed: the marks keep their ledgers (here none)", signature(c, "C major", 12, false)),
      panel("Alternative: the marks take the continued lines, as notes do", signature(c, "C major", 12, true))));
  }
}

// ── Round 2 (after the third consult): when the next group appears ───────

/** The three choices of "Bring in the next line group", as rule.js options. */
const TRIGGERS = {
  leaves: { label: "(a) once the notehead leaves the last line", opts: { floatReveals: true, guidesHoldBack: false } },
  free: { label: "(b) once the notehead touches neither the last line nor a gap guide", opts: { floatReveals: true, guidesHoldBack: true } },
  reaches: { label: "(c) only once the notehead reaches the next group", opts: { floatReveals: false } },
};

function trigger(section, configs) {
  const kite = configs["kite-4-369"];
  section.appendChild(el("p", "note", "Each panel is one notation's notes just past its staff, under one choice. Lines are " +
    "drawn like the staff lines, the whole next group at a time. Short thick lines are the notation's own gap guides."));
  section.appendChild(el("h3", null, "Kite 4-369 inside its own staff, for comparison: C at 12 is the one note in the middle gap " +
    "whose notehead touches no line"));
  section.appendChild(row(panel("The middle of the staff, 9 to 15",
    system(kite, notes([9, 10, 11, 12, 13, 14, 15]), { reveal: "group", style: "staff", px: PX, numbers: "names" }))));
  const cases = [
    ["kite-4-369", "Kite 4-369 (no gap guides): (a) and (b) are the same; only C at 0 and C at 24 differ under (c)",
      [-3, -2, -1, 0, 1, 2, 3], [21, 22, 23, 24, 25, 26, 27], ["leaves", "reaches"]],
    ["oval-3-48", "Oval-3-48 (its C guide): (b) and (c) are the same; B to D (−1 to 2, 23 to 26) differ from (a)",
      [-3, -2, -1, 0, 1, 2, 3], [21, 22, 23, 24, 25, 26, 27, 28], ["leaves", "free"]],
    ["oval-3-3579", "Oval-3-3579 (its B and C♯ guides): (b) and (c) are the same; C and C♯ (0, 1, 24, 25) differ from (a)",
      [-2, -1, 0, 1, 2], [22, 23, 24, 25, 26, 27], ["leaves", "free"]],
  ];
  for (const [f, name, below, above, which] of cases) {
    const c = configs[f];
    section.appendChild(el("h3", null, name));
    for (const semis of [below, above]) {
      section.appendChild(row("side", ...which.map(t => panel(TRIGGERS[t].label,
        system(c, notes(semis), { style: "staff", px: PX, numbers: "names",
          linesOf: s => linesFor(c, s, "group", TRIGGERS[t].opts) })))));
    }
  }
}

/** A choice drawn as small pictures, one under each option, the chosen one outlined. */
function pictureChoice(options, on, draw) {
  const g = el("div", "pic-choice");
  for (const o of options) {
    const card = el("div", o === on ? "pic on" : "pic");
    card.appendChild(el("div", "pic-label", o));
    card.appendChild(draw(o));
    g.appendChild(card);
  }
  return g;
}

/**
 * Step 4 as the operator decided it (2026-12-12, design §5): the core staff in
 * step 2; the gap ledgers and the staff extensions together in step 4, each
 * choice a small picture, the defaults chosen.
 */
function steps(section, configs) {
  const kite = configs["kite-4-369"], oval = configs["oval-3-48"];
  const { card, body } = stepCard("Staff extensions and gap ledgers",
    "The lines a note takes where the core staff has none: in its gaps, and beyond it");

  const gaps = el("div", "mock-beyond first");
  gaps.appendChild(el("h3", "mock-h", "Gap ledgers"));
  gaps.appendChild(field("Gap ledgers", segmented(["None", "Regular spacing", "Custom…"], "None"),
    "Short ledger lines in the gaps between the staff's line groups, in every octave, to help read a note there."));
  body.appendChild(gaps);

  const ext = el("div", "mock-beyond");
  ext.appendChild(el("h3", "mock-h", "Staff extensions"));
  ext.appendChild(field("Above and below the core staff", segmented(["Ordinary ledger lines", "Staff extensions"],
    "Staff extensions"), "Notes take the staff's own lines, in their line groups, as if the staff went on."));

  const mini = (c, semis, opts, reveal = "group") =>
    system(c, notes(semis), { style: "staff", px: 4, numbers: "names", linesOf: s => linesFor(c, s, reveal, opts) });
  ext.appendChild(field("Show", pictureChoice(["A whole line group at a time", "One line at a time"], "A whole line group at a time",
    o => mini(kite, [-7, -4, -1], {}, o === "One line at a time" ? "line" : "group"))));
  ext.appendChild(field("A note floating in the gap, its notehead touching no line",
    pictureChoice(["brings in the next line group", "waits until it reaches the next group"], "brings in the next line group",
      o => mini(kite, [-2, -1, 0, 1, 2], { floatReveals: o === "brings in the next line group" })),
    "Kite 4-369 below the staff: A♯, B, C, C♯ and D. Only C floats; inside the staff, C at 12 floats the same way."));
  ext.appendChild(field("A gap ledger the notehead touches",
    pictureChoice(["holds the note: the next group waits", "does not count"], "holds the note: the next group waits",
      o => mini(oval, [-2, -1, 0, 1, 2], { guidesHoldBack: o !== "does not count" })),
    "Oval-3-48 below the staff, with its gap ledger at C: A♯, B, C, C♯ and D. B to D touch it. Shown only when the notation has gap ledgers."));
  ext.appendChild(field("Line style", segmented(["Like the staff lines", "Like ledger lines", "Custom…"], "Like the staff lines"),
    "Thin, and joined across neighbouring notes. Follows the staff lines' thickness and colour."));
  body.appendChild(ext);

  const app = shell(kite, "ledger-lines", card, canvasCard(kite, "group", 1440 - 280));
  for (const s of app.querySelectorAll(".step-label")) {
    if (s.textContent === "Staff") s.textContent = "Core staff";
    if (s.textContent === "Ledger lines") s.textContent = "Staff extensions and gap ledgers";
  }
  section.appendChild(app);
}

// ── The page ─────────────────────────────────────────────────────────────

async function draw() {
  const configs = {};
  for (const f of ["kite-4-369", "oval-4-369", "oval-3-3579", "oval-3-48"]) {
    const text = await (await fetch(`../../../cnb/fixtures/${f}-config.json`)).text();
    configs[f] = CNBConfigIO.loadFromText(text).config;
  }
  guides(document.getElementById("decision-guides"), configs);
  heads(document.getElementById("decision-head"), configs);
  tolerance(document.getElementById("decision-float"), configs);
  strip(document.getElementById("decision-strip"), configs);
  references(document.getElementById("decision-references"), configs);
  keysig(document.getElementById("decision-keysig"), configs);
  trigger(document.getElementById("decision-trigger"), configs);
  steps(document.getElementById("decision-steps"), configs);
  document.body.dataset.ready = "true";
}

draw().catch(e => { document.body.dataset.error = e.message; throw e; });
