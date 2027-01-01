/**
 * cnb-config-tests.js — Unit tests for Module A (Config Schema)
 */

import { readFileSync } from "fs";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBLedgerSet } from "../src/cnb-ledger-set.js";

const KITE_FIXTURE = new URL("../fixtures/kite-4-369-config.json", import.meta.url);
/** Black, sky blue, puce and royal blue: the reference notations' colours, from C. */
const FOUR_COLOURS = ["#000000", "#50b4e9", "#cc79a7", "#725def"];

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function eq(a, b, msg) {
  if (a !== b) throw new Error(`${msg || "eq"}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}

function deepEq(a, b, msg) {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x !== y) throw new Error(`${msg || "deepEq"}: expected ${y}, got ${x}`);
}

function approx(a, b, msg, epsilon = 1e-9) {
  if (!(Math.abs(a - b) <= epsilon)) throw new Error(`${msg || "approx"}: expected ~${b}, got ${a}`);
}

export const tests = [

  // ── VERSION ───────────────────────────────────────────────────────────────
  { name: "VERSION is '1.0'", fn: () => eq(CNBConfig.VERSION, "1.0") },

  // ── createDefault ─────────────────────────────────────────────────────────
  { name: "createDefault() returns an object", fn: () => {
    const cfg = CNBConfig.createDefault();
    assert(cfg && typeof cfg === "object", "should be an object");
  }},
  { name: "createDefault() has version '1.0'", fn: () => {
    eq(CNBConfig.createDefault().version, "1.0");
  }},
  { name: "createDefault() has crotchet-minim shape", fn: () => {
    const cfg = CNBConfig.createDefault();
    assert("crotchet-minim" in cfg.shapes, "shapes should contain 'crotchet-minim'");
  }},
  { name: "createDefault() has staff pattern [4, 8]", fn: () => {
    deepEq(CNBConfig.createDefault().staff.semitonePattern, [4, 8]);
  }},
  { name: "createDefault() has 2 noteheadRules", fn: () => {
    eq(CNBConfig.createDefault().noteheadRules.length, 2);
  }},
  { name: "createDefault() returns a fresh copy each call", fn: () => {
    const a = CNBConfig.createDefault();
    const b = CNBConfig.createDefault();
    a.meta.configName = "MUTATED";
    eq(b.meta.configName, "Default 4-8 System", "mutation of one copy should not affect another");
  }},
  { name: "createDefault() passes validate()", fn: () => {
    const result = CNBConfig.validate(CNBConfig.createDefault());
    // Default config should have no errors (warnings about lilypondPath:null and empty label are OK)
    assert(result.valid, `Default config should be valid. Errors: ${result.errors.join("; ")}`);
  }},
  { name: "createDefault() has no stem settings, and a config carrying them still validates (session 34)", fn: () => {
    const def = CNBConfig.createDefault();
    for (const [section, key] of [["display", "stemThicknessPct"], ["display", "stemExtension"], ["engine", "stemThickness"]]) {
      assert(!(key in def[section]), `${section}.${key} is not a default`);
    }
    Object.assign(def.display, { stemThicknessPct: 26, stemExtension: 2.5 });
    def.engine.stemThickness = "0.1";
    assert(CNBConfig.validate(def).valid, "retired stem settings are ignored");
  }},

  { name: "validate: a key it does not know, at any depth, is a warning naming its path and the nearest known name (session 116)", fn: () => {
    const cfg = keysigConfig();
    cfg.stafff = {};
    cfg.staff.semitonePatern = [3, 6];
    cfg.display.label.sharpStyle.Raised = 1;
    cfg.shapes["my own name"] = { ...CNBConfig.clone(cfg.shapes["crotchet-minim"]), svgpath: "M 0 0" };
    cfg.shapes["crotchet-minim"].anchors.crotchetUp.z = 1;
    cfg.noteheadRules[1].apply.colour = "#ff0000";
    cfg.ledgers.beyondStaff = "octave-pattern";
    cfg.ledgers.lineStyle = { thickness: 0.1, color: "#000000", length: 2, join: true, colour: "red" };
    cfg.clef.glyphs.mine = { kind: "dozenal", anchorSemis: 3 };
    cfg.keys.keySignature.looks.flats = {};
    cfg.keys.keySignature.looks.spelled = { "C#": {}, "D♭": { added: [{ shape: "crotchet-minim", ofset: {} }] } };
    cfg.keys.keySignature.alternate = { heightSemis: 1 };
    const { valid, errors, warnings } = CNBConfig.validate(cfg);
    assert(valid, `never an error: ${errors}`);
    const got = warnings.map(w => /^(\S.*) is not a setting this version knows, and is not read: the nearest known name is "(.*)"$/.exec(w))
      .filter(Boolean).map(m => `${m[1]} → ${m[2]}`).sort();
    deepEq(got, [
      "stafff → staff",
      "staff.semitonePatern → semitonePattern",
      "display.label.sharpStyle.Raised → raise",
      "shapes.my own name.svgpath → svgPath",
      "shapes.crotchet-minim.anchors.crotchetUp.z → x",
      "noteheadRules[1].apply.colour → color",
      "ledgers.lineStyle.colour → color",
      "clef.glyphs.mine.anchorSemis → anchorSemi",
      "keys.keySignature.looks.flats → flat",
      "keys.keySignature.looks.spelled.C# → C♯",
      "keys.keySignature.looks.spelled.D♭.added[0].ofset → offset",
      "keys.keySignature.alternate.heightSemis → shape",
    ].sort(), "each path and its nearest name");
    const study = CNBConfig.createDefault();
    Object.assign(study, { $schema: "https://configurator.darndestdabbler.org/schemas/1.0/config.schema.json" });
    Object.assign(study.meta, { reproductionStudy: true, systemName: "A", systemCreator: "B", systemYear: 1900, sourceUrl: "" });
    assert(!CNBConfig.validate(study).warnings.some(w => w.includes("not a setting")), "$schema and the gallery's study fields are known");
  }},

  // ── validate — errors ─────────────────────────────────────────────────────
  { name: "validate: missing shape reference → error", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.noteheadRules[0].apply.shape = "nonexistent-shape";
    const result = CNBConfig.validate(cfg);
    assert(!result.valid, "should be invalid");
    assert(result.errors.some(e => e.includes("nonexistent-shape")), "should mention the missing shape");
  }},
  { name: "validate: staff pattern < 2 → error", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.staff.semitonePattern = [4];
    const result = CNBConfig.validate(cfg);
    assert(!result.valid, "should be invalid");
    assert(result.errors.some(e => e.includes("at least 2")), "should mention 2 staff lines");
  }},
  { name: "validate: fileSuffix without hyphen → error", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.meta.fileSuffix = "NoHyphen";
    const result = CNBConfig.validate(cfg);
    assert(!result.valid, "should be invalid");
    assert(result.errors.some(e => e.includes('fileSuffix')), "should mention fileSuffix");
  }},
  { name: "validate: fileSuffix empty string → no error", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.meta.fileSuffix = "";
    const result = CNBConfig.validate(cfg);
    assert(!result.errors.some(e => e.includes('fileSuffix')), "empty fileSuffix should not error");
  }},
  { name: "validate: bad hex in rule color → error", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.noteheadRules.push({
      name: "Bad hex",
      priority: 5,
      match: { pitchClasses: [0], durations: "all", keys: "all" },
      apply: { color: "notahex" },
    });
    const result = CNBConfig.validate(cfg);
    assert(!result.valid, "should be invalid");
    assert(result.errors.some(e => e.includes("notahex")), "should mention bad hex");
  }},
  { name: "validate: PC not covered by any rule → error", fn: () => {
    const cfg = CNBConfig.createDefault();
    // Replace the 'all' rule with one that only covers PCs 0-10
    cfg.noteheadRules = [
      {
        name: "Partial",
        priority: 0,
        match: { pitchClasses: [0,1,2,3,4,5,6,7,8,9,10], durations: "all", keys: "all" },
        apply: { shape: "crotchet-minim", hollow: false, color: null, offKeyMark: false },
      },
    ];
    const result = CNBConfig.validate(cfg);
    assert(!result.valid, "should be invalid");
    assert(result.errors.some(e => e.includes("11")), "should mention PC 11 as uncovered");
  }},
  { name: "validate: bad hex in a rule colour → error", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.noteheadRules[1].apply.color = "BADHEX";
    const result = CNBConfig.validate(cfg);
    assert(!result.valid, "should be invalid");
    assert(result.errors.some(e => e.includes("BADHEX")), "should mention BADHEX");
  }},
  { name: "createDefault: no palette; validate reads none (session 37)", fn: () => {
    const cfg = CNBConfig.createDefault();
    assert(!("palette" in cfg), "no palette section");
    cfg.palette = { colors: [{ pc: 0, hex: "BADHEX" }], cbSafeColors: [], schemeSymbols: { "#1B9E77": "x) (" } };
    const result = CNBConfig.validate(cfg);
    assert(!result.errors.some(e => /palette|BADHEX/i.test(e)), JSON.stringify(result.errors));
    deepEq(result.warnings.filter(w => /palette/i.test(w)).length, 1, "only that the key is not known (session 116): a load converts it");
  }},

  { name: "createDefault: the default notehead's stems are on its sides — the export attaches up at x 1, down at x −1 (session 40)", fn: async () => {
    // LilyPond reads an attachment relative to the notehead's extent, so x 1
    // puts the up stem's right edge on the notehead's right edge.
    const { CNBLilypond } = await import("../src/cnb-lilypond.js");
    const out = CNBLilypond.sectionA(CNBConfig.createDefault());
    for (const [key, x] of [["crotchet-up  ", 1], ["crotchet-down", -1], ["minim-up     ", 1], ["minim-down   ", -1]]) {
      const m = new RegExp(`\\(cons '${key} '\\((\\S+) \\. `).exec(out);
      assert(m && Number(m[1]) === x, `${key.trim()}: x ${m && m[1]}, want ${x}`);
    }
  }},

  // ── validate — warnings ───────────────────────────────────────────────────
  { name: "validate: empty notationLabel → warning", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.meta.notationLabel = "";
    const result = CNBConfig.validate(cfg);
    assert(result.warnings.some(w => w.includes("notationLabel")), "should warn about empty label");
  }},
  { name: "validate: shape with lilypondPath:null → warning", fn: () => {
    const result = CNBConfig.validate(CNBConfig.createDefault());
    // Default shape has lilypondPath:null
    assert(result.warnings.some(w => w.includes("lilypondPath")), "should warn about missing lilypondPath");
  }},
  { name: "validate: a shape nothing uses does not warn about its paths (session 36)", fn: () => {
    const cfg = CNBConfig.createDefault();
    const own = { ...cfg.shapes["crotchet-minim"], lilypondPath: "'((moveto 0 1) (lineto 1 0) (closepath))" };
    cfg.shapes.mine = own;
    cfg.noteheadRules[0].apply.shape = "mine";          // the built-in shape stays, unused
    const warnings = CNBConfig.validate(cfg).warnings;
    assert(!warnings.some(w => w.includes('"crotchet-minim"')), "unused shape silent: " + JSON.stringify(warnings));
    assert(!warnings.some(w => w.includes('"mine" has no lilypondPath')), "the used shape has its path");
    cfg.shapes.mine = { ...own, lilypondPath: null };
    assert(CNBConfig.validate(cfg).warnings.some(w => w.startsWith('Shape "mine" has no lilypondPath')), "a used shape still warns");
  }},
  { name: "validate: a shape used only for one duration, or only in one key with keys on, still warns", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.shapes["crotchet-minim"].lilypondPath = "'((moveto 0 1) (lineto 1 0) (closepath))";
    cfg.shapes.spare = { ...cfg.shapes["crotchet-minim"], lilypondPath: null };
    const warns = () => CNBConfig.validate(cfg).warnings.some(w => w.startsWith('Shape "spare" has no lilypondPath'));
    assert(!warns(), "unused: silent");
    cfg.noteheadRules.push({ name: "Breve", priority: 5, match: { pitchClasses: "all", durations: ["breve"], keys: "all" }, apply: { shape: "spare" } });
    assert(warns(), "used by the breve: warns");
    cfg.noteheadRules.pop();
    cfg.keys.definitions = [{ name: "G", pitchClasses: [0, 2, 4, 6, 7, 9, 11] }];
    cfg.noteheadRules.push({ name: "In G", priority: 5, match: { pitchClasses: [6], durations: "all", keys: ["G"] }, apply: { shape: "spare" } });
    assert(!warns(), "keys off: the key's rule draws nothing, silent");
    cfg.keys.enabled = true;
    assert(warns(), "keys on: used in G, warns");
  }},

  // ── merge ─────────────────────────────────────────────────────────────────
  { name: "merge: empty partial over default = structurally equal to default", fn: () => {
    const def = CNBConfig.createDefault();
    const merged = CNBConfig.merge(def, {});
    deepEq(merged, def);
  }},
  { name: "merge: changes pxPerSemi without affecting other display fields", fn: () => {
    const def = CNBConfig.createDefault();
    const merged = CNBConfig.merge(def, { display: { pxPerSemi: 20 } });
    eq(merged.display.pxPerSemi, 20, "pxPerSemi should be 20");
    eq(merged.display.column.paddingH, def.display.column.paddingH, "column padding unchanged");
    eq(merged.display.debugGrid, false, "debugGrid unchanged");
  }},
  { name: "merge: merging new noteheadRules replaces the array entirely", fn: () => {
    const def = CNBConfig.createDefault();
    const newRules = [{ name: "Only", priority: 0, match: { pitchClasses: "all", durations: "all", keys: "all" }, apply: { shape: "crotchet-minim", hollow: false, color: null, offKeyMark: false } }];
    const merged = CNBConfig.merge(def, { noteheadRules: newRules });
    eq(merged.noteheadRules.length, 1, "should have exactly 1 rule");
    eq(merged.noteheadRules[0].name, "Only");
  }},
  { name: "merge: nested display.label preserves unmodified sibling fields", fn: () => {
    const def = CNBConfig.createDefault();
    const merged = CNBConfig.merge(def, { display: { label: { fontSize: 30 } } });
    eq(merged.display.label.fontSize, 30, "fontSize changed");
    eq(merged.display.label.color, "#555555", "color unchanged");
    eq(merged.display.label.fontFamily, "Oswald", "fontFamily unchanged");
  }},
  { name: "merge: does not mutate base", fn: () => {
    const def = CNBConfig.createDefault();
    CNBConfig.merge(def, { display: { pxPerSemi: 99 } });
    eq(def.display.pxPerSemi, 16, "original base should be unmodified");
  }},
  { name: "merge: does not mutate partial", fn: () => {
    const def = CNBConfig.createDefault();
    const partial = { display: { pxPerSemi: 99 } };
    CNBConfig.merge(def, partial);
    eq(partial.display.pxPerSemi, 99, "partial should be unmodified");
    assert(!("debugGrid" in partial.display), "partial should not gain extra keys");
  }},

  // ── clone ─────────────────────────────────────────────────────────────────
  { name: "clone: mutating clone does not affect original", fn: () => {
    const orig = CNBConfig.createDefault();
    const copy = CNBConfig.clone(orig);
    copy.meta.configName = "MUTATED";
    eq(orig.meta.configName, "Default 4-8 System", "original unmodified");
  }},
  { name: "clone: deeply nested objects are independent", fn: () => {
    const orig = CNBConfig.createDefault();
    const copy = CNBConfig.clone(orig);
    copy.shapes["crotchet-minim"].displayName = "changed";
    eq(orig.shapes["crotchet-minim"].displayName, "Crotchet–Minim", "original shape unchanged");
  }},
  { name: "clone: arrays are independent", fn: () => {
    const orig = CNBConfig.createDefault();
    const copy = CNBConfig.clone(orig);
    copy.staff.semitonePattern.push(12);
    eq(orig.staff.semitonePattern.length, 2, "original array unchanged");
  }},

  // ── resolveNotehead ───────────────────────────────────────────────────────
  { name: "resolveNotehead: PC 0 → solid crotchet-minim (default 4-8 config)", fn: () => {
    const cfg = CNBConfig.createDefault();
    const r = CNBConfig.resolveNotehead(cfg, 0, "crotchet", null);
    eq(r.shape, "crotchet-minim");
    eq(r.hollow, false);
    eq(r.color, null);
    eq(r.offKeyMark, false);
  }},
  { name: "resolveNotehead: PC 1 (C♯) → hollow crotchet-minim", fn: () => {
    const cfg = CNBConfig.createDefault();
    const r = CNBConfig.resolveNotehead(cfg, 1, "crotchet", null);
    eq(r.shape, "crotchet-minim", "shape inherited from lower priority rule");
    eq(r.hollow, true, "hollow set by higher priority rule");
  }},
  { name: "resolveNotehead: PC 3, 6, 8, 10 are hollow (default 4-8)", fn: () => {
    const cfg = CNBConfig.createDefault();
    for (const pc of [3, 6, 8, 10]) {
      const r = CNBConfig.resolveNotehead(cfg, pc, "crotchet", null);
      eq(r.hollow, true, `PC ${pc} should be hollow`);
    }
  }},
  { name: "resolveNotehead: PC 0, 2, 4, 5, 7, 9, 11 are solid (default 4-8)", fn: () => {
    const cfg = CNBConfig.createDefault();
    for (const pc of [0, 2, 4, 5, 7, 9, 11]) {
      const r = CNBConfig.resolveNotehead(cfg, pc, "crotchet", null);
      eq(r.hollow, false, `PC ${pc} should be solid`);
    }
  }},
  { name: "resolveNotehead: higher priority wins over lower", fn: () => {
    const cfg = CNBConfig.createDefault();
    // Add a rule at priority 2 that overrides shape for PC 0
    cfg.shapes["special"] = { ...cfg.shapes["crotchet-minim"], displayName: "Special" };
    cfg.noteheadRules.push({
      name: "Special shape for C",
      priority: 2,
      match: { pitchClasses: [0], durations: "all", keys: "all" },
      apply: { shape: "special" },
    });
    const r = CNBConfig.resolveNotehead(cfg, 0, "crotchet", null);
    eq(r.shape, "special", "higher priority rule wins");
    eq(r.hollow, false, "hollow inherited from lower priority");
  }},
  { name: "resolveNotehead: partial apply inherits other fields", fn: () => {
    const cfg = CNBConfig.createDefault();
    // Add rule that only changes color for PC 5
    cfg.noteheadRules.push({
      name: "Color only",
      priority: 3,
      match: { pitchClasses: [5], durations: "all", keys: "all" },
      apply: { color: "#FF0000" },
    });
    const r = CNBConfig.resolveNotehead(cfg, 5, "crotchet", null);
    eq(r.shape, "crotchet-minim", "shape inherited");
    eq(r.hollow, false, "hollow inherited");
    eq(r.color, "#FF0000", "color from new rule");
  }},

  // ── notehead size (session 22) ────────────────────────────────────────────
  { name: "resolveNotehead: heightSemis / widthSemis default to null (the shape's own size)", fn: () => {
    const cfg = CNBConfig.createDefault();
    for (let pc = 0; pc < 12; pc++) {
      const r = CNBConfig.resolveNotehead(cfg, pc, "crotchet", null);
      eq(r.heightSemis, null, `pc ${pc} height`);
      eq(r.widthSemis, null, `pc ${pc} width`);
    }
  }},
  { name: "resolveNotehead: heightSemis / widthSemis merge cumulatively and inherit", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.noteheadRules.push(
      { name: "big sharps", priority: 2, match: { pitchClasses: [1, 3], durations: "all", keys: "all" },
        apply: { heightSemis: 3, widthSemis: 4 } },
      { name: "narrow D#", priority: 3, match: { pitchClasses: [3], durations: "all", keys: "all" },
        apply: { widthSemis: 2 } },
    );
    const cs = CNBConfig.resolveNotehead(cfg, 1, "crotchet", null);
    eq(cs.heightSemis, 3, "C# height"); eq(cs.widthSemis, 4, "C# width");
    const ds = CNBConfig.resolveNotehead(cfg, 3, "crotchet", null);
    eq(ds.heightSemis, 3, "D# height inherited"); eq(ds.widthSemis, 2, "D# width overridden");
    eq(ds.hollow, true, "other fields unaffected");
    const c = CNBConfig.resolveNotehead(cfg, 0, "crotchet", null);
    eq(c.heightSemis, null, "C unsized"); eq(c.widthSemis, null, "C unsized");
  }},
  { name: "validate: a non-finite or non-positive heightSemis / widthSemis is an error naming the rule", fn: () => {
    for (const bad of [0, -1, NaN, Infinity, "2", null]) {
      const cfg = CNBConfig.createDefault();
      cfg.noteheadRules[1].apply.heightSemis = bad;
      cfg.noteheadRules[1].apply.widthSemis = bad;
      const v = CNBConfig.validate(cfg);
      eq(v.valid, false, `${JSON.stringify(bad)} invalid`);
      assert(v.errors.some(e => e.includes('"Sharps are hollow"') && e.includes("apply.heightSemis")), `height error for ${bad}: ${v.errors}`);
      assert(v.errors.some(e => e.includes('"Sharps are hollow"') && e.includes("apply.widthSemis")), `width error for ${bad}: ${v.errors}`);
    }
  }},
  { name: "validate: heightSemis / widthSemis outside 0.25–4 warn; inside, no warning", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.noteheadRules[1].apply.heightSemis = 0.2;
    cfg.noteheadRules[1].apply.widthSemis = 5;
    const v = CNBConfig.validate(cfg);
    eq(v.valid, true, "out-of-range sizes still valid");
    assert(v.warnings.some(w => w.includes('"Sharps are hollow"') && w.includes("apply.heightSemis")), "height warning");
    assert(v.warnings.some(w => w.includes('"Sharps are hollow"') && w.includes("apply.widthSemis")), "width warning");
    const ok = CNBConfig.createDefault();
    ok.noteheadRules[1].apply.heightSemis = 0.25;
    ok.noteheadRules[1].apply.widthSemis = 4;
    const w = CNBConfig.validate(ok);
    eq(w.valid, true, "in range valid");
    assert(!w.warnings.some(x => x.includes("Semis")), `no size warning: ${w.warnings}`);
  }},

  { name: "resolveNotehead: duration matching (rule for crotchet only)", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.noteheadRules.push({
      name: "Crotchet only hollow",
      priority: 5,
      match: { pitchClasses: [0], durations: ["crotchet"], keys: "all" },
      apply: { hollow: true },
    });
    const crotchet = CNBConfig.resolveNotehead(cfg, 0, "crotchet", null);
    const minim    = CNBConfig.resolveNotehead(cfg, 0, "minim", null);
    eq(crotchet.hollow, true,  "crotchet should be hollow");
    eq(minim.hollow,    false, "minim should not be hollow (rule doesn't match)");
  }},
  { name: "resolveNotehead: durations and keys left out are all of them; an empty list is none (session 124)", fn: () => {
    const hollowIn = (match, duration, key) => {
      const cfg = CNBConfig.createDefault();
      cfg.noteheadRules.push({ name: "Hollow", priority: 5, match: { pitchClasses: [0], ...match }, apply: { hollow: true } });
      return CNBConfig.resolveNotehead(cfg, 0, duration, key).hollow;
    };
    for (const match of [{ keys: "all" }, { durations: "all" }, {}]) {
      for (const duration of ["crotchet", "breve"]) {
        for (const key of [null, "G"]) eq(hollowIn(match, duration, key), true, `${JSON.stringify(match)} ${duration} ${key}`);
      }
    }
    eq(hollowIn({ durations: ["minim"] }, "crotchet", null), false, "the durations written still count");
    eq(hollowIn({ keys: ["G"] }, "crotchet", null), false, "the keys written still count");
    eq(hollowIn({ durations: [] }, "crotchet", null), false, "no durations");
    eq(hollowIn({ keys: [] }, "crotchet", "G"), false, "no keys");
  }},
  { name: "validate: a rule that leaves out its pitch classes matches nothing, and is warned of by name (session 124)", fn: () => {
    const cfg = CNBConfig.createDefault();
    const before = CNBConfig.validate(cfg).warnings;
    cfg.noteheadRules.push({ name: "Whose?", priority: 5, match: { durations: "all", keys: "all" }, apply: { color: "#cc0000" } });
    eq(CNBConfig.resolveNotehead(cfg, 0, "crotchet", null).color, null, "no note takes it");
    const { valid, warnings } = CNBConfig.validate(cfg);
    eq(valid, true, "the export is not blocked");
    const added = warnings.filter(w => !before.includes(w));
    eq(added.length, 1, "one warning");
    assert(added[0].includes('Rule "Whose?"') && added[0].includes("match.pitchClasses"), added[0]);
    cfg.noteheadRules[2].match = { pitchClasses: [] };
    eq(CNBConfig.validate(cfg).warnings.length, before.length, "an empty list says what it means");
  }},
  { name: "resolveNotehead: 'all' match.pitchClasses matches every PC", fn: () => {
    const cfg = CNBConfig.createDefault();
    // The default rule has pitchClasses: "all" — verify it hits all 12
    for (let pc = 0; pc < 12; pc++) {
      const r = CNBConfig.resolveNotehead(cfg, pc, "crotchet", null);
      assert(r.shape !== undefined, `PC ${pc} should resolve a shape`);
    }
  }},

  // ── paletteToRules (session 37) ───────────────────────────────────────────
  { name: "paletteToRules: a config without a palette comes back as it is", fn: () => {
    const cfg = CNBConfig.createDefault();
    assert(CNBConfig.paletteToRules(cfg) === cfg, "same object");
  }},
  { name: "paletteToRules: each non-black colour becomes a rule below every existing rule; the palette goes", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.palette = {
      name: "Two", useCBSafe: true, schemeSymbols: {},
      colors: [{ pc: 0, hex: "#FF0000", name: "Red" }, { pc: 1, hex: "#00ff00" }, { pc: 2, hex: "#ff0000" }, { pc: 3, hex: "#000000" }],
      cbSafeColors: [{ pc: 0, hex: "#CC0000" }],
    };
    const before = JSON.stringify(cfg);
    const out = CNBConfig.paletteToRules(cfg);
    eq(JSON.stringify(cfg), before, "input unchanged");
    assert(!("palette" in out), "palette gone");
    eq(out.noteheadRules.length, 4, "two colour rules added");
    deepEq(out.noteheadRules[0], { name: "Colour Red", priority: 0, match: { pitchClasses: [0, 2], durations: "all", keys: "all" }, apply: { color: "#FF0000" } }, "red rule");
    deepEq(out.noteheadRules[1].match.pitchClasses, [1], "green pcs");
    eq(out.noteheadRules[1].name, "Colour #00ff00", "unnamed colour named by hex");
    eq(out.noteheadRules[2].name, "Default", "existing rules follow");
    deepEq(out.noteheadRules.map(r => r.priority), [0, 1, 2, 3], "existing raised above, order kept");
    for (let pc = 0; pc < 12; pc++) {
      const want = { 0: "#FF0000", 1: "#00ff00", 2: "#FF0000" }[pc] ?? null;
      eq(CNBConfig.resolveNotehead(out, pc, "crotchet", null).color, want, `pc ${pc} (primary colours, not the colour-blind set)`);
    }
  }},
  { name: "paletteToRules: an explicit rule colour still wins; color:null (use the palette) is dropped", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.palette = { colors: [{ pc: 0, hex: "#ff0000" }, { pc: 1, hex: "#ff0000" }] };
    cfg.noteheadRules.push({ name: "Blue C", priority: 5, match: { pitchClasses: [0], durations: "all", keys: "all" }, apply: { color: "#0000ff" } });
    const out = CNBConfig.paletteToRules(cfg);
    eq(CNBConfig.resolveNotehead(out, 0, "crotchet", null).color, "#0000ff", "explicit wins");
    eq(CNBConfig.resolveNotehead(out, 1, "crotchet", null).color, "#ff0000", "palette shows through the Default's color:null");
    assert(!("color" in out.noteheadRules.find(r => r.name === "Default").apply), "color:null dropped");
  }},
  { name: "paletteToRules: Kite 4-369 previews as before for every pitch class × duration", fn: () => {
    // The fixture as saved before session 37: its colours in a palette (the
    // colour-blind set the same), the Default saying color:null ("use the
    // palette"), and no colour rules.
    const converted = JSON.parse(readFileSync(KITE_FIXTURE, "utf8"));
    const kite = CNBConfig.clone(converted);
    kite.noteheadRules = kite.noteheadRules.filter(r => !(Object.keys(r.apply).length === 1 && "color" in r.apply));
    kite.noteheadRules.find(r => r.match.pitchClasses === "all").apply.color = null;
    const colors = [...Array(12).keys()].map(pc => ({ pc, hex: CNBConfig.resolveNotehead(converted, pc, "crotchet", null).color || "#000000" }));
    kite.palette = { name: "Kite CB-safe (skyblue/rose/black)", colors, cbSafeColors: colors, useCBSafe: false,
      schemeSymbols: { "#50b4e9": "skyblue-50b4e9", "#cc79a7": "rose-cc79a7" } };
    eq(new Set(colors.map(c => c.hex)).size, 3, "three colours, black among them");
    const was = (pc, d) => {
      const c = CNBConfig.resolveNotehead(kite, pc, d, null).color;
      if (c !== null) return c;
      const e = kite.palette.colors.find(x => x.pc === pc);
      return e && e.hex.toLowerCase() !== "#000000" ? e.hex : null;
    };
    const out = CNBConfig.paletteToRules(kite);
    for (const { name } of kite.durations.definitions) {
      for (let pc = 0; pc < 12; pc++) {
        const got = CNBConfig.resolveNotehead(out, pc, name, null);
        eq(got.color, was(pc, name), `pc ${pc} ${name}`);
        const old = CNBConfig.resolveNotehead(kite, pc, name, null);
        assert(got.shape === old.shape && got.hollow === old.hollow, `pc ${pc} ${name} look kept`);
      }
    }
    const looks = (rules) => rules.map(r => [r.match, r.apply]);
    const own = converted.noteheadRules, isColour = r => Object.keys(r.apply).join() === "color";
    deepEq(looks(out.noteheadRules), looks([...own.filter(isColour), ...own.filter(r => !isColour(r))]),
      "the fixture's rules, the colours below the others");
  }},
  { name: "createDefault: the engine has no useAccessibleColors (retired, session 37)", fn: () => {
    assert(!("useAccessibleColors" in CNBConfig.createDefault().engine), "retired");
  }},
  { name: "createDefault: durations.repeatOverlap is 1/3; engine.multinotePadding is retired (session 58)", fn: () => {
    const def = CNBConfig.createDefault();
    approx(def.durations.repeatOverlap, 1 / 3, "1/3 of a head's width");
    assert(!("multinotePadding" in def.engine), "multinotePadding retired");
  }},
  { name: "validate: durations.repeatOverlap is a number from 0 up to 1; a saved multinotePadding is not read", fn: () => {
    for (const v of [0, 0.25, 1 / 3, 0.99]) {
      const cfg = CNBConfig.createDefault();
      cfg.durations.repeatOverlap = v;
      deepEq(CNBConfig.validate(cfg).errors, [], `${v} is valid`);
    }
    for (const v of [1, -0.1, 1.5, "0.3", NaN, Infinity, null]) {
      const cfg = CNBConfig.createDefault();
      cfg.durations.repeatOverlap = v;
      const { valid, errors } = CNBConfig.validate(cfg);
      assert(!valid && errors.some(e => e.includes("durations.repeatOverlap")), `${String(v)} is an error naming the field`);
    }
    const old = CNBConfig.createDefault();
    old.engine.multinotePadding = "(display 1)";
    deepEq(CNBConfig.validate(old).errors, [], "a carried multinotePadding is not read");
  }},
  { name: "validate: durations.breveStyle is left out, single, double or tied (session 75)", fn: () => {
    assert(!("breveStyle" in CNBConfig.createDefault().durations), "the default leaves it out");
    for (const v of [undefined, "single", "double", "tied"]) {
      const cfg = CNBConfig.createDefault();
      cfg.durations.breveStyle = v;
      deepEq(CNBConfig.validate(cfg).errors, [], `${String(v)} is valid`);
    }
    for (const v of ["Tied", "triple", null, 2, ""]) {
      const cfg = CNBConfig.createDefault();
      cfg.durations.breveStyle = v;
      const { valid, errors } = CNBConfig.validate(cfg);
      assert(!valid && errors.some(e => e.includes("durations.breveStyle")), `${String(v)} is an error naming the field`);
    }
  }},

  // ── pctToPx ───────────────────────────────────────────────────────────────
  { name: "pctToPx(20, 16) = 3.2",  fn: () => approx(CNBConfig.pctToPx(20,  16), 3.2,  "pctToPx(20,16)") },
  { name: "pctToPx(100, 16) = 16",  fn: () => approx(CNBConfig.pctToPx(100, 16), 16,   "pctToPx(100,16)") },
  { name: "pctToPx(0, 16) = 0",     fn: () => approx(CNBConfig.pctToPx(0,   16), 0,    "pctToPx(0,16)") },
  { name: "pctToPx(40, 20) = 8",    fn: () => approx(CNBConfig.pctToPx(40,  20), 8,    "pctToPx(40,20)") },
  { name: "pctToPx(26, 16) = 4.16", fn: () => approx(CNBConfig.pctToPx(26,  16), 4.16, "pctToPx(26,16)") },

  // ── Clef section (set 009): defaults, merge, validation ──────────────────

  { name: "clef: default config has clef section — disabled, no active, empty glyphs, paddingH 12", fn: () => {
    const cfg = CNBConfig.createDefault();
    eq(cfg.clef.enabled, false, "enabled");
    eq(cfg.clef.active, null, "active");
    eq(Object.keys(cfg.clef.glyphs).length, 0, "glyphs empty");
    eq(cfg.clef.gutter.paddingH, 12, "gutter padding");
  }},

  { name: "clef: merge — config predating the clef section gains the default-off clef", fn: () => {
    const old = CNBConfig.createDefault();
    delete old.clef;
    const merged = CNBConfig.merge(CNBConfig.createDefault(), old);
    eq(merged.clef.enabled, false, "clef restored default-off");
  }},

  { name: "clef: validate — default (disabled) config produces no clef errors or warnings", fn: () => {
    const result = CNBConfig.validate(CNBConfig.createDefault());
    assert(result.valid, "default config valid");
    assert(!result.errors.some(e => /clef/i.test(e)), "no clef errors");
    assert(!result.warnings.some(w => /clef/i.test(w)), "no clef warnings");
  }},

  { name: "clef: validate — enabled without active is an error", fn: () => {
    const cfg = clefConfig();
    cfg.clef.active = null;
    const result = CNBConfig.validate(cfg);
    assert(result.errors.some(e => e.includes("clef.active names no glyph")), "error emitted");
  }},

  { name: "clef: validate — active referencing an unknown glyph is an error", fn: () => {
    const cfg = clefConfig();
    cfg.clef.active = "nope";
    const result = CNBConfig.validate(cfg);
    assert(result.errors.some(e => e.includes('unknown clef glyph "nope"')), "error emitted");
  }},

  { name: "clef: validate — well-formed enabled clef adds no errors", fn: () => {
    const result = CNBConfig.validate(clefConfig());
    assert(result.valid, "valid: " + result.errors.join("; "));
  }},

  { name: "clef: validate — FLOAT anchorSemi is accepted (s1 anchoring decision)", fn: () => {
    // Surveyed clef designs (Bravura gClef top +1.392 staff-spaces above
    // the top line, Clairnote fractional glyph extents) need non-integer
    // anchors, so anchorSemi is validated as any finite number.
    const result = CNBConfig.validate(clefConfig({ anchorSemi: 22.784 }));
    assert(result.valid, "float anchor valid: " + result.errors.join("; "));
    assert(!result.warnings.some(w => /anchorSemi/.test(w)), "no anchor warning in range");
  }},

  { name: "clef: validate — missing/non-numeric anchorSemi is an error", fn: () => {
    const result = CNBConfig.validate(clefConfig({ anchorSemi: undefined }));
    assert(result.errors.some(e => e.includes("no numeric anchorSemi")), "error emitted");
  }},

  { name: "clef: validate — anchorSemi far outside typical range is a warning, not an error", fn: () => {
    const result = CNBConfig.validate(clefConfig({ anchorSemi: 100 }));
    assert(result.valid, "still valid");
    assert(result.warnings.some(w => w.includes("far outside the typical range")), "warning emitted");
  }},

  { name: "clef: validate — glyph kind missing svgPath / dimensions is an error", fn: () => {
    const result = CNBConfig.validate(clefConfig({ svgPath: "", naturalHeight: 0 }));
    assert(result.errors.some(e => e.includes("has no svgPath")), "svgPath error");
    assert(result.errors.some(e => e.includes("positive natural dimensions")), "dimensions error");
  }},

  { name: "clef: validate — text kind requires text and positive textHeightSemis", fn: () => {
    const bad = CNBConfig.validate(clefConfig({ kind: "text", text: "", textHeightSemis: 0 }));
    assert(bad.errors.some(e => e.includes("has no text")), "text error");
    assert(bad.errors.some(e => e.includes("positive textHeightSemis")), "height error");
    const good = CNBConfig.validate(clefConfig({ kind: "text", text: "4", textHeightSemis: 5 }));
    assert(good.valid, "text entry valid: " + good.errors.join("; "));
  }},

  { name: "clef: validate — unknown kind is an error", fn: () => {
    const result = CNBConfig.validate(clefConfig({ kind: "hologram" }));
    assert(result.errors.some(e => e.includes('unknown kind "hologram"')), "error emitted");
    assert(result.errors.some(e => e.includes('"dozenal"')), "the message names the dozenal kind");
  }},

  { name: "clef: validate — the dozenal kind needs no path, size or anchor", fn: () => {
    const config = CNBConfig.createDefault();
    config.clef = { ...config.clef, enabled: true, active: "dozenal",
      glyphs: { dozenal: { kind: "dozenal", displayName: "Dozenal" } } };
    const result = CNBConfig.validate(config);
    assert(result.valid, "dozenal clef valid: " + result.errors.join("; "));
    assert(!result.warnings.some(w => /clef/i.test(w)), "no clef warnings: " + result.warnings.join("; "));
  }},

  { name: "clef: validate — the dozenal clef's semitoneHeight is a positive number, or none or null for automatic (session 59)", fn: () => {
    const dozenal = (extra) => {
      const config = CNBConfig.createDefault();
      config.clef = { ...config.clef, enabled: true, active: "dozenal",
        glyphs: { dozenal: { kind: "dozenal", displayName: "Dozenal", ...extra } } };
      return CNBConfig.validate(config);
    };
    assert(dozenal({ semitoneHeight: null }).valid, "null is automatic");
    assert(dozenal({ semitoneHeight: 8 }).valid, "a number");
    for (const bad of [0, -2, "8"]) {
      assert(dozenal({ semitoneHeight: bad }).errors.some(e => e.includes("positive semitoneHeight")),
        "error for " + JSON.stringify(bad));
    }
  }},

  { name: "clef: validate — a glyph's null semitoneHeight needs staffSpaceUnits (session 59)", fn: () => {
    assert(CNBConfig.validate(clefConfig({ semitoneHeight: null, staffSpaceUnits: 250 })).valid,
      "automatic with staffSpaceUnits");
    assert(CNBConfig.validate(clefConfig({ semitoneHeight: null })).errors
      .some(e => e.includes("positive natural dimensions / semitoneHeight")), "automatic without them");
    assert(CNBConfig.validate(clefConfig({ semitoneHeight: null, staffSpaceUnits: 0 })).errors
      .some(e => e.includes("positive natural dimensions / semitoneHeight")), "zero units");
  }},

  { name: "clef: validate — a glyph's reference is a point of finite numbers (session 59)", fn: () => {
    assert(CNBConfig.validate(clefConfig({ reference: { x: 0, y: -12.5 } })).valid, "a point");
    for (const bad of [null, 3, { x: 1 }, { x: 1, y: "2" }, { x: NaN, y: 0 }]) {
      assert(CNBConfig.validate(clefConfig({ reference: bad })).errors
        .some(e => e.includes("has a reference that is not a point")), "error for " + JSON.stringify(bad));
    }
  }},

  { name: "clef: validate — wrong-typed clef.glyphs reports errors instead of throwing", fn: () => {
    for (const badGlyphs of [42, "map", [1, 2]]) {
      const cfg = clefConfig();
      cfg.clef.glyphs = badGlyphs;
      const result = CNBConfig.validate(cfg);
      assert(result.errors.some(e => e.includes("clef.glyphs must be an object map")),
        "glyphs type error for " + JSON.stringify(badGlyphs));
      assert(result.errors.some(e => e.includes("unknown clef glyph")),
        "active unresolvable for " + JSON.stringify(badGlyphs));
    }
  }},

  { name: "clef: validate — null/primitive glyph definition reports an error instead of throwing", fn: () => {
    for (const badDef of [null, 7, "glyph"]) {
      const cfg = clefConfig();
      cfg.clef.glyphs["test-clef"] = badDef;
      const result = CNBConfig.validate(cfg);
      assert(result.errors.some(e => e.includes('Clef glyph "test-clef" is not an object')),
        "def type error for " + JSON.stringify(badDef));
    }
  }},

  { name: "clef: validate — a clef section that is not an object is an error, no throw (session 116)", fn: () => {
    for (const badClef of [7, "on", [true], null]) {
      const cfg = CNBConfig.createDefault();
      cfg.clef = badClef;
      const result = CNBConfig.validate(cfg);
      deepEq(result.errors, [`clef must be an object (got ${JSON.stringify(badClef)})`], "the one error");
    }
  }},

  { name: "clef: validate — non-string active (enabled) reports the no-glyph error, no throw", fn: () => {
    const cfg = clefConfig();
    cfg.clef.active = 3;
    const result = CNBConfig.validate(cfg);
    assert(result.errors.some(e => e.includes("clef.active names no glyph")), "error emitted");
  }},

  { name: "clef: validate — gutter.paddingH must be a finite non-negative number when enabled", fn: () => {
    for (const bad of [-4, NaN, "12", Infinity]) {
      const result = CNBConfig.validate(clefConfig({}, { gutter: { paddingH: bad } }));
      assert(result.errors.some(e => e.includes("clef.gutter.paddingH must be a finite non-negative number")),
        "paddingH error for " + String(bad));
    }
    const zero = CNBConfig.validate(clefConfig({}, { gutter: { paddingH: 0 } }));
    assert(zero.valid, "paddingH 0 valid");
    const absent = CNBConfig.validate(clefConfig({}, { gutter: undefined }));
    assert(absent.valid, "absent gutter valid (renderer defaults 12)");
    const nonObject = CNBConfig.validate(clefConfig({}, { gutter: "wide" }));
    assert(nonObject.errors.some(e => e.includes("clef.gutter must be an object")), "gutter type error");
  }},

  // ── keys.keySignature (set 010) ───────────────────────────────────────────

  { name: "keysig: default config has keySignature section — disabled, no style (session 54), scale-from-tonic placement, gold separator", fn: () => {
    const ks = CNBConfig.createDefault().keys.keySignature;
    eq(ks.enabled, false, "enabled");
    assert(!("style" in ks), "style is retired: the model's defaults are the notehead signature (session 54)");
    eq(ks.placement.rule, "scale-from-tonic", "placement rule (s1 decision D1)");
    eq(ks.placement.tonicOctave, null, "tonicOctave auto");
    eq(ks.separator.enabled, true, "separator on");
    eq(ks.separator.color, "#ffd42a", "engine cnb:gold");
    eq(ks.separator.thicknessPct, 160, "separator thickness (0.4 staff-space at sps 4 — engine bar, s2 UAT measurement)");
    eq(ks.separator.extentSemis, 12, "±1 octave like the engine bar");
    assert(!("gutter" in ks), "no gutter setting: the spacing is the engine's (session 34)");
    // No per-style config subsections (the simple-mark styles were removed
    // at the task owner's s2 UAT direction; s2-uat.md).
    assert(!("dot" in ks) && !("intervalBlocks" in ks) && !("staggeredLedgers" in ks),
      "no simple-mark style subsections");
  }},

  { name: "keysig: the designer's settings (session 48) default to today's signature, and a config without them gains them on merge", fn: () => {
    const ks = CNBConfig.createDefault().keys.keySignature;
    eq(ks.notes, "all", "the whole scale");
    eq(ks.upperTonic, true, "the tonic an octave up");
    deepEq(ks.looks, { all: {}, natural: {}, flat: {}, sharp: {}, line: {}, space: {}, spelled: {} }, "every mark looks like its notehead");
    eq(ks.columnGap, 0, "no gap between the columns (session 64)");
    eq(ks.stacking, "degrees", "stacked sevenths");
    eq(ks.heights, "window", "under the cycle of fifths, heights in a window (session 54)");
    deepEq(ks.window, { sharp: 0, flat: 0 }, "the window not raised");
    deepEq(ks.alternate, {}, "every second stack as the others");
    eq(ks.columns, "right", "stacks go to the right");
    eq(ks.placement.position, "middle", "in the middle of the staff");
    eq(ks.separator.shareThickness, true, "several stems share the thickness");
    const old = CNBConfig.createDefault();
    for (const f of ["notes", "upperTonic", "looks", "columnGap", "stacking", "heights", "window", "alternate", "columns"]) delete old.keys.keySignature[f];
    delete old.keys.keySignature.placement.position;
    delete old.keys.keySignature.separator.shareThickness;
    deepEq(CNBConfig.merge(CNBConfig.createDefault(), old).keys.keySignature, ks, "merged");
    const enabledOld = keysigConfig();
    for (const f of ["notes", "upperTonic", "looks", "stacking", "alternate", "columns"]) delete enabledOld.keys.keySignature[f];
    assert(CNBConfig.validate(enabledOld).valid, "absent settings are their defaults");
  }},

  { name: "keysig: validate — the designer's vocabularies and switches are checked", fn: () => {
    const good = keysigConfig();
    Object.assign(good.keys.keySignature, { notes: "tonic-and-half-steps", upperTonic: false,
      stacking: "parity-zigzag", columns: "left-in-sharp-keys" });
    good.keys.keySignature.placement.position = "every-set";
    good.keys.keySignature.separator.shareThickness = false;
    assert(CNBConfig.validate(good).valid, `every valid value: ${CNBConfig.validate(good).errors}`);
    for (const [field, bad] of [["notes", "some"], ["stacking", "columns"], ["columns", "left"],
                                ["placement.position", "near-the-notes"], ["upperTonic", "yes"],
                                ["separator.shareThickness", 1]]) {
      const cfg = keysigConfig();
      const [a, b] = field.split(".");
      if (b) cfg.keys.keySignature[a][b] = bad; else cfg.keys.keySignature[a] = bad;
      assert(CNBConfig.validate(cfg).errors.some(e => e.includes(`keys.keySignature.${field}`)), `${field} ${JSON.stringify(bad)}`);
    }
    const off = keysigConfig();
    off.keys.keySignature.enabled = false;
    off.keys.keySignature.stacking = "spiral";
    assert(CNBConfig.validate(off).errors.some(e => e.includes("keySignature.stacking")), "checked with the signature off too (session 116)");
  }},

  { name: "keysig: validate — a look is checked as a notehead rule's apply block; every second stack's takes no size", fn: () => {
    const good = keysigConfig();
    good.keys.keySignature.looks = { all: { shape: "crotchet-minim", heightSemis: 1, widthSemis: 1.5 },
      flat: { hollow: true, color: "#0000ff" }, sharp: { color: null } };
    good.keys.keySignature.alternate = { shape: "crotchet-minim", hollow: false, color: "#ff0000" };
    assert(CNBConfig.validate(good).valid, `valid looks: ${CNBConfig.validate(good).errors}`);
    const errorFor = (looks, alternate) => {
      const cfg = keysigConfig();
      if (looks) cfg.keys.keySignature.looks = looks;
      if (alternate) cfg.keys.keySignature.alternate = alternate;
      return CNBConfig.validate(cfg).errors.join("\n");
    };
    assert(/looks\.all references unknown shape "dot"/.test(errorFor({ all: { shape: "dot" } })), "unknown shape");
    assert(/looks\.flat has invalid color hex/.test(errorFor({ flat: { color: "blue" } })), "bad colour");
    assert(/looks\.sharp\.hollow must be true or false/.test(errorFor({ sharp: { hollow: 1 } })), "bad hollow");
    assert(/looks\.all\.heightSemis must be a finite number/.test(errorFor({ all: { heightSemis: 0 } })), "bad size");
    eq(errorFor({ bold: {} }), "", "an unknown look is a warning (session 116)");
    eq(errorFor(null, { heightSemis: 1 }), "", "as is a size on every second stack");
    assert(/looks must be an object/.test(errorFor("small")), "looks not an object");
    const tiny = keysigConfig();
    tiny.keys.keySignature.looks.all = { heightSemis: 0.1 };
    assert(CNBConfig.validate(tiny).warnings.some(w => /looks\.all\.heightSemis is 0\.1 semitones/.test(w)), "size warning");
  }},

  { name: "SPELLED_NOTES: the 21 spelled notes, each letter flat, natural and sharp, written as CNBMusic.spellings writes a tonic (session 64)", fn: () => {
    eq(CNBConfig.SPELLED_NOTES.length, 21, "21 notes");
    deepEq(CNBConfig.SPELLED_NOTES.slice(0, 6), ["C♭", "C", "C♯", "D♭", "D", "D♯"], "C♭ to D♯");
    deepEq(CNBConfig.SPELLED_NOTES.slice(-3), ["B♭", "B", "B♯"], "… to B♯");
    eq(new Set(CNBConfig.SPELLED_NOTES).size, 21, "no note twice");
  }},

  { name: "keysig: validate — looks.spelled is keyed by the 21 spelled notes, each a look; columnGap a finite number (session 64)", fn: () => {
    const good = keysigConfig();
    good.keys.keySignature.looks.spelled = { "C♯": { shape: "crotchet-minim", hollow: true, added: [{ shape: "crotchet-minim" }] },
      "D♭": { color: "#0000ff" }, "B♯": {}, "F♭": { offset: { x: 0.5, y: 0 } } };
    good.keys.keySignature.columnGap = -0.75;
    assert(CNBConfig.validate(good).valid, `valid spelled looks and gap: ${CNBConfig.validate(good).errors}`);
    const errorsFor = change => {
      const cfg = keysigConfig();
      change(cfg.keys.keySignature);
      return CNBConfig.validate(cfg).errors.join("\n");
    };
    eq(errorsFor(ks => { ks.looks.spelled = { "C#": {}, "C𝄪": {} }; }), "", "a note not among the 21 is a warning (session 116)");
    assert(/looks\.spelled\.D♭ references unknown shape "dot"/.test(errorsFor(ks => { ks.looks.spelled = { "D♭": { shape: "dot" } }; })),
      "each checked as a look");
    assert(/looks\.spelled must be an object/.test(errorsFor(ks => { ks.looks.spelled = []; })), "not an object");
    for (const bad of ["1", NaN, Infinity, null]) {
      assert(/columnGap must be a finite number/.test(errorsFor(ks => { ks.columnGap = bad; })), `columnGap ${bad}`);
    }
    assert(CNBConfig.validate(keysigConfig()).valid, "absent spelled looks and gap are their defaults");
  }},

  { name: "keysig: merge — config predating the keySignature section gains the default-off subsection", fn: () => {
    const old = CNBConfig.createDefault();
    delete old.keys.keySignature;
    const merged = CNBConfig.merge(CNBConfig.createDefault(), old);
    eq(merged.keys.keySignature.enabled, false, "keySignature restored default-off");
    eq(merged.keys.keySignature.stacking, "degrees", "the default signature restored");
  }},

  { name: "keysig: validate — default (disabled) config produces no keysig errors or warnings", fn: () => {
    const result = CNBConfig.validate(CNBConfig.createDefault());
    assert(result.valid, "valid");
    assert(!result.errors.some(e => /keySignature|key definition/i.test(e)), "no keysig errors");
    assert(!result.warnings.some(w => /keySignature|key definition/i.test(w)), "no keysig warnings");
  }},

  { name: "keysig: validate — well-formed enabled key signature adds no errors", fn: () => {
    const result = CNBConfig.validate(keysigConfig());
    assert(result.valid, `no errors expected: ${result.errors.join("; ")}`);
  }},

  { name: "keysig: validate — enabled while keys.enabled is false is a warning (E2 gate)", fn: () => {
    const cfg = keysigConfig();
    cfg.keys.enabled = false;
    const result = CNBConfig.validate(cfg);
    assert(result.warnings.some(w => w.includes("keys.enabled is false")), "gate warning emitted");
  }},

  { name: "keysig: validate — a carried style is not read (retired in session 54)", fn: () => {
    for (const style of ["notehead-chords", "accidentals", "sparkles"]) {
      const cfg = keysigConfig();
      cfg.keys.keySignature.style = style;
      const r = CNBConfig.validate(cfg);
      assert(r.valid && !r.errors.some(e => e.includes("style")), `${style}: not validated`);
    }
  }},

  { name: "keysig: validate — the model's vocabularies (session 54): notes altered, stacking fifths, heights, window", fn: () => {
    const good = keysigConfig();
    Object.assign(good.keys.keySignature, { notes: "altered", stacking: "fifths", heights: "scale",
      window: { sharp: 3, flat: -1.5 } });
    assert(CNBConfig.validate(good).valid, `valid: ${CNBConfig.validate(good).errors}`);
    for (const [field, bad] of [["heights", "zigzag"], ["window", 2], ["window.sharp", "up"], ["window.flat", Infinity],
                                ["notes", "sharps"], ["stacking", "fourths"]]) {
      const cfg = keysigConfig();
      const [a, b] = field.split(".");
      if (b) cfg.keys.keySignature[a][b] = bad; else cfg.keys.keySignature[a] = bad;
      assert(CNBConfig.validate(cfg).errors.some(e => e.includes(`keys.keySignature.${field}`)), `${field} ${String(bad)}`);
    }
  }},

  { name: "keysig: validate — a look's sign, offset and added (session 54), and the looks for naturals, a line and a space", fn: () => {
    const good = keysigConfig();
    good.keys.keySignature.looks = {
      all: { offset: { x: 0.5, y: -0.25 } },
      natural: { shape: "crotchet-minim", added: [] },
      flat: { sign: "flat", color: null },
      sharp: { sign: "sharp", color: "#cc0000", added: [{ shape: "crotchet-minim", heightSemis: 1, widthSemis: null, offset: { x: 1, y: 0 } },
                                                    { shape: "crotchet-minim" }] },
      line: { hollow: false },
      space: { hollow: true },
    };
    good.keys.keySignature.alternate = { sign: "sharp", offset: { x: 0, y: 0 }, added: [] };
    assert(CNBConfig.validate(good).valid, `valid: ${CNBConfig.validate(good).errors}`);
    const errorFor = look => {
      const cfg = keysigConfig();
      cfg.keys.keySignature.looks.sharp = look;
      return CNBConfig.validate(cfg).errors.join("\n");
    };
    assert(/looks\.sharp\.sign must be "sharp" or "flat"/.test(errorFor({ sign: "natural" })), "bad sign");
    assert(/looks\.sharp sets both shape and sign/.test(errorFor({ sign: "sharp", shape: "crotchet-minim" })), "shape and sign");
    assert(/looks\.sharp\.offset must be/.test(errorFor({ offset: { x: 1 } })), "offset missing y");
    assert(/looks\.sharp\.offset must be/.test(errorFor({ offset: [1, 2] })), "offset not an object");
    assert(/looks\.sharp\.added must be an array/.test(errorFor({ added: { shape: "crotchet-minim" } })), "added not an array");
    const sym = { shape: "crotchet-minim" };
    assert(/added has 3 symbols; a mark adds at most 2/.test(errorFor({ added: [sym, sym, sym] })), "three added");
    assert(/added\[0\] references unknown shape "tail"/.test(errorFor({ added: [{ shape: "tail" }] })), "unknown added shape");
    assert(/added\[1\]\.heightSemis must be a finite number/.test(errorFor({ added: [sym, { shape: "crotchet-minim", heightSemis: -1 }] })), "bad added size");
    assert(/added\[0\]\.offset must be/.test(errorFor({ added: [{ shape: "crotchet-minim", offset: { x: "a", y: 0 } }] })), "bad added offset");
    const warned = keysigConfig();
    warned.keys.keySignature.looks.flat = { added: [{ shape: "crotchet-minim", widthSemis: 9 }] };
    assert(CNBConfig.validate(warned).warnings.some(w => /looks\.flat\.added\[0\]\.widthSemis is 9/.test(w)), "added size warning");
  }},

  { name: "validate: a shape's stems at two places (session 104)", fn: () => {
    const result = (fields) => {
      const cfg = CNBConfig.createDefault();
      Object.assign(cfg.shapes["crotchet-minim"], fields);
      return CNBConfig.validate(cfg);
    };
    const up = { x: 0, y: -43 }, down = { x: 0, y: 43 };
    const plain = JSON.stringify(CNBConfig.validate(CNBConfig.createDefault()));
    for (const good of [{ anchorsPlace: "side" }, { anchorsPlace: "middle" },
                        { anchorsPlace: "side", otherAnchors: { crotchetUp: up, crotchetDown: down } }]) {
      assert(JSON.stringify(result(good)) === plain, "accepted: " + JSON.stringify(good));
    }
    const refused = (fields, message) => {
      const { errors } = result(fields);
      assert(errors.length === 1 && errors[0].startsWith(message), `${message}: got ${JSON.stringify(errors)}`);
    };
    refused({ anchorsPlace: "left" }, 'Shape "crotchet-minim" anchorsPlace must be "middle" or "side" (got "left")');
    refused({ otherAnchors: { crotchetUp: up, crotchetDown: down } }, 'Shape "crotchet-minim" has otherAnchors but no anchorsPlace');
    refused({ anchorsPlace: "side", otherAnchors: { crotchetDown: down } }, 'Shape "crotchet-minim" otherAnchors is missing crotchetUp');
    refused({ anchorsPlace: "side", otherAnchors: { crotchetUp: up, minimDown: down } }, 'Shape "crotchet-minim" otherAnchors is missing crotchetDown');
    // Its numbers are held to the first set's rule.
    const other = { crotchetUp: up, crotchetDown: { x: "0", y: 43 } };
    refused({ anchorsPlace: "side", otherAnchors: other }, 'shapes.crotchet-minim.otherAnchors.crotchetDown.x');
    refused({ anchorsPlace: "side", otherAnchors: { crotchetUp: up, crotchetDown: down }, lilypondOtherAnchors: other },
      'shapes.crotchet-minim.lilypondOtherAnchors.crotchetDown.x');
  }},
  { name: "stemChoice, hasTwoStemPlaces: offered only where every shape a rule names has two sets; the place they share, or null where they differ (session 105)", fn: () => {
    const points = { crotchetUp: { x: 0, y: -43 }, crotchetDown: { x: 0, y: 43 } };
    const two = () => {
      const cfg = CNBConfig.createDefault();
      for (const name of ["a", "b"]) {
        cfg.shapes[name] = { ...CNBConfig.clone(cfg.shapes["crotchet-minim"]), anchorsPlace: "middle", otherAnchors: points };
      }
      cfg.noteheadRules[0].apply.shape = "a";
      cfg.noteheadRules.push({ name: "B", priority: 2,
        match: { pitchClasses: [1], durations: "all", keys: "all" }, apply: { shape: "b" } });
      return cfg;
    };
    const cfg = two();
    assert(CNBConfig.hasTwoStemPlaces(cfg.shapes.a), "two sets");
    assert(!CNBConfig.hasTwoStemPlaces(cfg.shapes["crotchet-minim"]) && !CNBConfig.hasTwoStemPlaces(undefined), "one set, and no shape");
    deepEq(CNBConfig.stemChoice(cfg), { place: "middle" }, "both at the middle");
    cfg.shapes.b.anchorsPlace = "side";
    deepEq(CNBConfig.stemChoice(cfg), { place: null }, "they differ");
    cfg.noteheadRules.pop();
    deepEq(CNBConfig.stemChoice(cfg), { place: "middle" }, "b is no longer named");
    delete cfg.shapes.a.otherAnchors;
    eq(CNBConfig.stemChoice(cfg), null, "a named shape with one set");
    eq(CNBConfig.stemChoice(CNBConfig.createDefault()), null, "the default notation");
    eq(CNBConfig.stemChoice({ shapes: two().shapes, noteheadRules: [] }), null, "no rule names a shape");
    eq(CNBConfig.stemChoice({ shapes: {}, noteheadRules: [{ apply: { shape: "gone" } }] }), null, "a missing shape");
  }},
  { name: "validate: a shape's reference point and ledgers (session 54)", fn: () => {
    const cfg = CNBConfig.createDefault();
    const shape = Object.values(cfg.shapes)[0];
    shape.reference = { x: -40, y: 0 };
    shape.ledgers = false;
    assert(CNBConfig.validate(cfg).valid, `valid: ${CNBConfig.validate(cfg).errors}`);
    for (const [field, bad, pattern] of [["reference", { x: 1 }, /reference must be \{ x, y \}/],
                                         ["reference", "centre", /reference must be/],
                                         ["ledgers", "no", /ledgers must be true or false/]]) {
      const c = CNBConfig.createDefault();
      Object.values(c.shapes)[0][field] = bad;
      assert(CNBConfig.validate(c).errors.some(e => pattern.test(e)), `${field} ${JSON.stringify(bad)}`);
    }
  }},

  { name: "signatureStyleToModel: a saved style becomes the one model (session 54, design §13.2)", fn: () => {
    const chords = { keys: { keySignature: { style: "notehead-chords", stacking: "parity", looks: { all: { color: "#ff0000" } } } } };
    const c = CNBConfig.signatureStyleToModel(chords);
    deepEq(c.keys.keySignature, { stacking: "parity", looks: { all: { color: "#ff0000" } } }, "notehead-chords: the field dropped, the rest kept");
    eq(chords.keys.keySignature.style, "notehead-chords", "the input not changed");
    const acc = { keys: { keySignature: { style: "accidentals", notes: "tonic-and-half-steps", stacking: "parity-stacks",
      looks: { all: { color: "#ff0000" }, flat: { shape: "dot" }, sharp: { hollow: true } }, alternate: { hollow: true },
      signs: { heightSemis: 4 }, placement: { position: "every-set" } } } };
    const a = CNBConfig.signatureStyleToModel(acc).keys.keySignature;
    assert(!("style" in a), "no style");
    eq(a.notes, "altered", "the sharps or flats only");
    eq(a.stacking, "fifths", "the cycle of fifths");
    eq(a.heights, "scale", "climbing, as session 51 drew them");
    deepEq(a.looks, { all: {}, flat: { sign: "flat", color: null }, sharp: { sign: "sharp", color: null }, spelled: {} },
      "black signs, the other looks cleared");
    const spelledAcc = CNBConfig.signatureStyleToModel({ keys: { keySignature: { style: "accidentals",
      looks: { spelled: { "C♯": { shape: "dot" } } } } } }).keys.keySignature;
    deepEq(spelledAcc.looks.spelled, {}, "the spelled looks cleared too (session 64)");
    deepEq(a.alternate, {}, "every second stack cleared");
    deepEq(a.signs, { heightSemis: 4 }, "the signs' size kept");
    deepEq(a.placement, { position: "every-set" }, "the place kept");
    const once = CNBConfig.signatureStyleToModel(acc);
    deepEq(CNBConfig.signatureStyleToModel(once), once, "running it twice changes nothing");
    const none = CNBConfig.createDefault();
    assert(CNBConfig.signatureStyleToModel(none) === none, "no style: the config as it is");
    const noKeys = { shapes: {} };
    assert(CNBConfig.signatureStyleToModel(noKeys) === noKeys, "no key signature: as it is");
    const merged = CNBConfig.merge(CNBConfig.createDefault(), CNBConfig.signatureStyleToModel(acc));
    assert(CNBConfig.validate(merged).valid, `the converted config is valid: ${CNBConfig.validate(merged).errors}`);
  }},

  { name: "keysig: validate — signs.heightSemis is null (automatic) or a number above 0, with a warning outside 1–12 (session 52)", fn: () => {
    eq(JSON.stringify(CNBConfig.createDefault().keys.keySignature.signs), '{"heightSemis":null}', "the default: automatic");
    const at = signs => { const cfg = keysigConfig(); cfg.keys.keySignature.signs = signs; return CNBConfig.validate(cfg); };
    const warned = r => r.warnings.some(w => w.includes("signs.heightSemis"));
    for (const signs of [undefined, {}, { heightSemis: null }, { heightSemis: 1 }, { heightSemis: 2.724 }, { heightSemis: 12 }]) {
      const r = at(signs);
      assert(r.valid && !warned(r), `${JSON.stringify(signs)}: valid, no warning`);
    }
    for (const h of [0.5, 13]) {
      const r = at({ heightSemis: h });
      assert(r.valid && warned(r), `${h}: valid, with a warning`);
    }
    for (const h of [0, -1, NaN, Infinity, "3", true]) {
      assert(at({ heightSemis: h }).errors.some(e => e.includes("signs.heightSemis")), `${String(h)} rejected`);
    }
    assert(!at(null).valid, "signs null rejected");
    assert(at("big").errors.some(e => e.includes("signs must be an object")), "signs not an object rejected");
  }},

  { name: "keysig: validate — placement.rule must be a known rule; absent placement/rule defaults", fn: () => {
    const badRule = keysigConfig();
    badRule.keys.keySignature.placement = { rule: "spiral", tonicOctave: null };
    assert(CNBConfig.validate(badRule).errors.some(e => e.includes("placement.rule")), "rule error");
    const nonObject = keysigConfig();
    nonObject.keys.keySignature.placement = "top";
    assert(CNBConfig.validate(nonObject).errors.some(e => e.includes("placement must be an object")), "type error");
    const absent = keysigConfig();
    delete absent.keys.keySignature.placement;
    assert(CNBConfig.validate(absent).valid, "absent placement valid (renderer defaults scale-from-tonic)");
  }},

  { name: "keysig: validate — placement.tonicOctave must be an integer or null", fn: () => {
    for (const bad of [1.5, "1", NaN]) {
      const cfg = keysigConfig();
      cfg.keys.keySignature.placement = { rule: "scale-from-tonic", tonicOctave: bad };
      assert(CNBConfig.validate(cfg).errors.some(e => e.includes("placement.tonicOctave")),
        "tonicOctave error for " + String(bad));
    }
    const explicit = keysigConfig();
    explicit.keys.keySignature.placement = { rule: "scale-from-tonic", tonicOctave: 2 };
    assert(CNBConfig.validate(explicit).valid, "integer tonicOctave valid");
  }},

  { name: "keysig: validate — separator color/thicknessPct/extentSemis are checked", fn: () => {
    const badColor = keysigConfig();
    badColor.keys.keySignature.separator.color = "gold";
    assert(CNBConfig.validate(badColor).errors.some(e => e.includes("separator.color")), "color error");
    const badThickness = keysigConfig();
    badThickness.keys.keySignature.separator.thicknessPct = -1;
    assert(CNBConfig.validate(badThickness).errors.some(e => e.includes("separator.thicknessPct")), "thickness error");
    const badExtent = keysigConfig();
    badExtent.keys.keySignature.separator.extentSemis = 0;
    assert(CNBConfig.validate(badExtent).errors.some(e => e.includes("separator.extentSemis")), "extent error");
    const nonObject = keysigConfig();
    nonObject.keys.keySignature.separator = "bar";
    assert(CNBConfig.validate(nonObject).errors.some(e => e.includes("separator must be an object")), "type error");
  }},

  { name: "keysig: a retired gutter setting (session 34) and repeat counts still validate, unread", fn: () => {
    const cfg = keysigConfig();
    cfg.keys.keySignature.gutter = { paddingH: -4 };
    cfg.durations.repeatCounts = { minim: 0 };
    assert(CNBConfig.validate(cfg).valid, "not checked: neither is read");
    assert(!("repeatCounts" in CNBConfig.createDefault().durations), "no repeat counts default");
  }},

  { name: "keysig: validate — key definitions are checked when the signature is enabled", fn: () => {
    const notArray = keysigConfig();
    notArray.keys.definitions = "C";
    assert(CNBConfig.validate(notArray).errors.some(e => e.includes("keys.definitions must be an array")), "array error");
    const empty = keysigConfig();
    empty.keys.definitions = [];
    assert(!CNBConfig.validate(empty).warnings.some(w => w.includes("keys.definitions")) &&
      CNBConfig.validate(empty).errors.length === 0,
      "no definitions is fine: the canvas draws the key picked there (session 36)");
    const noName = keysigConfig();
    noName.keys.definitions = [{ pitchClasses: [0, 2, 4] }];
    assert(CNBConfig.validate(noName).errors.some(e => e.includes("has no name")), "name error");
    const badPcs = keysigConfig();
    badPcs.keys.definitions = [{ name: "C", pitchClasses: [0, 12] }];
    assert(CNBConfig.validate(badPcs).errors.some(e => e.includes("pitchClasses array of integers 0–11")), "pcs error");
    const badTonic = keysigConfig();
    badTonic.keys.definitions[0].tonicPc = 12;
    assert(CNBConfig.validate(badTonic).errors.some(e => e.includes("tonicPc must be an integer 0–11")), "tonicPc error");
  }},

  { name: "keysig: validate — tonic fallback warning fires only when neither tonicPc nor a parsable name exists", fn: () => {
    const fallback = keysigConfig();
    fallback.keys.definitions = [{ name: "Mystery", pitchClasses: [0, 2, 4, 5, 7, 9, 11] }];
    assert(CNBConfig.validate(fallback).warnings.some(w => w.includes("falls back to the first listed pitch class")),
      "fallback warning emitted");
    const withTonicPc = keysigConfig();
    withTonicPc.keys.definitions = [{ name: "Mystery", pitchClasses: [0, 2, 4, 5, 7, 9, 11], tonicPc: 0 }];
    assert(!CNBConfig.validate(withTonicPc).warnings.some(w => w.includes("falls back")), "tonicPc suppresses it");
    const noteName = keysigConfig();
    noteName.keys.definitions = [{ name: "C major", pitchClasses: [0, 2, 4, 5, 7, 9, 11] }];
    assert(!CNBConfig.validate(noteName).warnings.some(w => w.includes("falls back")), "parsable name suppresses it");
  }},

  { name: "keysig: validate — wrong-typed keys/keySignature sections are errors, never thrown (session 116)", fn: () => {
    const keysNotObject = CNBConfig.createDefault();
    keysNotObject.keys = "twelve";
    const r1 = CNBConfig.validate(keysNotObject);
    deepEq(r1.errors, ['keys must be an object (got "twelve")'], "a keys section that is not an object");
    const ksNotObject = CNBConfig.createDefault();
    ksNotObject.keys.keySignature = "on";
    const r2 = CNBConfig.validate(ksNotObject);
    deepEq(r2.errors, ['keys.keySignature must be an object (got "on")'], "a keySignature that is not an object");
  }},

  // ── Pitch axis (set 014): schema posture ──────────────────────────────────

  { name: "pitchAxis: createDefault() gains NO pitchAxis section (design §1.3 — absent is the default state)", fn: () => {
    const cfg = CNBConfig.createDefault();
    assert(!("pitchAxis" in cfg), "no pitchAxis key in the default config");
  }},

  { name: "pitchAxis: validate — a disabled or absent section adds zero checks (output identical to the default config's)", fn: () => {
    const base = CNBConfig.validate(CNBConfig.createDefault());
    const withDisabled = CNBConfig.validate(pitchAxisConfig({ enabled: false }));
    deepEq(withDisabled, base, "disabled section validates exactly as before");
    const withAbsent = CNBConfig.validate(CNBConfig.createDefault());
    deepEq(withAbsent, base, "absent section validates exactly as before");
  }},

  { name: "pitchAxis: validate — malformed sections report errors, never throw (type-safe posture)", fn: () => {
    const notObject = CNBConfig.createDefault();
    notObject.pitchAxis = "compact";
    const r1 = CNBConfig.validate(notObject);
    deepEq(r1.errors, ['pitchAxis must be an object (got "compact")'], "a section that is not an object");
    const bare = CNBConfig.createDefault();
    bare.pitchAxis = { enabled: true };
    const r2 = CNBConfig.validate(bare);
    assert(r2.errors.some(e => e.includes("pitchAxis.kind")), "missing kind reported");
    assert(r2.errors.some(e => e.includes("pitchAxis.octaveStride")), "missing stride reported");
    assert(r2.errors.some(e => e.includes("pitchAxis.axisUnitsPerStaffSpace")), "missing units reported");
    assert(r2.errors.some(e => e.includes("pitchAxis.pitchClasses")), "missing map reported");
  }},

  { name: "pitchAxis: validate — the design §1.1 Twinline config passes with no pitch-axis errors or warnings", fn: () => {
    const r = CNBConfig.validate(pitchAxisConfig());
    assert(!r.errors.some(e => /pitchAxis|axis position|xOffsetStaffSpaces/.test(e)), "no axis errors: " + r.errors.join(" | "));
    assert(!r.warnings.some(w => /pitchAxis|axis position|xOffsetStaffSpaces/.test(w)), "no axis warnings: " + r.warnings.join(" | "));
  }},

  // ── Pitch axis: blocking rules PA-1…PA-8 ──────────────────────────────────

  { name: "pitchAxis PA-1: unknown kind is a blocking error", fn: () => {
    const r = CNBConfig.validate(pitchAxisConfig({ kind: "pitch-class-map-v2" }));
    assert(r.errors.some(e => e.includes('pitchAxis.kind must be "pitch-class-map-v1"')), "kind error");
  }},

  { name: "pitchAxis PA-2: the map must cover pc 0–11 exactly once with finite positions", fn: () => {
    const eleven = CNBConfig.validate(pitchAxisConfig({ pitchClasses: twinlineMap().slice(0, 11) }));
    assert(eleven.errors.some(e => e.includes("exactly 12 entries")), "11 entries rejected");

    const dup = twinlineMap();
    dup[11] = { pc: 0, position: 6 };
    const rDup = CNBConfig.validate(pitchAxisConfig({ pitchClasses: dup }));
    assert(rDup.errors.some(e => e.includes("more than one entry for pc 0")), "duplicate pc rejected");

    const badPc = twinlineMap();
    badPc[5] = { pc: 12, position: 3 };
    const rBadPc = CNBConfig.validate(pitchAxisConfig({ pitchClasses: badPc }));
    assert(rBadPc.errors.some(e => e.includes(".pc must be an integer 0–11")), "pc out of range rejected");

    const badPos = twinlineMap();
    badPos[5] = { pc: 5, position: "3" };
    const rBadPos = CNBConfig.validate(pitchAxisConfig({ pitchClasses: badPos }));
    assert(rBadPos.errors.some(e => e.includes("position must be a finite number")), "non-numeric position rejected");

    const nanPos = twinlineMap();
    nanPos[5] = { pc: 5, position: NaN };
    const rNan = CNBConfig.validate(pitchAxisConfig({ pitchClasses: nanPos }));
    assert(rNan.errors.some(e => e.includes("position must be a finite number")), "NaN position rejected");

    const notObj = twinlineMap();
    notObj[5] = 3;
    const rNotObj = CNBConfig.validate(pitchAxisConfig({ pitchClasses: notObj }));
    assert(rNotObj.errors.some(e => e.includes("must be an object")), "non-object entry rejected");
  }},

  { name: "pitchAxis PA-3/PA-4: octaveStride and axisUnitsPerStaffSpace must be finite and > 0", fn: () => {
    for (const bad of [0, -7, NaN, Infinity, "7", null]) {
      const r = CNBConfig.validate(pitchAxisConfig({ octaveStride: bad }));
      assert(r.errors.some(e => e.includes("pitchAxis.octaveStride must be a finite number > 0")),
        "stride error for " + String(bad));
    }
    for (const bad of [0, -2, NaN, "2"]) {
      const r = CNBConfig.validate(pitchAxisConfig({ axisUnitsPerStaffSpace: bad }));
      assert(r.errors.some(e => e.includes("pitchAxis.axisUnitsPerStaffSpace must be a finite number > 0")),
        "units error for " + String(bad));
    }
  }},

  { name: "pitchAxis PA-8: non-monotonic maps are blocking errors (in-octave and cross-octave)", fn: () => {
    const decreasing = CNBConfig.validate(pitchAxisConfig({
      pitchClasses: [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 5].map((position, pc) => ({ pc, position })),
    }));
    assert(decreasing.errors.some(e => e.includes("not globally non-decreasing")), "in-octave violation rejected");

    const crossOctave = CNBConfig.validate(pitchAxisConfig({
      pitchClasses: [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 7.5].map((position, pc) => ({ pc, position })),
    }));
    assert(crossOctave.errors.some(e => e.includes("across the octave boundary")), "cross-octave violation rejected");

    // The boundary case positions[11] === positions[0] + stride is LEGAL
    const boundary = CNBConfig.validate(pitchAxisConfig({
      pitchClasses: [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 7].map((position, pc) => ({ pc, position })),
    }));
    assert(!boundary.errors.some(e => e.includes("monotonic") || e.includes("non-decreasing")), "boundary equality legal");
  }},

  { name: "retired line settings (session 34): no defaults, and a config carrying them validates, conflicting collapsed overrides included", fn: () => {
    const def = CNBConfig.createDefault();
    for (const section of ["staff", "ledgers"]) {
      assert(!("lineDefaults" in def[section]) && !("lineOverrides" in def[section]), `${section} has no line settings`);
    }
    // Semis 3 and 4 share Twinline position 2; ledger templates 0 and 1 share position 0.
    const cfg = pitchAxisConfig();
    cfg.staff.semitonePattern = [3, 4, 8];
    cfg.staff.lineDefaults = { thicknessPct: "30", color: "black" };
    cfg.staff.lineOverrides = { "3": { color: "#FF0000" }, "4": { color: "#0000FF" } };
    cfg.ledgers.templates = [
      { semiWithinOctave: 0, triggerPCs: [0], triggerMode: "override" },
      { semiWithinOctave: 1, triggerPCs: [1], triggerMode: "override" },
    ];
    cfg.ledgers.lineDefaults = { color: "black", widthMultiplier: 3 };
    cfg.ledgers.lineOverrides = { "0": { thicknessPct: 40 }, "1": { thicknessPct: 60 } };
    const { errors } = CNBConfig.validate(cfg);
    deepEq(errors, [], "the retired settings are not read");
  }},

  { name: "pitchAxis PA-7: apply.xOffsetStaffSpaces must be a finite number when present", fn: () => {
    for (const bad of ["0.85", NaN, Infinity, null, true]) {
      const cfg = pitchAxisConfig();
      cfg.noteheadRules.push({
        name: "offset", priority: 5,
        match: { pitchClasses: [1], durations: "all", keys: "all" },
        apply: { xOffsetStaffSpaces: bad },
      });
      const r = CNBConfig.validate(cfg);
      assert(r.errors.some(e => e.includes('apply.xOffsetStaffSpaces must be a finite number')),
        "rejected for " + String(bad));
    }
    const ok = pitchAxisConfig();
    ok.noteheadRules.push({
      name: "offset", priority: 5,
      match: { pitchClasses: [1], durations: "all", keys: "all" },
      apply: { xOffsetStaffSpaces: 0.85 },
    });
    assert(!CNBConfig.validate(ok).errors.some(e => e.includes("xOffsetStaffSpaces")), "finite value accepted");
  }},

  // ── Pitch axis: warnings PA-W1/W3/W4 ──────────────────────────────────────

  { name: "pitchAxis PA-W1: positions outside [0, octaveStride) warn (shifted map, still PA-8-legal)", fn: () => {
    // Uniformly shifted map: positions 7..13 with stride 7 — every position
    // outside [0,7); positions[11]=13 ≤ positions[0]+7=14, so PA-8 holds.
    const shifted = CNBConfig.validate(pitchAxisConfig({
      pitchClasses: [7, 7, 8, 9, 9, 10, 10, 11, 12, 12, 13, 13].map((position, pc) => ({ pc, position })),
    }));
    assert(!shifted.errors.some(e => /pitchAxis/.test(e)), "shifted map has no errors");
    assert(shifted.warnings.some(w => w.includes("outside [0, octaveStride)")), "W1 warning fires");
    const inRange = CNBConfig.validate(pitchAxisConfig());
    assert(!inRange.warnings.some(w => w.includes("outside [0, octaveStride)")), "no W1 for the design map");
  }},

  { name: "pitchAxis PA-W3: indistinguishable shared-position pairs warn; the default sharps-hollow rule disambiguates", fn: () => {
    // Default config rules make sharps hollow → every Twinline shared pair
    // (C,C♯) (D♯,E) (F,F♯) (G♯,A) (A♯,B) differs in hollowness → no warning.
    const distinguishable = CNBConfig.validate(pitchAxisConfig());
    assert(!distinguishable.warnings.some(w => w.includes("indistinguishable")), "sharps-hollow disambiguates");

    // Drop the sharps rule → shared pairs identical → warning per pair.
    const cfg = pitchAxisConfig();
    cfg.noteheadRules = [cfg.noteheadRules[0]];
    const r = CNBConfig.validate(cfg);
    assert(r.warnings.some(w => w.includes("pitch classes 0 and 1") && w.includes("indistinguishable")), "pair (0,1) flagged");
    assert(r.warnings.some(w => w.includes("pitch classes 3 and 4")), "pair (3,4) flagged");

    // An xOffsetStaffSpaces on one member disambiguates again.
    const offset = pitchAxisConfig();
    offset.noteheadRules = [offset.noteheadRules[0], {
      name: "sharps sit right", priority: 1,
      match: { pitchClasses: [1, 4, 6, 9, 11], durations: "all", keys: "all" },
      apply: { xOffsetStaffSpaces: 0.85 },
    }];
    const r2 = CNBConfig.validate(offset);
    assert(!r2.warnings.some(w => w.includes("indistinguishable")), "offset disambiguates");
  }},

  { name: "pitchAxis PA-W4: xOffsetStaffSpaces in rules warns when pitchAxis is disabled or absent (axis-gated lifecycle)", fn: () => {
    const absent = CNBConfig.createDefault();
    absent.noteheadRules.push({
      name: "stray offset", priority: 5,
      match: { pitchClasses: [1], durations: "all", keys: "all" },
      apply: { xOffsetStaffSpaces: 0.85 },
    });
    const r1 = CNBConfig.validate(absent);
    assert(r1.warnings.some(w => w.includes('"stray offset"') && w.includes("axis-gated")), "warns on absent section");

    const disabled = pitchAxisConfig({ enabled: false });
    disabled.noteheadRules.push(absent.noteheadRules[absent.noteheadRules.length - 1]);
    const r2 = CNBConfig.validate(disabled);
    assert(r2.warnings.some(w => w.includes("axis-gated")), "warns on disabled section");

    const enabled = pitchAxisConfig();
    enabled.noteheadRules.push(absent.noteheadRules[absent.noteheadRules.length - 1]);
    const r3 = CNBConfig.validate(enabled);
    assert(!r3.warnings.some(w => w.includes("axis-gated")), "no W4 when enabled");
  }},

  // ── Pitch axis: resolveNotehead xOffsetStaffSpaces ────────────────────────

  { name: "resolveNotehead: xOffsetStaffSpaces defaults to 0", fn: () => {
    const r = CNBConfig.resolveNotehead(CNBConfig.createDefault(), 0, "crotchet", null);
    eq(r.xOffsetStaffSpaces, 0, "built-in default");
  }},

  { name: "resolveNotehead: xOffsetStaffSpaces merges in priority order like every other apply field", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.noteheadRules.push(
      { name: "sharps right", priority: 5, match: { pitchClasses: [1, 6], durations: "all", keys: "all" }, apply: { xOffsetStaffSpaces: 0.85 } },
      { name: "F♯ further", priority: 6, match: { pitchClasses: [6], durations: "all", keys: "all" }, apply: { xOffsetStaffSpaces: -0.5 } },
    );
    eq(CNBConfig.resolveNotehead(cfg, 1, "crotchet", null).xOffsetStaffSpaces, 0.85, "rule value");
    eq(CNBConfig.resolveNotehead(cfg, 6, "crotchet", null).xOffsetStaffSpaces, -0.5, "higher priority wins");
    eq(CNBConfig.resolveNotehead(cfg, 0, "crotchet", null).xOffsetStaffSpaces, 0, "unmatched pc keeps default");
    // Partial apply inheritance: the offset rule sets nothing else
    const r = CNBConfig.resolveNotehead(cfg, 1, "crotchet", null);
    eq(r.hollow, true, "hollow inherited from the sharps rule");
    eq(r.shape, "crotchet-minim", "shape inherited from the default rule");
  }},

  // ── Export safety (audit 2026-11-02, H1/M5) ───────────────────────────────
  { name: "validate() export safety: the default config gains no new errors", fn: () => {
    deepEq(CNBConfig.validate(CNBConfig.createDefault()).errors, [], "default errors");
  }},
  { name: "validate() export safety: each unsafe field value is a blocking error naming the field", fn: () => {
    const shape = (c) => c.shapes["crotchet-minim"];
    const cases = [
      ["engine.lilypondVersion", (c) => { c.engine.lilypondVersion = '2.24.2"\n#(display "X")'; }],
      ["engine.defaultMagnify", (c) => { c.engine.defaultMagnify = '7/4) #(display "X")'; }],
      ["engine.defaultMagnify", (c) => { c.engine.defaultMagnify = null; }],
      // 400 digits parse to Infinity, which export would refuse (session 10 review).
      ["engine.defaultMagnify", (c) => { c.engine.defaultMagnify = "9".repeat(400); }],
      ['Shape "crotchet-minim" lilypondPath', (c) => { shape(c).lilypondPath = `'((moveto 0 ${"9".repeat(400)}))`; }],
      ["engine.indent", (c) => { c.engine.indent = NaN; }],
      ["engine.collisionThreshold", (c) => { c.engine.collisionThreshold = Infinity; }],
      ["staff.semitonePattern[1]", (c) => { c.staff.semitonePattern = [4, "8"]; }],
      ["staff.midpoint", (c) => { c.staff.midpoint = "12"; }],
      ["staff.semitonesPerStaffSpace", (c) => { c.staff.semitonesPerStaffSpace = "4) (display 1"; }],
      ['durations.definitions[0].lilypondDuration', (c) => { c.durations.definitions[0].lilypondDuration = "3)"; }],
      ['Shape "crotchet-minim" lilypondPath', (c) => { shape(c).lilypondPath = `'()) (system "calc") (define x '()`; }],
      ['Shape "crotchet-minim" lilypondHollowPath', (c) => { shape(c).lilypondHollowPath = "'((moveto 0 0) #(display 1))"; }],
      ['shapes.crotchet-minim.anchors.crotchetUp.x', (c) => { shape(c).anchors.crotchetUp.x = "1"; }],
      ['shapes.crotchet-minim.naturalHeight', (c) => { shape(c).naturalHeight = "272"; }],
      ['shapes.crotchet-minim.lilypondAnchors.minimUp.y', (c) => {
        shape(c).lilypondAnchors = { crotchetUp: { x: 1, y: 0 }, minimUp: { x: 1, y: "(display 1)" } }; }],
    ];
    for (const [field, mutate] of cases) {
      const cfg = CNBConfig.createDefault();
      mutate(cfg);
      const { valid, errors } = CNBConfig.validate(cfg);
      assert(!valid, `${field}: config must be invalid`);
      assert(errors.some(e => e.includes(field)), `${field}: an error names the field, got ${JSON.stringify(errors)}`);
    }
  }},
  { name: "engine.falseHollowColor (session 105): white by default; a colour or none is valid; anything else is refused in a notehead colour's words; stemsBehindHeads is gone", fn: () => {
    const cfg = CNBConfig.createDefault();
    eq(cfg.engine.falseHollowColor, "#ffffff", "the default");
    assert(!("stemsBehindHeads" in cfg.engine), "the retired setting is not a default");
    for (const v of ["#ffffff", "#F4ECD8"]) {
      cfg.engine.falseHollowColor = v;
      deepEq(CNBConfig.validate(cfg).errors, [], `${v} valid`);
    }
    delete cfg.engine.falseHollowColor;
    deepEq(CNBConfig.validate(cfg).errors, [], "absent valid");
    for (const v of ["cream", "#fff", 7, null]) {
      cfg.engine.falseHollowColor = v;
      deepEq(CNBConfig.validate(cfg).errors, [`engine.falseHollowColor has invalid color hex "${v}"`], `${v} refused`);
    }
  }},
  { name: "engine.collisionSemis (session 111): null by default; null, none or a number above 0 is valid; anything else is refused; outside 1 to 6 it warns", fn: () => {
    const cfg = CNBConfig.createDefault();
    eq(cfg.engine.collisionSemis, null, "the default");
    for (const v of [null, undefined, 1, 2.5, 3, 6]) {
      cfg.engine.collisionSemis = v;
      const { errors, warnings } = CNBConfig.validate(cfg);
      deepEq([errors, warnings.filter(w => w.includes("collisionSemis"))], [[], []], `${v} valid`);
    }
    for (const v of [0, -3, "3", NaN, Infinity, true]) {
      cfg.engine.collisionSemis = v;
      deepEq(CNBConfig.validate(cfg).errors, [`engine.collisionSemis must be null or a number above 0 (got ${JSON.stringify(v)})`], `${v} refused`);
    }
    for (const v of [0.5, 7]) {
      cfg.engine.collisionSemis = v;
      const { valid, warnings } = CNBConfig.validate(cfg);
      assert(valid && warnings.filter(w => w.includes("engine.collisionSemis")).length === 1, `${v} warns`);
    }
  }},
  { name: "timeSignature (session 100): LilyPond's size and placement by default, its anchor the bottom, valid with no warning", fn: () => {
    const cfg = CNBConfig.createDefault();
    deepEq(cfg.timeSignature, { sizeSemis: null, anchor: "bottom", anchorSemi: null }, "default section");
    const keys = Object.keys(cfg);
    assert(keys.indexOf("timeSignature") === keys.indexOf("clef") + 1 &&
      keys.indexOf("engine") === keys.indexOf("timeSignature") + 1, "between clef and engine");
    const { valid, warnings } = CNBConfig.validate(cfg);
    assert(valid, "default valid");
    assert(!warnings.some(w => w.includes("time signature")), `no warning, got ${JSON.stringify(warnings)}`);
    delete cfg.timeSignature;
    assert(CNBConfig.validate(cfg).valid, "absent valid");
  }},
  { name: "timeSignature (session 100): a value neither null nor a number, a size not above 0 and an unknown anchor are errors", fn: () => {
    for (const key of ["sizeSemis", "anchorSemi"]) {
      for (const v of ["10", true, [], {}, Infinity]) {
        const cfg = CNBConfig.createDefault();
        cfg.timeSignature[key] = v;
        const { valid, errors } = CNBConfig.validate(cfg);
        assert(!valid, `${key} ${JSON.stringify(v)} invalid`);
        assert(errors.includes(`timeSignature.${key} must be null or a finite number (got ${JSON.stringify(v)})`),
          `${key} ${JSON.stringify(v)}: error worded, got ${JSON.stringify(errors)}`);
      }
    }
    for (const v of [0, -2]) {
      const cfg = CNBConfig.createDefault();
      cfg.timeSignature.sizeSemis = v;
      const { valid, errors } = CNBConfig.validate(cfg);
      assert(!valid, `size ${v} invalid`);
      assert(errors.includes(`timeSignature.sizeSemis must be above 0 (got ${v})`), `size ${v}: error worded`);
    }
    for (const v of ["centre", "Bottom", 0]) {
      const cfg = CNBConfig.createDefault();
      cfg.timeSignature.anchor = v;
      const { valid, errors } = CNBConfig.validate(cfg);
      assert(!valid, `anchor ${JSON.stringify(v)} invalid`);
      assert(errors.includes(`timeSignature.anchor must be "bottom", "middle" or "top" (got ${JSON.stringify(v)})`),
        `anchor ${JSON.stringify(v)}: error worded, got ${JSON.stringify(errors)}`);
    }
    for (const anchor of ["bottom", "middle", "top"]) {
      const cfg = CNBConfig.createDefault();
      cfg.timeSignature = { sizeSemis: 10, anchor, anchorSemi: 12 };
      assert(CNBConfig.validate(cfg).valid, `a size, ${anchor} and a semitone are valid`);
    }
    const cfg = CNBConfig.createDefault();
    cfg.timeSignature = { sizeSemis: 10, anchorSemi: 0 };
    assert(CNBConfig.validate(cfg).valid, "without an anchor, semitone 0 is valid");
  }},
  { name: "timeSignature (session 100): a warning when the signature stands wholly outside the staff, none at the trial's values", fn: () => {
    const warn = ts => {
      const cfg = CNBConfig.createDefault();   // the 4-8 staff: lines 0 4 8 20 24 … -8 -4 4 8 about the middle, 12
      cfg.timeSignature = ts;
      return CNBConfig.validate(cfg).warnings.filter(w => w.includes("time signature"));
    };
    deepEq(warn({ sizeSemis: 10, anchor: "bottom", anchorSemi: 4 }), [], "the trial: its bottom on the lowest line");
    deepEq(warn({ sizeSemis: null, anchor: "middle", anchorSemi: -2 }), [],
      "LilyPond's own height (16, from -22 to -6) still reaches the lowest line");
    const below = warn({ sizeSemis: 10, anchor: "middle", anchorSemi: -8 });
    assert(below.length === 1 && below[0].includes("wholly below") && below[0].includes("from -25 to -15"),
      `below, got ${JSON.stringify(below)}`);
    const above = warn({ sizeSemis: 4, anchor: "bottom", anchorSemi: 21 });
    assert(above.length === 1 && above[0].includes("wholly above") && above[0].includes("from 9 to 13"),
      `above, got ${JSON.stringify(above)}`);
    deepEq(warn({ sizeSemis: 4, anchor: "bottom", anchorSemi: 20 }), [], "its bottom on the highest line is not outside");
    deepEq(warn({ sizeSemis: 4, anchor: "top", anchorSemi: 4 }), [], "its top on the lowest line is not outside");
    const low = warn({ sizeSemis: 4, anchor: "top", anchorSemi: 3 });
    assert(low.length === 1 && low[0].includes("from -13 to -9"), `top below, got ${JSON.stringify(low)}`);
  }},
  { name: "timeSignature (session 100): under a pitch axis the span is in axis units about the middle", fn: () => {
    // Twinline's axis: lines at axis positions -6 -3 -1 1 4 6 about G (axis
    // position 4), 2 axis units a staff space, so LilyPond's own height is 8.
    const cfg = CNBConfig.createDefault();
    cfg.staff = { semitonePattern: [2, 5, 8], midpoint: 7, semitonesPerStaffSpace: 3 };
    cfg.pitchAxis = { enabled: true, kind: "pitch-class-map-v1", octaveStride: 7, axisUnitsPerStaffSpace: 2,
      pitchClasses: [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6].map((position, pc) => ({ pc, position })) };
    const warn = ts => {
      cfg.timeSignature = ts;
      return CNBConfig.validate(cfg).warnings.filter(w => w.includes("time signature"));
    };
    deepEq(warn({ sizeSemis: null, anchor: "bottom", anchorSemi: null }), [], "LilyPond's own: within");
    deepEq(warn({ sizeSemis: 2, anchor: "middle", anchorSemi: 12 }), [], "C' at axis 7, 3 above the middle: from 2 to 4");
    const above = warn({ sizeSemis: 2, anchor: "middle", anchorSemi: 22 });
    assert(above.length === 1 && above[0].includes("wholly above") && above[0].includes("from 8 to 10"),
      `A♯' at axis 13: above, got ${JSON.stringify(above)}`);
  }},
  { name: "validate() export safety: safe values in the same fields stay valid", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.engine.lilypondVersion = "2.25.10";
    cfg.engine.defaultMagnify = "8/5";
    cfg.shapes["crotchet-minim"].lilypondPath = "'( (moveto 0 1) (lineto 1 0) (closepath))";
    cfg.shapes["crotchet-minim"].lilypondAnchors = { crotchetUp: { x: 0.7, y: 0 }, minimUp: null };
    cfg.meta.notationLabel = 'Any text\n#(display "fine in a comment")';
    deepEq(CNBConfig.validate(cfg).errors, [], "errors");
  }},
  { name: "validate() M5: two shapes whose names slug alike are an error naming both", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.shapes["Kite Up"] = CNBConfig.clone(cfg.shapes["crotchet-minim"]);
    cfg.shapes["kite-up"] = CNBConfig.clone(cfg.shapes["crotchet-minim"]);
    const { valid, errors } = CNBConfig.validate(cfg);
    assert(!valid, "must be invalid");
    assert(errors.some(e => e.includes('"Kite Up"') && e.includes('"kite-up"')), `error names both shapes: ${JSON.stringify(errors)}`);
  }},
  { name: "validate() M5: a shape name with no usable slug is an error naming the shape", fn: () => {
    for (const name of ["音符", "---", "4-8 head"]) {
      const cfg = CNBConfig.createDefault();
      cfg.shapes[name] = CNBConfig.clone(cfg.shapes["crotchet-minim"]);
      const { valid, errors } = CNBConfig.validate(cfg);
      assert(!valid, `${name}: must be invalid`);
      assert(errors.some(e => e.includes(`Shape "${name}"`)), `${name}: error names the shape: ${JSON.stringify(errors)}`);
    }
  }},
  { name: "validate() (session 34): a key-scoped rule no longer warns; keys sharing pitch classes but drawn differently do", fn: () => {
    const cfg = CNBConfig.createDefault();
    const keyWarnings = (c) => CNBConfig.validate(c).warnings.filter(w => w.includes("scoped to keys") || w.includes("Key definitions"));
    cfg.keys.enabled = true;
    cfg.keys.definitions = [
      { name: "C", pitchClasses: [0, 2, 4, 5, 7, 9, 11] },
      { name: "A minor", pitchClasses: [9, 11, 0, 2, 4, 5, 7] },
      { name: "G", pitchClasses: [7, 9, 11, 0, 2, 4, 6] },
    ];
    cfg.noteheadRules.push({ name: "F♯ red in G", priority: 5,
      match: { pitchClasses: [6], durations: "all", keys: ["G"] }, apply: { color: "#FF0000" } });
    deepEq(keyWarnings(cfg), [], "a key-scoped rule exports: no warning; C and A minor share notes but look alike");
    cfg.noteheadRules.push({ name: "A blue in A minor", priority: 6,
      match: { pitchClasses: [9], durations: "all", keys: ["A minor"] }, apply: { color: "#0000FF" } });
    assert(CNBConfig.validate(cfg).valid, "a warning, not an error");
    const w = keyWarnings(cfg);
    assert(w.length === 1 && w[0].includes('"C", "A minor"') && w[0].includes("(0 2 4 5 7 9 11)") &&
      w[0].includes('draws them all as "A minor"'), `names both keys and the one engraved: ${JSON.stringify(w)}`);
    cfg.keys.enabled = false;
    deepEq(keyWarnings(cfg), [], "keys off: neither the preview nor the export applies a key");
  }},
  { name: "validate(): a rule that sets an off-key mark warns, naming the rule (session 29)", fn: () => {
    const markWarnings = (c) => CNBConfig.validate(c).warnings.filter(w => w.includes("off-key mark"));
    const cfg = CNBConfig.createDefault();
    eq(cfg.noteheadRules[0].apply.offKeyMark, false, "the default rule says no mark");
    deepEq(markWarnings(cfg), [], "offKeyMark false gives no warning");
    cfg.noteheadRules.push({ name: "Off-key crosses", priority: 5,
      match: { pitchClasses: [1, 3], durations: "all", keys: "all" }, apply: { offKeyMark: "cross" } });
    cfg.noteheadRules.push({ name: "No mark here", priority: 6,
      match: { pitchClasses: [6], durations: "all", keys: "all" }, apply: { offKeyMark: false } });
    assert(CNBConfig.validate(cfg).valid, "a warning, not an error");
    const w = markWarnings(cfg);
    assert(w.length === 1 && w[0].includes('Rule "Off-key crosses"') && w[0].includes('"cross"') &&
      w[0].includes("not drawn in the preview or exported yet"), `warning names the rule: ${JSON.stringify(w)}`);
  }},

  { name: "validate: ledgers.beyondStaff is absent, \"ledgers\" or \"octave-pattern\"; \"octave-groups\" and anything else is an error naming it (session 94)", fn: () => {
    const errorsWith = (value) => {
      const cfg = CNBConfig.createDefault();
      if (value !== undefined) cfg.ledgers.beyondStaff = value;
      return CNBConfig.validate(cfg).errors.filter(e => e.includes("beyondStaff"));
    };
    const def = CNBConfig.createDefault().ledgers;
    for (const f of ["beyondStaff", "reveal", "floating", "gapLedgersHold", "lineStyle"]) {
      assert(!(f in def), `the default has no ${f}`);
    }
    for (const ok of [undefined, "ledgers", "octave-pattern"]) deepEq(errorsWith(ok), [], `${ok} is accepted`);
    for (const bad of ["octave-groups", "octave", "", null, true, 1]) {
      const e = errorsWith(bad);
      assert(e.length === 1 && e[0].includes('"ledgers" or "octave-pattern"') && e[0].includes(JSON.stringify(bad)),
        `${JSON.stringify(bad)} is refused, naming it: ${JSON.stringify(e)}`);
    }
  }},

  { name: "validate: reveal, floating, gapLedgersHold and lineStyle take the design's values; anything else is an error naming the field and value (session 94)", fn: () => {
    const check = (settings) => {
      const cfg = CNBConfig.createDefault();
      Object.assign(cfg.ledgers, { beyondStaff: "octave-pattern" }, settings);
      const r = CNBConfig.validate(cfg);
      return { errors: r.errors.filter(e => e.startsWith("ledgers.")), warnings: r.warnings.filter(w => w.startsWith("ledgers.")) };
    };
    const custom = { thickness: 0.15, color: "#1a1a1a", length: 2.5, join: false };
    for (const ok of [{ reveal: "group" }, { reveal: "line" }, { floating: "next-group" }, { floating: "wait" },
      { gapLedgersHold: true }, { gapLedgersHold: false }, { lineStyle: "staff" }, { lineStyle: "ledgers" }, { lineStyle: custom }]) {
      deepEq(check(ok), { errors: [], warnings: [] }, `${JSON.stringify(ok)} is accepted, without a warning`);
    }
    for (const [bad, field] of [
      [{ reveal: "groups" }, "ledgers.reveal"], [{ floating: "next" }, "ledgers.floating"],
      [{ gapLedgersHold: "yes" }, "ledgers.gapLedgersHold"], [{ lineStyle: "dashed" }, "ledgers.lineStyle"],
      [{ lineStyle: null }, "ledgers.lineStyle"],
      [{ lineStyle: { ...custom, thickness: 0 } }, "ledgers.lineStyle.thickness"],
      [{ lineStyle: { ...custom, length: "2" } }, "ledgers.lineStyle.length"],
      [{ lineStyle: { ...custom, color: "black" } }, "ledgers.lineStyle.color"],
      [{ lineStyle: { thickness: 0.1, color: "#000000", length: 2 } }, "ledgers.lineStyle.join"],
    ]) {
      const { errors } = check(bad);
      const value = Object.values(bad)[0];
      const named = field.includes(".lineStyle.") ? value[field.split(".").pop()] : value;
      assert(errors.length === 1 && errors[0].startsWith(field) && errors[0].includes(JSON.stringify(named) ?? "undefined"),
        `${JSON.stringify(bad)}: one error naming ${field}: ${JSON.stringify(errors)}`);
    }
  }},

  { name: "validate: a custom line style outside 0.05–0.5 staff spaces or 1–4 notehead widths warns, as do settings kept while the staff extensions are off (session 94)", fn: () => {
    const warnings = (ledgers) => {
      const cfg = CNBConfig.createDefault();
      Object.assign(cfg.ledgers, ledgers);
      const r = CNBConfig.validate(cfg);
      assert(!r.errors.some(e => e.startsWith("ledgers.")), `no error: ${JSON.stringify(r.errors)}`);
      return r.warnings.filter(w => w.startsWith("ledgers."));
    };
    const style = (thickness, length) => ({ beyondStaff: "octave-pattern", lineStyle: { thickness, color: "#000000", length, join: true } });
    assert(warnings(style(0.6, 2)).some(w => w.includes("thickness") && w.includes("0.05–0.5")), "too thick");
    assert(warnings(style(0.1, 0.5)).some(w => w.includes("length") && w.includes("1–4")), "too short");
    deepEq(warnings(style(0.05, 4)), [], "the bounds are allowed");
    const off = warnings({ reveal: "line", lineStyle: "ledgers" });
    assert(off.length === 1 && off[0].includes("ledgers.reveal") && off[0].includes("ledgers.lineStyle") &&
      off[0].includes("not read"), `kept and not read: ${JSON.stringify(off)}`);
    assert(warnings({ beyondStaff: "ledgers", floating: "wait" }).length === 1, "under \"ledgers\" too");
  }},

  { name: "validate: ledgers.beyondStaff \"octave-pattern\" under an enabled pitch axis warns it is not applied (session 94)", fn: () => {
    const cfg = CNBConfig.createDefault();
    cfg.ledgers.beyondStaff = "octave-pattern";
    const warned = c => CNBConfig.validate(c).warnings.filter(w => w.includes("beyondStaff"));
    deepEq(warned(cfg), [], "no warning on a linear staff");
    cfg.pitchAxis = {
      enabled: true, kind: "pitch-class-map-v1", octaveStride: 12, axisUnitsPerStaffSpace: 4,
      pitchClasses: [...Array(12).keys()].map(pc => ({ pc, position: pc })),
    };
    const w = warned(cfg);
    assert(w.length === 1 && w[0].includes("not applied under a pitch axis"), `the warning: ${JSON.stringify(w)}`);
    assert(!CNBConfig.validate(cfg).errors.some(e => e.includes("beyondStaff")), "a warning, not an error");
  }},

  { name: "the nine reference notations share a column from a minor third, Oval-2-3579 from a whole tone (session 111; the four with heads 4 semitones tall overlap, the operator's choice)", fn: () => {
    const semis = id => JSON.parse(readFileSync(new URL(`../fixtures/${id}-config.json`, import.meta.url), "utf8")).engine.collisionSemis;
    for (const [interval, ids] of [
      [3, ["oval-4-369", "oval-4-48", "kite-4-369", "heart-4-369"]],
      [3, ["oval-3-369", "oval-3-3579", "oval-3-48", "para-3-3579"]],
      [2, ["oval-2-3579"]],
    ]) for (const id of ids) eq(semis(id), interval, id);
  }},

  { name: "Oval-4-48 has Oval-4-369's heads (session 126)", fn: () => {
    const shapes = id => JSON.parse(readFileSync(new URL(`../fixtures/${id}-config.json`, import.meta.url), "utf8")).shapes;
    deepEq(shapes("oval-4-48"), shapes("oval-4-369"), "one head, two staffs");
  }},

  // The nine reference notations (sessions 107 and 108): the operator's
  // heads, and the defaults of 2026-12-23. Each row: its name, staff, head's
  // height, width over height and pitch point, its colours and its heads,
  // each repeating from C, and how far its repeated heads overlap.
  ...[
    ["oval-4-369", "Oval-4-369", [3, 6, 9], 4.2533, 1, 0, FOUR_COLOURS, ["split", "backslash"], 1 / 3],
    ["oval-3-369", "Oval-3-369", [3, 6, 9], 3.19, 450.056 / 319, -50, FOUR_COLOURS, ["split", "backslash"], 1 / 3],
    ["oval-2-3579", "Oval-2-3579", [3, 5, 7, 9], 2.1267, 450.056 / 319, 0, FOUR_COLOURS, ["split", "backslash"], 1 / 3],
    ["oval-3-3579", "Oval-3-3579", [3, 5, 7, 9], 3.19, 1, -50, FOUR_COLOURS, ["split", "backslash"], 1 / 3],
    ["oval-3-48", "Oval-3-48", [4, 8], 3.19, 450.056 / 319, -50, FOUR_COLOURS, ["split", "backslash"], 1 / 3],
    ["oval-4-48", "Oval-4-48", [4, 8], 4.2533, 1, 0, FOUR_COLOURS, ["split", "backslash"], 1 / 3],
    ["kite-4-369", "Kite 4-369 (Configurator)", [3, 6, 9], 4, 1, 0, FOUR_COLOURS.slice(0, 3), null, 1 / 3],
    ["heart-4-369", "Heart-4-369", [3, 6, 9], 4, 450.878 / 400, 0, FOUR_COLOURS, ["left", "right"], 1 / 3],
    ["para-3-3579", "Para-3-3579", [3, 5, 7, 9], 3, 1, -50, FOUR_COLOURS, ["split", "backslash"], 0.1],
  ].map(([id, configName, pattern, height, widthRatio, referenceY, colours, hollows, overlap]) => ({
    name: `the ${id} fixture (sessions 107 and 108): its colours and fills from a solid black C, on heads with both stem places, and the operator's defaults`, fn: () => {
      const cfg = JSON.parse(readFileSync(new URL(`../fixtures/${id}-config.json`, import.meta.url), "utf8"));
      const { valid, errors, warnings } = CNBConfig.validate(cfg);
      assert(valid && warnings.length === 0, `valid: ${[...errors, ...warnings].join("; ")}`);
      eq(cfg.meta.configName, configName, "its name");
      deepEq(cfg.staff.semitonePattern, pattern, "its staff");
      const looks = [...Array(12).keys()].map(pc => CNBConfig.resolveNotehead(cfg, pc, "crotchet", null));
      deepEq(looks.map(l => l.color || "#000000"), [...Array(12).keys()].map(pc => colours[pc % colours.length]), "colours");
      if (hollows) {
        deepEq(looks.map(l => (l.hollow ? l.shape.split("-").pop() : "solid")),
          [...Array(12).keys()].map(pc => ["solid", ...hollows][pc % 3]), "fills");
      } else {
        deepEq(looks.map(l => `${l.shape} ${l.hollow ? "hollow" : "solid"}`),
          [...Array(12).keys()].map(pc => ["kite-down solid", "kite-up hollow", "kite-up solid", "kite-down hollow"][pc % 4]), "the kites");
      }
      deepEq(Object.keys(cfg.shapes).sort(), [...new Set(looks.map(l => l.shape))].sort(), "only the shapes its rules name");
      for (const [name, shape] of Object.entries(cfg.shapes)) {
        eq(shape.semitoneHeight, height, `${name}: its height`);
        approx(shape.naturalWidth / shape.naturalHeight, widthRatio, `${name}: its proportions`, 1e-3);
        eq(shape.reference ? shape.reference.y : 0, referenceY, `${name}: its pitch point`);
        assert(CNBConfig.hasTwoStemPlaces(shape), `${name}: both stem places`);
      }
      deepEq(CNBConfig.stemChoice(cfg), { place: "middle" }, "the notation offers the choice");
      eq(cfg.engine.falseHollow, true, "false hollows");
      assert(!("stemsBehindHeads" in cfg.engine), "no retired setting (session 105)");
      eq(cfg.durations.representationMode, "repeat", "repeated heads");
      approx(cfg.durations.repeatOverlap, overlap, "their overlap");
      deepEq(cfg.timeSignature, { sizeSemis: 12, anchor: "bottom", anchorSemi: pattern[0] }, "an octave high on the lowest line");
      eq(cfg.clef.enabled && cfg.clef.glyphs[cfg.clef.active].kind, "dozenal", "the dozenal clef");
      eq(cfg.keys.enabled && cfg.keys.keySignature.enabled && cfg.keys.keySignature.stacking, "degrees", "the scale in seventh chords");
      // In the staff's middle gap every note touches a line or has a ledger;
      // where C alone floats it needs none to be told apart.
      const head = CNBLedgerSet.nominalHead(cfg);
      const below = Math.max(...pattern), above = Math.min(...pattern) + 12;
      const afloat = [];
      for (let s = below + 1; s < above; s++) {
        const touches = s + head.bottom <= below || s + head.top >= above;
        if (!touches && CNBLedgerSet.ledgersFor(cfg, [s], { minSemi: 0, maxSemi: 24 }).length === 0) afloat.push(s);
      }
      const bare = ["oval-4-369", "kite-4-369", "heart-4-369"].includes(id);
      deepEq(afloat, bare ? [12] : [], "the notes that float in the gap");
      if (bare) deepEq(cfg.ledgers.templates, [], "no gap ledgers");
      const { beyondStaff, reveal, floating, gapLedgersHold, lineStyle } = cfg.ledgers;
      deepEq({ beyondStaff, reveal, floating, gapLedgersHold, lineStyle },
        { beyondStaff: "octave-pattern", reveal: "group", floating: "next-group", gapLedgersHold: true, lineStyle: "staff" },
        "the staff extensions");
    } })),

];

