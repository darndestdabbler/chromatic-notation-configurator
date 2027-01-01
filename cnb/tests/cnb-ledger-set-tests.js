/**
 * cnb-ledger-set-tests.js — Unit tests for Module 5 (Ledger Set)
 *
 * Covers the architecture plan's exhaustive ledger test cases: C, D, E, F,
 * C' under both 4-8 and 3-6-9 patterns, C'', A♯ — plus buildDefs
 * expansion, isBetweenNoteAndStaff, proximity mode, and session 70's one
 * rule: no staff line between a ledger and its note, no octave gate.
 */

import { CNBConfig } from "../src/cnb-config.js";
import { CNBGrid } from "../src/cnb-grid.js";
import { CNBLedgerSet } from "../src/cnb-ledger-set.js";
import { CNBPitchAxis } from "../src/cnb-pitch-axis.js";
import { CNBConfigIO } from "../ui/config-io.js";
import { withSvgStub } from "./svg-stub.js";
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function eqArr(a, b, msg) {
  const ja = JSON.stringify(a);
  const jb = JSON.stringify(b);
  if (ja !== jb) throw new Error(`${msg || "eqArr"}: expected ${jb}, got ${ja}`);
}

// ─── Fixtures ────────────────────────────────────────────────────────────────

// Default 4-8 system. The staff pattern is periodic; resolve() callers pass
// positions expanded beyond the note range (as render() does), so include
// octave -1 and octave 2 lines.
const STAFF_48 = [-8, -4, 4, 8, 16, 20, 28, 32];

// 3-6-9 system staff, same expansion policy.
const STAFF_369 = [-9, -6, -3, 3, 6, 9, 15, 18, 21, 27, 30, 33];

function config48() {
  return CNBConfig.createDefault();
}

function config369() {
  const cfg = CNBConfig.createDefault();
  cfg.staff.semitonePattern = [3, 6, 9];
  cfg.staff.semitonesPerStaffSpace = 3;
  return cfg;
}

/** The 3-5-7-9 staff (spacing 2) with the given ledger templates. */
function config3579(templates) {
  const cfg = CNBConfig.createDefault();
  cfg.staff.semitonePattern = [3, 5, 7, 9];
  cfg.staff.semitonesPerStaffSpace = 2;
  cfg.ledgers.templates = templates;
  cfg.ledgers.proximityRule = true;
  return cfg;
}

function defs48(range = { minSemi: -4, maxSemi: 28 }) {
  return CNBLedgerSet.buildDefs(config48(), range);
}

// ─── Tests ───────────────────────────────────────────────────────────────────

export const tests = [

  // ── buildDefs ──────────────────────────────────────────────────────────────

  { name: "buildDefs expands default templates across octaves 0–2", fn: () => {
      const defs = CNBLedgerSet.buildDefs(config48(), { minSemi: 0, maxSemi: 26 });
      eqArr(defs.map(d => d.semi), [0, 2, 10, 12, 14, 22, 24, 26], "def positions");
    }},

  { name: "buildDefs drops positions outside the range", fn: () => {
      const defs = CNBLedgerSet.buildDefs(config48(), { minSemi: 0, maxSemi: 20 });
      eqArr(defs.map(d => d.semi), [0, 2, 10, 12, 14], "def positions");
    }},

  { name: "buildDefs handles negative range start", fn: () => {
      const defs = CNBLedgerSet.buildDefs(config48(), { minSemi: -4, maxSemi: 10 });
      // Octave -1 instances at -12, -10, -2 → only -2 is in range.
      eqArr(defs.map(d => d.semi), [-2, 0, 2, 10], "def positions");
    }},

  { name: "buildDefs copies triggerPCs and triggerMode from the template", fn: () => {
      const defs = defs48();
      const def0 = defs.find(d => d.semi === 0);
      eqArr(def0.triggerPCs, [0, 1, 2], "triggerPCs");
      assert(def0.triggerMode === "override", "triggerMode");
    }},

  { name: "buildDefs carries no line styling (retired in session 34), even when the config still has lineOverrides", fn: () => {
      const cfg = config48();
      cfg.ledgers.lineOverrides = { "0": { color: "#ff0000" } };
      for (const d of CNBLedgerSet.buildDefs(cfg, { minSemi: 0, maxSemi: 24 })) {
        eqArr(Object.keys(d), ["semi", "triggerPCs", "triggerMode"], `def at ${d.semi}`);
      }
    }},

  { name: "width: LilyPond's ledger is 1.5 notehead widths (a quarter of the width added on each side)", fn: () => {
      assert(CNBLedgerSet.width(40) === 60, "40 → 60");
      assert(CNBLedgerSet.width(0) === 0, "0 → 0");
    }},

  { name: "buildDefs drops proximity templates when proximityRule is false", fn: () => {
      const cfg = config48();
      cfg.ledgers.templates = [
        { semiWithinOctave: 0, triggerPCs: [0], triggerMode: "override" },
        { semiWithinOctave: 6, triggerPCs: [], triggerMode: "proximity" },
      ];
      cfg.ledgers.proximityRule = false;
      const defs = CNBLedgerSet.buildDefs(cfg, { minSemi: 0, maxSemi: 11 });
      eqArr(defs.map(d => d.semi), [0], "only override def kept");
    }},

  // ── isBetweenNoteAndStaff ──────────────────────────────────────────────────

  { name: "isBetween: note at ledger, not on a staff line → true", fn: () => {
      assert(CNBLedgerSet.isBetweenNoteAndStaff(0, 0, STAFF_48) === true);
    }},

  { name: "isBetween: note at ledger, on a staff line → false", fn: () => {
      assert(CNBLedgerSet.isBetweenNoteAndStaff(4, 4, STAFF_48) === false);
    }},

  { name: "isBetween: ledger above note needs a staff line above the ledger", fn: () => {
      assert(CNBLedgerSet.isBetweenNoteAndStaff(0, 2, STAFF_48) === true, "staff at 4 above ledger 2");
      assert(CNBLedgerSet.isBetweenNoteAndStaff(33, 34, STAFF_48) === false, "no staff above 34");
    }},

  { name: "isBetween: ledger below note needs a staff line below the ledger", fn: () => {
      assert(CNBLedgerSet.isBetweenNoteAndStaff(22, 21, STAFF_48) === true, "staff at 20 below ledger 21");
      assert(CNBLedgerSet.isBetweenNoteAndStaff(2, 0, [4, 8, 16, 20]) === false, "no staff below 0 in truncated array");
      assert(CNBLedgerSet.isBetweenNoteAndStaff(2, 0, STAFF_48) === true, "periodic staff has -4 below 0");
    }},

  { name: "isBetween (session 70): false when a staff line lies between the note and the ledger", fn: () => {
      assert(CNBLedgerSet.isBetweenNoteAndStaff(12, 23, [3, 5, 7, 9, 15, 17, 19, 21, 27]) === false,
        "the B ledger at 23 is across four lines from C at 12");
      assert(CNBLedgerSet.isBetweenNoteAndStaff(12, 0, STAFF_48) === false, "lines 4 and 8 lie between 12 and 0");
      assert(CNBLedgerSet.isBetweenNoteAndStaff(6, 2, STAFF_48) === false, "the line at 4 lies between");
      assert(CNBLedgerSet.isBetweenNoteAndStaff(12, 11, [3, 5, 7, 9, 15]) === true, "B's ledger just below C");
    }},

  // ── resolve: architecture-plan exhaustive cases (default 4-8 config) ──────

  { name: "C (semi 0): C-ledger shown at semi 0", fn: () => {
      eqArr(CNBLedgerSet.resolve([0], defs48(), STAFF_48), [0]);
    }},

  { name: "D (semi 2): C-ledger (0) and D-ledger (2) both shown", fn: () => {
      eqArr(CNBLedgerSet.resolve([2], defs48(), STAFF_48), [0, 2]);
    }},

  { name: "E (semi 4, on staff line): no ledgers", fn: () => {
      eqArr(CNBLedgerSet.resolve([4], defs48(), STAFF_48), []);
    }},

  { name: "F (semi 5, inside staff): no ledgers", fn: () => {
      eqArr(CNBLedgerSet.resolve([5], defs48(), STAFF_48), []);
    }},

  // C' (semi 12) — the architecture plan's prose for this case says "inside
  // staff, no ledgers" in 4-8, but the default 4-8 config carries the C
  // template (override, PCs 0-2) in every octave, and the plan's own
  // algorithm (and design note: no outside-staff gate) shows the octave
  // instance at 12. The legacy monolith renders it the same way. So: shown
  // with the default templates; hidden only when no template matches.
  { name: "C' (semi 12) in 4-8 with default C template: ledger at 12 shown", fn: () => {
      eqArr(CNBLedgerSet.resolve([12], defs48(), STAFF_48), [12]);
    }},

  { name: "C' (semi 12) in 4-8 with no matching template: no ledgers", fn: () => {
      const cfg = config48();
      cfg.ledgers.templates = [];
      const defs = CNBLedgerSet.buildDefs(cfg, { minSemi: -4, maxSemi: 28 });
      eqArr(CNBLedgerSet.resolve([12], defs, STAFF_48), []);
    }},

  { name: "C' (semi 12) in 3-6-9: ledger triggered in the 9–15 gap (no outside-staff gate)", fn: () => {
      const defs = CNBLedgerSet.buildDefs(config369(), { minSemi: -4, maxSemi: 28 });
      eqArr(CNBLedgerSet.resolve([12], defs, STAFF_369), [12]);
    }},

  { name: "C'' (semi 24): upper C-ledger shown", fn: () => {
      eqArr(CNBLedgerSet.resolve([24], defs48(), STAFF_48), [24]);
    }},

  { name: "A♯ (semi 22): A♯-ledger shown above staff line 20", fn: () => {
      eqArr(CNBLedgerSet.resolve([22], defs48(), STAFF_48), [22]);
    }},

  { name: "no ledger across the staff: the C ledgers at 0 and 12 are NOT triggered by the note at 24", fn: () => {
      const result = CNBLedgerSet.resolve([24], defs48(), STAFF_48);
      assert(!result.includes(0), "ledger 0 must not appear");
      assert(!result.includes(12), "ledger 12 must not appear");
      eqArr(result, [24]);
    }},

  { name: "octave chord C+C' (0, 12): each octave's C ledger shown", fn: () => {
      eqArr(CNBLedgerSet.resolve([0, 12], defs48(), STAFF_48), [0, 12]);
    }},

  // ── resolve: proximity mode ────────────────────────────────────────────────

  { name: "proximity: note strictly closer to ledger than to staff → shown", fn: () => {
      // 4-8 staff; proximity def at 0. Note at 1: |1-0|=1 < |1-4|=3.
      const defs = [{ semi: 0, triggerPCs: [], triggerMode: "proximity" }];
      eqArr(CNBLedgerSet.resolve([1], defs, STAFF_48), [0]);
    }},

  { name: "proximity: tie with nearest staff line → not shown", fn: () => {
      // Note at 2: |2-0|=2 is NOT < |2-4|=2.
      const defs = [{ semi: 0, triggerPCs: [], triggerMode: "proximity" }];
      eqArr(CNBLedgerSet.resolve([2], defs, STAFF_48), []);
    }},

  { name: "proximity: note on the ledger itself → shown", fn: () => {
      const defs = [{ semi: 0, triggerPCs: [], triggerMode: "proximity" }];
      eqArr(CNBLedgerSet.resolve([0], defs, STAFF_48), [0]);
    }},

  { name: "proximity: no octave gate, but never across the staff (session 70)", fn: () => {
      // The def at 0 answers B at -1 below it (no line between them, -4
      // beyond), though B is in the octave below; not the note at 12,
      // across the lines at 4 and 8.
      const defs = [{ semi: 0, triggerPCs: [], triggerMode: "proximity" }];
      eqArr(CNBLedgerSet.resolve([-1], defs, STAFF_48), [0], "B below the C ledger");
      eqArr(CNBLedgerSet.resolve([12], defs, STAFF_48), [], "C' across the staff");
    }},

  { name: "proximity (session 70): 3-5-7-9's Automatic ledgers give C both B's and C♯'s, in every octave", fn: () => {
      // 3-5-7-9 at spacing 2: its Automatic ledgers are proximity templates
      // at C♯ (1) and B (11). C lies midway, one semitone from each and
      // three from the nearest lines, so it takes both (rule A, the
      // operator's choice, docs/planning/ledger-rule-consult.md).
      const cfg = config3579([
        { semiWithinOctave: 1, triggerPCs: [], triggerMode: "proximity" },
        { semiWithinOctave: 11, triggerPCs: [], triggerMode: "proximity" },
      ]);
      const range = { minSemi: -6, maxSemi: 30 };
      eqArr(CNBLedgerSet.ledgersFor(cfg, [0], range), [-1, 1], "C at 0");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [12], range), [11, 13], "C at 12");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [24], range), [23, 25], "C at 24");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [11], range), [11], "B at 11: its own ledger");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [13], range), [13], "C♯ at 13: its own ledger");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [10], range), [], "A♯ beside the A line");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [14], range), [], "D beside the D♯ line");
    }},

  { name: "own rules (session 70): the operator's 3-5-7-9 screenshot — every C takes B's and C♯'s ledgers, nothing across the staff", fn: () => {
      // A B ledger for C and B, a C♯ ledger for C and C♯. Before, the C at
      // 12 drew the C♯ ledger and a stray B ledger at 23, across four lines.
      const cfg = config3579([
        { semiWithinOctave: 11, triggerPCs: [0, 11], triggerMode: "override" },
        { semiWithinOctave: 1, triggerPCs: [0, 1], triggerMode: "override" },
      ]);
      for (const range of [{ minSemi: -6, maxSemi: 30 }, { minSemi: 0, maxSemi: 24 }]) {
        eqArr(CNBLedgerSet.ledgersFor(cfg, [0], range), [-1, 1], "C at 0");
        eqArr(CNBLedgerSet.ledgersFor(cfg, [12], range), [11, 13], "C at 12");
        eqArr(CNBLedgerSet.ledgersFor(cfg, [24], range), [23, 25], "C at 24");
      }
    }},

  { name: "proximity (session 70): the automatic 4-8 and 3-6-9 staffs give B the C ledger as they give it C♯", fn: () => {
      const auto = [{ semiWithinOctave: 0, triggerPCs: [], triggerMode: "proximity" }];
      const c48 = config48();
      c48.ledgers.templates = auto;
      const c369 = config369();
      c369.ledgers.templates = auto;
      const range = { minSemi: -6, maxSemi: 30 };
      for (const [name, cfg] of [["4-8", c48], ["3-6-9", c369]]) {
        eqArr(CNBLedgerSet.ledgersFor(cfg, [11], range), [12], `${name}: B`);
        eqArr(CNBLedgerSet.ledgersFor(cfg, [12], range), [12], `${name}: C`);
        eqArr(CNBLedgerSet.ledgersFor(cfg, [13], range), [12], `${name}: C♯`);
        eqArr(CNBLedgerSet.ledgersFor(cfg, [-1], range), [0], `${name}: the low B`);
      }
    }},

  { name: "ledgersFor (session 70): the default config's ledgers for semitones 0–24 are unchanged", fn: () => {
      const expected = { 0: [0], 1: [0], 2: [0, 2], 10: [10], 12: [12], 13: [12], 14: [12, 14], 22: [22], 24: [24] };
      const cfg = config48();
      for (let s = 0; s <= 24; s++) {
        for (const range of [{ minSemi: s - 12, maxSemi: s + 12 }, { minSemi: -6, maxSemi: 30 }]) {
          eqArr(CNBLedgerSet.ledgersFor(cfg, [s], range), expected[s] || [], `semitone ${s}`);
        }
      }
    }},

  { name: "ledgersFor (session 70): a note at the top or bottom of the range takes the ledgers a note in the middle takes", fn: () => {
      const cfg = config3579([
        { semiWithinOctave: 1, triggerPCs: [], triggerMode: "proximity" },
        { semiWithinOctave: 11, triggerPCs: [], triggerMode: "proximity" },
      ]);
      const range = { minSemi: 0, maxSemi: 24 };
      const middle = CNBLedgerSet.ledgersFor(cfg, [12], range);
      eqArr(CNBLedgerSet.ledgersFor(cfg, [24], range), middle.map(s => s + 12), "the top C");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [0], range), middle.map(s => s - 12), "the bottom C");
    }},

  // ── resolve: hygiene ───────────────────────────────────────────────────────

  { name: "resolve de-duplicates a ledger triggered by multiple notes", fn: () => {
      // C (pc 0) and C♯ (pc 1) both trigger the C ledger at 0.
      eqArr(CNBLedgerSet.resolve([0, 1], defs48(), STAFF_48), [0]);
    }},

  { name: "resolve returns sorted positions regardless of note order", fn: () => {
      eqArr(CNBLedgerSet.resolve([22, 0], defs48(), STAFF_48), [0, 22]);
    }},

  { name: "resolve with empty notes returns empty", fn: () => {
      eqArr(CNBLedgerSet.resolve([], defs48(), STAFF_48), []);
    }},

  { name: "ledgersFor: the ledgers render draws on a grid of that range (4-8: C, D, the in-gap C'', none for B)", fn: () => {
      const cfg = config48();
      const range = { minSemi: -4, maxSemi: 28 };
      eqArr(CNBLedgerSet.ledgersFor(cfg, [0], range), [0], "C");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [2], range), [0, 2], "D");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [11], range), [], "B");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [12], range), [12], "C'' in the staff's gap");
      eqArr(CNBLedgerSet.ledgersFor(cfg, [0, 12], range), [0, 12], "the octave pair");
      withSvgStub(svg => {
        const grid = CNBGrid.create(cfg, range);
        const g = CNBLedgerSet.render(svg, grid, cfg, [2], { centerX: 50 });
        eqArr(g.children.map(r => Number(r.getAttribute("y")) + Number(r.getAttribute("height")) / 2),
          [0, 2].map(s => grid.semiToY(s)), "render draws them");
      });
    }},

  // ── render (via DOM stub) ──────────────────────────────────────────────────

  { name: "render: appends a group with one rect per resolved ledger", fn: () => {
      withSvgStub(svg => {
        const cfg = config48();
        const grid = CNBGrid.create(cfg, { minSemi: -4, maxSemi: 28 });
        const g = CNBLedgerSet.render(svg, grid, cfg, [2], { centerX: 50 });
        assert(svg.children[0] === g, "group appended to parent");
        assert(g.getAttribute("class") === "cnb-ledger-set", "group class");
        assert(g.children.length === 2, "D shows ledgers at 0 and 2");
        for (const child of g.children) {
          assert(child.tag === "rect", "every ledger is a rounded rect");
        }
      });
    }},

  { name: "render: rects centered on semiToY and centerX, 0.2 staff spaces thick with fully rounded ends", fn: () => {
      withSvgStub(svg => {
        const cfg = config48();
        const grid = CNBGrid.create(cfg, { minSemi: -4, maxSemi: 28 });
        const g = CNBLedgerSet.render(svg, grid, cfg, [0], { centerX: 50, width: 40 });
        assert(g.children.length === 1, "C shows one ledger");
        const rect = g.children[0];
        const thickness = 0.2 * 4 * 16;                // the engine's 0.2 staff spaces
        assert(parseFloat(rect.getAttribute("height")) === thickness, "thickness 0.2 staff spaces");
        assert(parseFloat(rect.getAttribute("rx")) === thickness / 2, "rounded ends");
        assert(parseFloat(rect.getAttribute("y")) === grid.semiToY(0) - thickness / 2, "vertically centered on semi 0");
        assert(parseFloat(rect.getAttribute("x")) === 50 - 40 / 2, "horizontally centered on centerX");
        assert(parseFloat(rect.getAttribute("width")) === 40, "explicit width honored");
      });
    }},

  { name: "render: retired line settings are not read — every ledger is black, the default width 1.5 notehead widths", fn: () => {
      withSvgStub(svg => {
        const cfg = config48();
        cfg.ledgers.lineDefaults = { thicknessPct: 90, widthMultiplier: 3, color: "#00ff00", roundedEnds: false };
        cfg.ledgers.lineOverrides = { "0": { color: "#ff0000" } };
        const grid = CNBGrid.create(cfg, { minSemi: -4, maxSemi: 28 });
        const g = CNBLedgerSet.render(svg, grid, cfg, [0, 12], { centerX: 50 });
        assert(g.children.length === 2, "ledgers at 0 and 12");
        const shape = cfg.shapes["crotchet-minim"];
        const headWidth = shape.naturalWidth * (shape.semitoneHeight * grid.pxPerSemi) / shape.naturalHeight;
        for (const rect of g.children) {
          assert(rect.tag === "rect" && rect.getAttribute("fill") === "#000000", "black rect");
          assert(parseFloat(rect.getAttribute("height")) === 0.2 * 64, "0.2 staff spaces");
          assert(Math.abs(parseFloat(rect.getAttribute("width")) - 1.5 * headWidth) < 1e-9, "1.5 notehead widths");
        }
      });
    }},

  { name: "render: note on a staff line renders an empty group", fn: () => {
      withSvgStub(svg => {
        const cfg = config48();
        const grid = CNBGrid.create(cfg, { minSemi: -4, maxSemi: 28 });
        const g = CNBLedgerSet.render(svg, grid, cfg, [4], { centerX: 50 });
        assert(g.children.length === 0, "E on staff line: no ledgers");
      });
    }},

  { name: "render: default opts produce a positive width and column-padding centerX", fn: () => {
      withSvgStub(svg => {
        const cfg = config48();
        const grid = CNBGrid.create(cfg, { minSemi: -4, maxSemi: 28 });
        const g = CNBLedgerSet.render(svg, grid, cfg, [0]);
        const rect = g.children[0];
        const width = parseFloat(rect.getAttribute("width"));
        assert(width > 0, "default width computed from first shape");
        const paddingH = cfg.display.column.paddingH;
        const centerX = parseFloat(rect.getAttribute("x")) + width / 2;
        assert(centerX === paddingH + width / 2, "default centerX = paddingH + width/2");
      });
    }},

  { name: "render: grid range cropping does not change decisions (D near range floor)", fn: () => {
      withSvgStub(svg => {
        const cfg = config48();
        // Range starts at 0, so no staff line below semi 0 is visible — the
        // periodic staff expansion inside render() must still show D's C-ledger.
        const grid = CNBGrid.create(cfg, { minSemi: 0, maxSemi: 24 });
        const g = CNBLedgerSet.render(svg, grid, cfg, [2], { centerX: 50 });
        assert(g.children.length === 2, "ledgers at 0 and 2 despite cropped viewport");
      });
    }},

  // ── Axis path (set 014 s2, design §2.4) ───────────────────────────────────

  { name: "resolve (axis): override defs collapsing onto one axis position yield one ledger", fn: () => {
      const cfg = twinline({ pattern: [2, 9], templates: [
        { semiWithinOctave: 0, triggerPCs: [0, 1], triggerMode: "override" },
        { semiWithinOctave: 1, triggerPCs: [1], triggerMode: "override" },
      ] });
      const axis = CNBPitchAxis.create(cfg);
      const defs = CNBLedgerSet.buildDefs(cfg, { minSemi: 0, maxSemi: 11 });
      const staff = staffSemis(cfg);
      // C♯ (semi 1, axis 0) sits on both defs' shared position 0.
      eqArr(CNBLedgerSet.resolve([1], defs, staff, axis), [0], "one line, lowest def semitone");
      eqArr(CNBLedgerSet.resolve([1], defs, staff), [0, 1], "linear path keeps both");
    }},

  { name: "resolve (axis): proximity keeps the strict `<` — an exact tie adds no ledger", fn: () => {
      const templates = [{ semiWithinOctave: 7, triggerPCs: [], triggerMode: "proximity" }];
      const near = twinline({ pattern: [2, 9], templates });    // staff axis {1,5}
      const tie = twinline({ pattern: [4, 9], templates });     // staff axis {2,5}
      const range = { minSemi: 0, maxSemi: 11 };
      // F (semi 5, axis 3) vs G-ledger (axis 4): distance 1.
      eqArr(CNBLedgerSet.resolve([5], CNBLedgerSet.buildDefs(near, range), staffSemis(near),
        CNBPitchAxis.create(near)), [7], "closer than the nearest staff line (2) → shown");
      eqArr(CNBLedgerSet.resolve([5], CNBLedgerSet.buildDefs(tie, range), staffSemis(tie),
        CNBPitchAxis.create(tie)), [], "tie with staff line at axis 2 → not shown");
    }},

  { name: "resolve (axis, session 70): no octave gate, and no ledger across a staff line in axis positions", fn: () => {
      // Staff on D and A: axis lines 1 and 5, then 8 and 12. The B ledger
      // (semi 11, axis 6) answers C' (semi 12, axis 7) in the next axis
      // octave, with no line between them; the C ledger (semi 0, axis 0)
      // does not, across the lines at 1 and 5.
      const cfg = twinline({ pattern: [2, 9], templates: [
        { semiWithinOctave: 0, triggerPCs: [0], triggerMode: "override" },
        { semiWithinOctave: 11, triggerPCs: [0], triggerMode: "override" },
      ] });
      const axis = CNBPitchAxis.create(cfg);
      const defs = CNBLedgerSet.buildDefs(cfg, { minSemi: 0, maxSemi: 11 });   // defs at 0 and 11
      eqArr(CNBLedgerSet.resolve([12], defs, staffSemis(cfg), axis), [11], "C' takes B's ledger, not C's");
      eqArr(CNBLedgerSet.resolve([0], defs, staffSemis(cfg), axis), [0], "C takes its own");
      const range = { minSemi: 0, maxSemi: 24 };
      eqArr(CNBLedgerSet.ledgersFor(cfg, [24], range, axis), CNBLedgerSet.ledgersFor(cfg, [12], range, axis).map(s => s + 12),
        "a C at the top of the range takes what the C in the middle takes");
    }},

  { name: "resolve (axis): betweenness in axis coordinates — no ledger on a note that sits on a staff line", fn: () => {
      // F♯ (semi 6) shares axis 3 with the staff line at F (semi 5).
      const cfg = twinline({ pattern: [2, 5], templates: [
        { semiWithinOctave: 6, triggerPCs: [6], triggerMode: "override" },
      ] });
      const axis = CNBPitchAxis.create(cfg);
      const defs = CNBLedgerSet.buildDefs(cfg, { minSemi: 0, maxSemi: 11 });
      eqArr(CNBLedgerSet.resolve([6], defs, staffSemis(cfg), axis), [], "axis: note on staff position");
      eqArr(CNBLedgerSet.resolve([6], defs, staffSemis(cfg)), [6], "linear: semi 6 is not a staff line");
    }},

  { name: "render (axis): one line per axis position, 0.2 staff spaces of the axis thick, placed via semiToY", fn: () => {
      const cfg = twinline({ pattern: [2, 9], templates: [
        { semiWithinOctave: 0, triggerPCs: [0, 1], triggerMode: "override" },
        { semiWithinOctave: 1, triggerPCs: [1], triggerMode: "override" },
      ] });
      const grid = CNBGrid.create(cfg, { minSemi: -2, maxSemi: 16 });
      withSvgStub(svg => {
        const g = CNBLedgerSet.render(svg, grid, cfg, [1, 13], { centerX: 50, width: 40 });
        eq(g.children.length, 2, "one ledger per octave's shared position");
        const [low] = g.children;
        eq(low.getAttribute("height"), String(0.2 * 2 * 16), "0.2 × 2 axis units × 16 px");
        eq(Number(low.getAttribute("y")) + 0.2 * 16, grid.semiToY(1), "centered on the shared y");
      });
    }},

  // ── The staff extensions (session 94, lines-beyond-the-staff design §1) ──

  { name: "nominalHead: −2 to 2 on Kite 4-369; half its height either way on each oval, half a semitone lower on Oval-3-369, Oval-3-3579 and Oval-3-48 (their pitch point above the centre); −2 to 2 on Heart-4-369 and −2 to 1 on Para-3-3579", fn: () => {
      for (const [fixture, bottom, top] of [
        ["kite-4-369", -2, 2], ["oval-4-369", -2.1267, 2.1267], ["oval-3-369", -2.095, 1.095], ["oval-2-3579", -1.0634, 1.0634],
        ["oval-3-3579", -2.095, 1.095], ["oval-3-48", -2.095, 1.095], ["oval-4-48", -2.1267, 2.1267],
        ["heart-4-369", -2, 2], ["para-3-3579", -2, 1],
      ]) {
        const head = CNBLedgerSet.nominalHead(extended(fixture));
        near(head.bottom, bottom, `${fixture}: bottom`);
        near(head.top, top, `${fixture}: top`);
      }
    }},

  { name: "nominalHead: the mean of the twelve crotchet heads, a sized one among them; other durations do not enter", fn: () => {
      const cfg = extended("kite-4-369");
      cfg.noteheadRules.push({ name: "C small", priority: 99,
        match: { pitchClasses: [0], durations: "all", keys: "all" }, apply: { heightSemis: 1 } });
      cfg.noteheadRules.push({ name: "Minims tall", priority: 100,
        match: { pitchClasses: "all", durations: ["minim"], keys: "all" }, apply: { heightSemis: 8 } });
      const head = CNBLedgerSet.nominalHead(cfg);
      near(head.top, (11 * 2 + 0.5) / 12, "one head of 1 semitone among eleven of 4; minims do not enter");
      near(head.bottom, -head.top, "centred");
    }},

  { name: "lines: every row of the design's §1.5 tables, the whole group (D), line by line (B) and the gap ledgers, −24 to 48", fn: () => {
      const tables = designTables();
      deepEq(Object.keys(tables), ["Kite 4-369", "Oval-4-369", "Oval-3-3579", "Oval-3-48"], "the four notations");
      // The design's tables list these four; the others (sessions 101,
      // 107 and 108) are held by the fixture test below.
      for (const name of Object.keys(tables)) {
        const { fixture } = NOTATIONS[name];
        const group = extended(fixture), line = extended(fixture, { reveal: "line" });
        const rows = tables[name];
        let covered = 0;
        for (const row of rows) {
          for (let s = row.from; s <= row.to; s++) {
            covered++;
            const d = CNBLedgerSet.lines(group, s), b = CNBLedgerSet.lines(line, s);
            eqArr(d.continued, row.d, `${name} ${s}: D`);
            eqArr(b.continued, row.b, `${name} ${s}: B`);
            eqArr(d.gapLedgers, row.gap, `${name} ${s}: gap ledgers`);
          }
        }
        const [lo, hi] = rows.staff;
        eq(covered, 73 - (hi - lo + 1), `${name}: every pitch from −24 to 48 beyond the staff`);
        for (let s = lo; s <= hi; s++) eqArr(CNBLedgerSet.lines(group, s).continued, [], `${name} ${s}: within the staff`);
      }
    }},

  { name: "lines: floating \"wait\" leaves Kite 4-369's C at 0 and 24 with nothing; only the Cs, which float in its gaps, change", fn: () => {
      // On 4-369 every C beyond the staff is in the middle of a gap, its head
      // touching no line: it floats. Under "wait" it keeps the lines a note a
      // semitone nearer the staff takes; every other note is unchanged.
      const def = extended("kite-4-369"), wait = extended("kite-4-369", { floating: "wait" });
      for (let s = -39; s <= 48; s++) {
        if (((s % 12) + 12) % 12 === 0) continue;
        eqArr(CNBLedgerSet.lines(wait, s).continued, CNBLedgerSet.lines(def, s).continued, `semitone ${s}`);
      }
      for (const [s, byDefault, waiting] of [
        [0, [-9, -6, -3], []],
        [24, [27, 30, 33], []],
        [-12, [-21, -18, -15, -9, -6, -3], [-9, -6, -3]],
        [36, [27, 30, 33, 39, 42, 45], [27, 30, 33]],
        [48, [27, 30, 33, 39, 42, 45, 51, 54, 57], [27, 30, 33, 39, 42, 45]],
      ]) {
        eqArr(CNBLedgerSet.lines(def, s).continued, byDefault, `C at ${s}: the next group by default`);
        eqArr(CNBLedgerSet.lines(wait, s).continued, waiting, `C at ${s}: waits`);
      }
    }},

  { name: "lines: Oval-3-369's B below the staff reaches the next group, its head reaching 2 semitones below its pitch; C, on its ledger, waits (session 113)", fn: () => {
      const cfg = extended("oval-3-369");
      for (const [semi, continued] of [[0, []], [-1, [-9, -6, -3]], [-12, [-9, -6, -3]], [-13, [-21, -18, -15, -9, -6, -3]]]) {
        eqArr(CNBLedgerSet.lines(cfg, semi).continued, continued, `semitone ${semi}`);
      }
      eqArr(CNBLedgerSet.lines(cfg, -1).gapLedgers, [0], "B keeps C's ledger");
    }},

  { name: "lines: gapLedgersHold false lets Oval-3-48's B to D take the group beside their C ledger, and Oval-3-3579's C and C♯", fn: () => {
      for (const s of [-1, 0, 1, 2]) {
        const group = CNBLedgerSet.lines(extended("oval-3-48", { gapLedgersHold: false }), s);
        eqArr(group.continued, [-8, -4], `Oval-3-48 ${s}: D`);
        eqArr(group.gapLedgers, [0], `Oval-3-48 ${s}: its C ledger beside them`);
        eqArr(CNBLedgerSet.lines(extended("oval-3-48", { gapLedgersHold: false, reveal: "line" }), s).continued, [-4],
          `Oval-3-48 ${s}: B`);
        eqArr(CNBLedgerSet.lines(extended("oval-3-48"), s).continued, [], `Oval-3-48 ${s}: held by default`);
      }
      const free = extended("oval-3-3579", { gapLedgersHold: false });
      for (const s of [0, 1]) eqArr(CNBLedgerSet.lines(free, s).continued, [-9, -7, -5, -3], `Oval-3-3579 ${s}`);
      for (const s of [24, 25]) eqArr(CNBLedgerSet.lines(free, s).continued, [27, 29, 31, 33], `Oval-3-3579 ${s}`);
    }},

  { name: "lines: no continued lines without beyondStaff, with \"ledgers\", or under an enabled pitch axis; the gap ledgers are ledgersFor's", fn: () => {
      const plain = extended("oval-3-48");
      delete plain.ledgers.beyondStaff;
      const ledgers = extended("oval-3-48", { beyondStaff: "ledgers" });
      for (const cfg of [plain, ledgers]) {
        for (let s = -39; s <= 48; s++) {
          const got = CNBLedgerSet.lines(cfg, s);
          eqArr(got.continued, [], `semitone ${s}`);
          eqArr(got.gapLedgers, CNBLedgerSet.ledgersFor(cfg, [s], { minSemi: s - 12, maxSemi: s + 12 }), `semitone ${s}`);
        }
      }
      const axis = twinline({ pattern: [2, 9], templates: [{ semiWithinOctave: 0, triggerPCs: [0, 1], triggerMode: "override" }] });
      axis.ledgers.beyondStaff = "octave-pattern";
      for (let s = -24; s <= 36; s++) {
        const got = CNBLedgerSet.lines(axis, s);
        eqArr(got.continued, [], `axis ${s}`);
        eqArr(got.gapLedgers, CNBLedgerSet.ledgersFor(axis, [s], { minSemi: s - 12, maxSemi: s + 12 }, CNBPitchAxis.create(axis)),
          `axis ${s}: its ledgers`);
      }
    }},

  { name: "render: the continued lines in lineStyle (staff, ledgers, custom), the gap ledgers as ledgers; without lineStyle all as ledgers", fn: () => {
      const cfg = extended("oval-3-48");
      const grid = CNBGrid.create(cfg, { minSemi: -24, maxSemi: 12 });
      const space = 4 * grid.pxPerSemi;                     // 3-48: 4 semitones a staff space
      // D at −10 takes the continued lines −8 −4 and its C ledger at −12 (design §1.5).
      const draw = lineStyle => withSvgStub(svg =>
        CNBLedgerSet.render(svg, grid, cfg, [-10], { centerX: 50, width: 30, lineStyle }).children);
      const yOf = r => Number(r.getAttribute("y")) + Number(r.getAttribute("height")) / 2;
      const isRound = r => r.getAttribute("rx") !== null && r.getAttribute("rx") !== undefined;
      for (const [lineStyle, t, w, color] of [
        ["staff", 0.1, 40, "#000000"],
        [{ thickness: 0.3, color: "#aa0000", length: 3, join: true }, 0.3, 60, "#aa0000"],
      ]) {
        const rects = draw(lineStyle);
        eq(rects.length, 3, `${JSON.stringify(lineStyle)}: three lines`);
        const ledger = rects.filter(isRound);
        eq(ledger.length, 1, "the gap ledger, rounded");
        eq(yOf(ledger[0]), grid.semiToY(-12), "at C");
        eq(Number(ledger[0].getAttribute("width")), 30, "a ledger's length");
        const cont = rects.filter(r => !isRound(r));
        deepEq(cont.map(yOf), [-8, -4].map(s => grid.semiToY(s)), "the continued lines");
        for (const r of cont) {
          eq(r.getAttribute("class"), "cnb-continued-line", "classed");
          near(Number(r.getAttribute("height")), t * space, "thickness in staff spaces");
          near(Number(r.getAttribute("width")), w, "length in notehead widths (30 / 1.5 = 20 px a head)");
          eq(r.getAttribute("fill"), color, "colour");
        }
      }
      for (const rects of [draw("ledgers"), draw(undefined)]) {
        eq(rects.length, 3, "three lines");
        for (const r of rects) {
          assert(isRound(r), "as ledgers");
          eq(Number(r.getAttribute("width")), 30, "a ledger's length");
          near(Number(r.getAttribute("height")), 0.2 * space, "a ledger's thickness");
        }
      }
    }},

  { name: "continuedStyle: like the staff lines by default, like ledgers, or custom", fn: () => {
      deepEq(CNBLedgerSet.continuedStyle(), { thickness: 0.1, length: 2, color: "#000000", rounded: false }, "default");
      deepEq(CNBLedgerSet.continuedStyle("staff"), { thickness: 0.1, length: 2, color: "#000000", rounded: false }, "staff");
      deepEq(CNBLedgerSet.continuedStyle("ledgers"), { thickness: 0.2, length: 1.5, color: "#000000", rounded: true }, "ledgers");
      deepEq(CNBLedgerSet.continuedStyle({ thickness: 0.15, color: "#123456", length: 2.5, join: false }),
        { thickness: 0.15, length: 2.5, color: "#123456", rounded: false }, "custom");
    }},

  { name: "noteLedgers: the continued lines and the gap ledgers together, sorted", fn: () => {
      for (const { fixture } of Object.values(NOTATIONS)) {
        const cfg = extended(fixture);
        for (let s = -39; s <= 48; s++) {
          const { continued, gapLedgers } = CNBLedgerSet.lines(cfg, s);
          eqArr(CNBLedgerSet.noteLedgers(cfg, s), [...continued, ...gapLedgers].sort((a, b) => a - b), `${fixture} ${s}`);
        }
      }
      eqArr(CNBLedgerSet.noteLedgers(extended("oval-3-3579"), -12), [-13, -9, -7, -5, -3], "Oval-3-3579's C at −12");
    }},

  // The Trainer's fixture (design §7): written by
  // cnb/fixtures/lines-beyond-the-staff.mjs, held here to CNBLedgerSet entry by
  // entry, so a change of the rule fails until the fixture is written again.
  { name: "lines-beyond-the-staff.json: every notation's nominal head and, for every setting and semitone −39 … 48, its continued lines and gap ledgers are CNBLedgerSet's", fn: () => {
      const fixture = JSON.parse(readFileSync(path.join(ROOT, "cnb", "fixtures", "lines-beyond-the-staff.json"), "utf8"));
      deepEq(fixture.semitones, { from: -39, to: 48 }, "the range");
      deepEq(fixture.notations.map(n => n.name), Object.keys(NOTATIONS), "the nine notations, in order");
      const combinations = [];
      for (const reveal of ["group", "line"]) {
        for (const floating of ["next-group", "wait"]) {
          for (const gapLedgersHold of [true, false]) combinations.push({ reveal, floating, gapLedgersHold });
        }
      }
      for (const n of fixture.notations) {
        const { fixture: file } = NOTATIONS[n.name];
        eq(n.config, `cnb/fixtures/${file}-config.json`, `${n.name}: its config`);
        deepEq(n.nominalHead, CNBLedgerSet.nominalHead(extended(file)), `${n.name}: its nominal head`);
        deepEq(n.settings.map(({ reveal, floating, gapLedgersHold }) => ({ reveal, floating, gapLedgersHold })), combinations,
          `${n.name}: every combination of the settings`);
        for (const s of n.settings) {
          const cfg = extended(file, { reveal: s.reveal, floating: s.floating, gapLedgersHold: s.gapLedgersHold });
          deepEq(s.pitches.map(p => p.semi), [...Array(88).keys()].map(i => i - 39), `${n.name} ${s.reveal}/${s.floating}/${s.gapLedgersHold}: the semitones`);
          for (const p of s.pitches) {
            const where = `${n.name} ${s.reveal}/${s.floating}/${s.gapLedgersHold} at ${p.semi}`;
            const { continued, gapLedgers } = CNBLedgerSet.lines(cfg, p.semi);
            deepEq(p.continued, continued, `${where}: continued lines`);
            deepEq(p.gapLedgers, gapLedgers, `${where}: gap ledgers`);
          }
        }
      }
      // The fixtures' own settings are the first combination, and C at 0 on
      // 4-369 takes the group at −9 −6 −3 (design §1.5).
      const kite = fixture.notations.find(n => n.name === "Kite 4-369").settings[0];
      deepEq(kite.pitches.find(p => p.semi === 0).continued, [-9, -6, -3], "Kite 4-369's C at 0");
    }},

];