// ── Clef test helpers (set 009) ───────────────────────────────────────────────

const TEST_CLEF_GLYPH = {
  displayName: "Test Clef",
  kind: "glyph",
  svgPath: "M 0 0 L 100 0 L 100 300 L 0 300 Z",
  naturalHeight: 300,
  naturalWidth: 100,
  semitoneHeight: 6,
  viewBoxMinX: 0,
  viewBoxMinY: 0,
  lilypondPath: null,
  anchorSemi: 20,
};

/** Default config with the clef enabled on a fresh copy of TEST_CLEF_GLYPH. */
function clefConfig(glyphOverrides = {}, clefOverrides = {}) {
  const config = CNBConfig.createDefault();
  config.clef = {
    ...config.clef,
    enabled: true,
    active: "test-clef",
    glyphs: { "test-clef": { ...TEST_CLEF_GLYPH, ...glyphOverrides } },
    ...clefOverrides,
  };
  return config;
}

// ── Key-signature test helpers (set 010) ─────────────────────────────────────

/** Default config with keys + key signature enabled and a C-major definition. */
function keysigConfig() {
  const config = CNBConfig.createDefault();
  config.keys.enabled = true;
  config.keys.definitions = [{ name: "C", pitchClasses: [0, 2, 4, 5, 7, 9, 11] }];
  config.keys.keySignature.enabled = true;
  return config;
}

// ── Pitch-axis test helpers (set 014) ────────────────────────────────────────

/** The design §1.1 Twinline-like map: five shared-position pairs. */
function twinlineMap() {
  return [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6].map((position, pc) => ({ pc, position }));
}

/** Default config with an enabled Twinline-like pitch axis (design §1.1). */
function pitchAxisConfig(overrides = {}) {
  const config = CNBConfig.createDefault();
  config.pitchAxis = {
    enabled: true,
    kind: "pitch-class-map-v1",
    octaveStride: 7,
    axisUnitsPerStaffSpace: 2,
    pitchClasses: twinlineMap(),
    ...overrides,
  };
  return config;
}