// ─── The staff extensions' fixtures and the design's tables ─────────────────

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

const NOTATIONS = {
  "Oval-4-369": { fixture: "oval-4-369" },
  "Oval-3-369": { fixture: "oval-3-369" },
  "Oval-2-3579": { fixture: "oval-2-3579" },
  "Oval-3-3579": { fixture: "oval-3-3579" },
  "Oval-3-48": { fixture: "oval-3-48" },
  "Oval-4-48": { fixture: "oval-4-48" },
  "Kite 4-369": { fixture: "kite-4-369" },
  "Heart-4-369": { fixture: "heart-4-369" },
  "Para-3-3579": { fixture: "para-3-3579" },
};

/** A reference fixture, loaded as the app loads it, with the staff extensions on and the given settings. */
function extended(fixture, settings = {}) {
  const raw = JSON.parse(readFileSync(path.join(ROOT, "cnb", "fixtures", `${fixture}-config.json`), "utf8"));
  const config = CNBConfigIO.mergeLoaded(raw).config;
  Object.assign(config.ledgers, { beyondStaff: "octave-pattern" }, settings);
  return config;
}

/**
 * The design's §1.5 tables (docs/planning/lines-beyond-the-staff-design.md,
 * between the tables.mjs markers): for each notation its rows, { from, to,
 * d, b, gap } in semitones, and `staff`, the staff's outer lines.
 */
function designTables() {
  const text = readFileSync(path.join(ROOT, "docs", "planning", "lines-beyond-the-staff-design.md"), "utf8")
    .replace(/\r\n/g, "\n");
  const block = text.split("<!-- tables.mjs: begin -->")[1].split("<!-- tables.mjs: end -->")[0];
  const num = t => Number(t.replace(/−/g, "-"));
  const list = cell => (cell.trim() === "—" ? [] : cell.trim().split(/\s+/).map(num));
  const out = {};
  let rows = null;
  for (const line of block.split("\n")) {
    const heading = line.match(/^#### (.+)$/);
    if (heading) { rows = out[heading[1]] = []; continue; }
    const staff = line.match(/^\| \*the staff, (−?\d+)–(−?\d+)\*/);
    if (staff) { rows.staff = [num(staff[1]), num(staff[2])]; continue; }
    const row = line.match(/^\| (−?\d+)(?:–(−?\d+))? [^|]*\|([^|]*)\|([^|]*)\|([^|]*)\|$/);
    if (!row) continue;
    const from = num(row[1]), to = row[2] === undefined ? from : num(row[2]);
    rows.push({ from, to, d: list(row[3]), b: list(row[4]), gap: list(row[5]) });
  }
  return out;
}

function near(a, b, msg) {
  // The design's figures are to a thousandth of a semitone.
  if (Math.abs(a - b) > 1e-3) throw new Error(`${msg || "near"}: expected ${b}, got ${a}`);
}

function deepEq(a, b, msg) { eqArr(a, b, msg); }

function eq(a, b, msg) {
  if (a !== b) throw new Error(`${msg || "eq"}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}

/** The 013 Twinline map with a given staff pattern and ledger templates. */
function twinline({ pattern, templates }) {
  const cfg = CNBConfig.createDefault();
  cfg.pitchAxis = {
    enabled: true,
    kind: "pitch-class-map-v1",
    octaveStride: 7,
    axisUnitsPerStaffSpace: 2,
    pitchClasses: [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6].map((position, pc) => ({ pc, position })),
  };
  cfg.staff.semitonePattern = pattern;
  cfg.staff.midpoint = 7;
  cfg.ledgers.templates = templates;
  return cfg;
}

/** The pattern expanded over octaves −1…1 (render()'s periodic expansion). */
function staffSemis(cfg) {
  return [-12, 0, 12].flatMap(o => cfg.staff.semitonePattern.map(s => s + o)).sort((a, b) => a - b);
}
