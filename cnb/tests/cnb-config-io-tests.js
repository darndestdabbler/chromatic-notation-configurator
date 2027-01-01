/**
 * cnb-config-io-tests.js — Unit tests for Module 17 (Config Save/Load)
 *
 * Covers filename derivation (every branch including the throw cases),
 * plan §4.11 timestamp stamping (first save vs. later saves, no input
 * mutation), buildSaveFile, parseConfigFile's descriptive throws on
 * malformed files, mergeLoaded (partial configs gain defaults, open-keyed
 * map sections replace instead of merging, version-drift notes, non-blocking
 * validation), save→load round-trip fidelity (deep-equal, including a
 * custom-shapes config that would fail under a plain deep merge), and the
 * render() UI driven against a stub DOM (save path, load path, and the
 * malformed-file path leaving state untouched).
 */

import { CNBConfigIO } from "../ui/config-io.js";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBLilypond } from "../src/cnb-lilypond.js";
import { readFileSync } from "fs";

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function assertEqual(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${msg || "values differ"}: expected ${e}, got ${a}`);
}

function assertThrows(fn, msgPart, label) {
  let threw = null;
  try { fn(); } catch (err) { threw = err; }
  if (!threw) throw new Error(label || "expected function to throw");
  if (msgPart && !String(threw.message).includes(msgPart)) {
    throw new Error(`${label || "throw"}: message ${JSON.stringify(threw.message)} lacks ${JSON.stringify(msgPart)}`);
  }
}

// ─── HTML DOM stub (element-property event wiring, textContent clearing) ────
// Same stub pattern as the Module 12–15 tests.

function makeHtmlStubElement(tag) {
  const el = {
    tag,
    attrs: {},
    children: [],
    style: {},
    className: "",
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    appendChild(child) { this.children.push(child); return child; },
  };
  let text = "";
  Object.defineProperty(el, "textContent", {
    get: () => text,
    set: (v) => { text = String(v); if (text === "") el.children.length = 0; },
  });
  return el;
}

function withDomStub(fn) {
  const had = "document" in globalThis;
  const prev = globalThis.document;
  globalThis.document = {
    createElement: (tag) => makeHtmlStubElement(tag),
    createElementNS: (_ns, tag) => makeHtmlStubElement(tag),
  };
  try {
    return fn(makeHtmlStubElement("div"));
  } finally {
    if (had) globalThis.document = prev;
    else delete globalThis.document;
  }
}

/** All descendants (depth-first) whose className includes the given token. */
function findAll(el, token) {
  const out = [];
  for (const child of el.children || []) {
    if (String(child.className || "").split(/\s+/).includes(token)) out.push(child);
    out.push(...findAll(child, token));
  }
  return out;
}

const IO = CNBConfigIO;
const NOW_1 = "2026-07-05T12:00:00.000Z";
const NOW_2 = "2026-07-06T09:30:00.000Z";

/** A config whose open-keyed map sections all differ from the defaults. */
function customConfig() {
  const cfg = CNBConfig.createDefault();
  cfg.meta.configName = "Kite 3-6-9";
  // Replace the shapes map entirely: only a custom shape, no crotchet-minim.
  cfg.shapes = {
    "kite-up": {
      displayName: "Kite Up",
      svgPath: "M 0 -100 L 80 40 L -80 40 Z",
      svgHollowPath: null,
      naturalHeight: 140,
      naturalWidth: 160,
      semitoneHeight: 2.0,
      anchors: null,
      lilypondPath: null,
      lilypondHollowPath: null,
      lilypondAnchors: null,
    },
  };
  cfg.noteheadRules = [{
    name: "Default",
    priority: 0,
    match: { pitchClasses: "all", durations: "all", keys: "all" },
    apply: { shape: "kite-up", hollow: false, color: null, offKeyMark: false },
  }];
  cfg.noteheadRules.push({
    name: "Shamrock C",
    priority: 1,
    match: { pitchClasses: [0], durations: "all", keys: "all" },
    apply: { color: "#1b9e77" },
  });
  return cfg;
}

/** A config with the set-009 clef section enabled on two glyph entries. */
function clefEnabledConfig() {
  const cfg = CNBConfig.createDefault();
  cfg.meta.configName = "Clef Roundtrip";
  cfg.clef = {
    enabled: true,
    active: "express-b",
    glyphs: {
      "express-b": {
        displayName: "Express B Clef",
        kind: "glyph",
        svgPath: "M 0 0 L 100 0 L 100 300 L 0 300 Z",
        naturalHeight: 300,
        naturalWidth: 100,
        semitoneHeight: 6,
        viewBoxMinX: 0,
        viewBoxMinY: 0,
        lilypondPath: null,
        anchorSemi: 22.784,
      },
      "register-5": {
        displayName: "Register 5",
        kind: "text",
        text: "5",
        textHeightSemis: 4,
        anchorSemi: 18,
      },
    },
    gutter: { paddingH: 20 },
  };
  return cfg;
}

// ─── Tests ───────────────────────────────────────────────────────────────────

export const tests = [

  // ── deriveFilename ──
  {
    name: "deriveFilename: default config name → default-4-8-system.cnb.json",
    fn: () => {
      assertEqual(IO.deriveFilename("Default 4-8 System"), "default-4-8-system.cnb.json");
    },
  },
  {
    name: "deriveFilename: punctuation/space runs collapse to one hyphen; case lowered; edges trimmed",
    fn: () => {
      assertEqual(IO.deriveFilename("  My — (Weird!!) Config #2  "), "my-weird-config-2.cnb.json");
      assertEqual(IO.deriveFilename("ALLCAPS"), "allcaps.cnb.json");
      assertEqual(IO.deriveFilename("-already-slugged-"), "already-slugged.cnb.json");
    },
  },
  {
    name: "deriveFilename: throws on non-string, empty, whitespace, and no-alphanumeric names",
    fn: () => {
      assertThrows(() => IO.deriveFilename(undefined), "must be a string", "undefined");
      assertThrows(() => IO.deriveFilename(42), "must be a string", "number");
      assertThrows(() => IO.deriveFilename(""), "no letters or digits", "empty");
      assertThrows(() => IO.deriveFilename("   "), "no letters or digits", "whitespace");
      assertThrows(() => IO.deriveFilename("♯♯♯"), "no letters or digits", "symbols only");
    },
  },

  // ── stampMeta ──
  {
    name: "stampMeta: first save sets created AND modified (plan §4.11)",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      assert(cfg.meta.created === null, "precondition: default created is null");
      const stamped = IO.stampMeta(cfg, NOW_1);
      assertEqual(stamped.meta.created, NOW_1, "created");
      assertEqual(stamped.meta.modified, NOW_1, "modified");
    },
  },
  {
    name: "stampMeta: later saves preserve created and update only modified",
    fn: () => {
      const first = IO.stampMeta(CNBConfig.createDefault(), NOW_1);
      const second = IO.stampMeta(first, NOW_2);
      assertEqual(second.meta.created, NOW_1, "created preserved");
      assertEqual(second.meta.modified, NOW_2, "modified updated");
    },
  },
  {
    name: "stampMeta: does not mutate the input config",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      IO.stampMeta(cfg, NOW_1);
      assert(cfg.meta.created === null && cfg.meta.modified === null, "input untouched");
    },
  },
  {
    name: "stampMeta: empty-string created counts as unset; missing meta object is created",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      cfg.meta.created = "";
      assertEqual(IO.stampMeta(cfg, NOW_1).meta.created, NOW_1, "empty string re-stamped");
      const bare = { version: "1.0" };
      const stamped = IO.stampMeta(bare, NOW_1);
      assertEqual(stamped.meta, { created: NOW_1, modified: NOW_1 }, "meta created from scratch");
    },
  },
  {
    name: "stampMeta: throws on a timestamp that is not a parseable ISO string",
    fn: () => {
      assertThrows(() => IO.stampMeta(CNBConfig.createDefault(), undefined), "Invalid timestamp", "undefined");
      assertThrows(() => IO.stampMeta(CNBConfig.createDefault(), "not a date"), "Invalid timestamp", "garbage");
      assertThrows(() => IO.stampMeta(CNBConfig.createDefault(), 1234567890), "Invalid timestamp", "number");
    },
  },

  // ── buildSaveFile ──
  {
    name: "buildSaveFile: returns stamped config, pretty JSON of it, and derived filename",
    fn: () => {
      const built = IO.buildSaveFile(CNBConfig.createDefault(), { now: NOW_1 });
      assertEqual(built.filename, "default-4-8-system.cnb.json", "filename");
      assertEqual(built.config.meta.created, NOW_1, "stamped created");
      assertEqual(JSON.parse(built.json), built.config, "json is the stamped config");
      assert(built.json.includes("\n  "), "json is pretty-printed");
    },
  },
  {
    name: "buildSaveFile: does not mutate input; throws on non-object config and missing configName",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      IO.buildSaveFile(cfg, { now: NOW_1 });
      assert(cfg.meta.created === null, "input untouched");
      assertThrows(() => IO.buildSaveFile(null), "must be an object", "null config");
      const noName = CNBConfig.createDefault();
      noName.meta.configName = "";
      assertThrows(() => IO.buildSaveFile(noName, { now: NOW_1 }), "no letters or digits", "empty name");
      delete noName.meta;
      assertThrows(() => IO.buildSaveFile(noName, { now: NOW_1 }), "must be a string", "missing meta");
    },
  },

  // ── parseConfigFile ──
  {
    name: "parseConfigFile: valid JSON object parses; root must be a plain object",
    fn: () => {
      assertEqual(IO.parseConfigFile('{"version":"1.0"}'), { version: "1.0" }, "object ok");
      assertThrows(() => IO.parseConfigFile("[1,2,3]"), "an array", "array root");
      assertThrows(() => IO.parseConfigFile("null"), "null", "null root");
      assertThrows(() => IO.parseConfigFile("42"), "number", "number root");
      assertThrows(() => IO.parseConfigFile('"hi"'), "string", "string root");
    },
  },
  {
    name: "parseConfigFile: descriptive throws on non-string input and malformed JSON",
    fn: () => {
      assertThrows(() => IO.parseConfigFile(undefined), "must be a string", "undefined");
      assertThrows(() => IO.parseConfigFile('{"version": '), "not valid JSON", "truncated");
      assertThrows(() => IO.parseConfigFile("not json at all"), "not valid JSON", "garbage");
    },
  },

  // ── mergeLoaded ──
  {
    name: "mergeLoaded: partial config gains defaults for everything it omits",
    fn: () => {
      const { config } = IO.mergeLoaded({ version: "1.0", staff: { semitonePattern: [3, 6, 9] } });
      assertEqual(config.staff.semitonePattern, [3, 6, 9], "provided array replaces");
      assertEqual(config.staff.midpoint, 12, "omitted staff field from defaults");
      assert("crotchet-minim" in config.shapes, "omitted shapes section from defaults");
      assertEqual(config.display.pxPerSemi, 16, "omitted display from defaults");
    },
  },
  {
    name: "mergeLoaded: provided open-keyed maps REPLACE defaults (no resurrected entries)",
    fn: () => {
      const parsed = {
        version: "1.0",
        shapes: { "kite-up": { displayName: "Kite Up" } },
        durations: { repeatOverlap: 0.25 },
      };
      const { config } = IO.mergeLoaded(parsed);
      assertEqual(Object.keys(config.shapes), ["kite-up"], "default shape not resurrected");
      // Fixed-schema neighbors still merged from defaults:
      assertEqual(config.durations.representationMode, "shape", "sibling field from defaults");
    },
  },
  {
    name: "mergeLoaded: map sections the file omits stay at defaults",
    fn: () => {
      const { config } = IO.mergeLoaded({ version: "1.0" });
      assertEqual(config, CNBConfig.createDefault(), "empty file → pure defaults");
    },
  },
  {
    name: "mergeLoaded: a config saved with a palette loads with its colours on the noteheads (session 37)",
    fn: () => {
      const { config, validation } = IO.mergeLoaded({
        version: "1.0",
        palette: {
          name: "Two", useCBSafe: true, schemeSymbols: { "#1b9e77": "shamrock-1b9e77" },
          colors: [{ pc: 0, hex: "#1b9e77", name: "Shamrock" }, { pc: 1, hex: "#000000" }],
          cbSafeColors: [{ pc: 0, hex: "#0077bb" }],
        },
      });
      assert(!("palette" in config), "no palette after load");
      assertEqual(CNBConfig.resolveNotehead(config, 0, "crotchet", null).color, "#1b9e77", "C keeps its colour");
      assertEqual(CNBConfig.resolveNotehead(config, 1, "crotchet", null).color, null, "black stays none");
      assertEqual(validation.errors, [], "valid");
      assert(!IO.REPLACE_PATHS.some(p => p[0] === "palette"), "no palette map in REPLACE_PATHS");
    },
  },
  {
    name: "mergeLoaded: a key signature saved with a style loads as the one model (session 54)",
    fn: () => {
      const saved = style => ({
        version: "1.0",
        keys: { enabled: true, keySignature: { enabled: true, style,
          looks: { all: { color: "#ff0000" } }, signs: { heightSemis: 4 }, placement: { position: "bottom-set" } } },
      });
      const acc = IO.mergeLoaded(saved("accidentals"));
      const ks = acc.config.keys.keySignature;
      assert(!("style" in ks), "no style after load");
      assertEqual([ks.notes, ks.stacking, ks.heights], ["altered", "fifths", "scale"], "the traditional signature, climbing");
      assertEqual(ks.looks, { all: {}, natural: {}, flat: { sign: "flat", color: null }, sharp: { sign: "sharp", color: null },
        line: {}, space: {}, spelled: {} }, "black signs, the defaults merged over the model");
      assertEqual(ks.signs.heightSemis, 4, "the signs' size kept");
      assertEqual(ks.placement.position, "bottom-set", "the place kept");
      assertEqual(acc.validation.errors, [], "valid");
      const chords = IO.mergeLoaded(saved("notehead-chords")).config.keys.keySignature;
      assert(!("style" in chords), "notehead-chords: no style after load");
      assertEqual([chords.notes, chords.stacking, chords.looks.all], ["all", "degrees", { color: "#ff0000" }], "the rest as saved");
    },
  },
  {
    name: "REPLACE_PATHS: includes the set-009 clef.glyphs open-keyed map",
    fn: () => {
      assert(IO.REPLACE_PATHS.some(p => p.length === 2 && p[0] === "clef" && p[1] === "glyphs"),
        "clef.glyphs listed in REPLACE_PATHS");
    },
  },
  {
    name: "mergeLoaded: provided clef.glyphs REPLACE defaults wholesale; sibling clef fields still merge",
    fn: () => {
      const parsed = {
        version: "1.0",
        clef: {
          enabled: true,
          active: "only-glyph",
          glyphs: { "only-glyph": { displayName: "Only", kind: "glyph", anchorSemi: 15 } },
        },
      };
      const { config } = IO.mergeLoaded(parsed);
      assertEqual(Object.keys(config.clef.glyphs), ["only-glyph"], "glyph map taken as saved");
      assertEqual(config.clef.active, "only-glyph", "active from file");
      assertEqual(config.clef.enabled, true, "enabled from file");
      assertEqual(config.clef.gutter, { paddingH: 12 }, "omitted gutter merged from defaults");
    },
  },
  {
    name: "mergeLoaded: a config file predating the clef section gains the default-off clef",
    fn: () => {
      const { config } = IO.mergeLoaded({ version: "1.0", staff: { semitonePattern: [4, 8] } });
      assertEqual(config.clef,
        { enabled: false, active: null, glyphs: {}, gutter: { paddingH: 12 } },
        "default-off clef section added");
    },
  },
  {
    name: "mergeLoaded: a null/wrong-typed map section falls back to merge behavior (defaults kept)",
    fn: () => {
      const { config } = IO.mergeLoaded({ version: "1.0", shapes: null, clef: { glyphs: null } });
      assertEqual(config.shapes, CNBConfig.createDefault().shapes, "null shapes → default shapes kept");
      assertEqual(config.clef.glyphs, {}, "null glyphs → default kept");
    },
  },
  {
    name: "mergeLoaded: version notes — missing version and drifted version are advisories",
    fn: () => {
      assert(IO.mergeLoaded({}).notes[0].includes("no version field"), "missing version noted");
      assert(IO.mergeLoaded({ version: "0.9" }).notes[0].includes('"0.9"'), "drift noted");
      assertEqual(IO.mergeLoaded({ version: "1.0" }).notes, [], "matching version → no notes");
    },
  },
  {
    name: "mergeLoaded: validation is returned but does not block the load",
    fn: () => {
      const { config, validation } = IO.mergeLoaded({ version: "1.0", staff: { semitonePattern: [4] } });
      assert(validation.valid === false, "invalid config detected");
      assert(validation.errors.some(e => e.includes("at least 2")), "staff error surfaced");
      assertEqual(config.staff.semitonePattern, [4], "config still returned as loaded");
    },
  },
  {
    name: "mergeLoaded: throws on a non-object argument (caller bug)",
    fn: () => {
      assertThrows(() => IO.mergeLoaded(null), "parseConfigFile", "null");
      assertThrows(() => IO.mergeLoaded([1]), "parseConfigFile", "array");
    },
  },

  // ── Round-trip fidelity (spec step 3) ──
  {
    name: "round-trip: default config save → load is deep-equal (stamped config)",
    fn: () => {
      const built = IO.buildSaveFile(CNBConfig.createDefault(), { now: NOW_1 });
      const loaded = IO.loadFromText(built.json);
      assertEqual(loaded.config, built.config, "deep-equal after round trip");
      assert(loaded.validation.valid, "round-tripped default config valid");
      assertEqual(loaded.notes, [], "no version notes");
    },
  },
  {
    name: "round-trip: custom-shape config is deep-equal (map replacement, no default bleed-through)",
    fn: () => {
      const built = IO.buildSaveFile(customConfig(), { now: NOW_1 });
      const loaded = IO.loadFromText(built.json);
      assertEqual(loaded.config, built.config, "deep-equal after round trip");
      assertEqual(Object.keys(loaded.config.shapes), ["kite-up"], "only the saved shape");
    },
  },
  {
    name: "round-trip: clef-enabled config (glyph + text entries, float anchor) is deep-equal after save → load",
    fn: () => {
      const built = IO.buildSaveFile(clefEnabledConfig(), { now: NOW_1 });
      const loaded = IO.loadFromText(built.json);
      assertEqual(loaded.config, built.config, "deep-equal after round trip");
      assertEqual(Object.keys(loaded.config.clef.glyphs).sort(), ["express-b", "register-5"],
        "exactly the saved glyph entries");
      assertEqual(loaded.config.clef.glyphs["express-b"].anchorSemi, 22.784,
        "float anchorSemi survives");
      assert(loaded.validation.valid, "round-tripped clef config valid");
    },
  },
  {
    name: "round-trip: keys-enabled config (definitions with tonicPc, non-default keySignature) is deep-equal after save → load",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      cfg.meta.configName = "Keysig Roundtrip";
      cfg.keys = {
        enabled: true,
        definitions: [
          { name: "C", pitchClasses: [0, 2, 4, 5, 7, 9, 11] },
          { name: "Mystery", pitchClasses: [3, 7, 10], tonicPc: 7 },
        ],
        offKeyMark: {},
        keySignature: {
          ...cfg.keys.keySignature,
          enabled: true,
          // The designer's settings (session 48), off their defaults.
          stacking: "parity-stacks",
          looks: { ...cfg.keys.keySignature.looks, all: { heightSemis: 1.2 }, sharp: { color: "#ff0000" } },
          placement: { rule: "scale-from-tonic", tonicOctave: 2, position: "bottom-set" },
          separator: { enabled: false, color: "#123abc", thicknessPct: 40, extentSemis: 6, shareThickness: false },
        },
      };
      const built = IO.buildSaveFile(cfg, { now: NOW_1 });
      const loaded = IO.loadFromText(built.json);
      assertEqual(loaded.config, built.config, "deep-equal after round trip");
      assertEqual(loaded.config.keys.definitions.length, 2, "exactly the saved definitions");
      assertEqual(loaded.config.keys.definitions[1].tonicPc, 7, "optional tonicPc survives");
      assertEqual(loaded.config.keys.keySignature.placement.tonicOctave, 2,
        "explicit placement octave survives");
      assert(loaded.validation.valid, "round-tripped keysig config valid");
    },
  },
  {
    name: "mergeLoaded: a config file predating the keySignature subsection gains it default-off (no REPLACE_PATHS entry needed — s1 decision D6: fixed-shape object + array definitions)",
    fn: () => {
      // Pre-set-010 file shape: keys with enabled/definitions only.
      const { config } = IO.mergeLoaded({
        version: "1.0",
        keys: { enabled: true, definitions: [{ name: "G", pitchClasses: [7] }], offKeyMark: {} },
      });
      assertEqual(config.keys.enabled, true, "enabled from file");
      assertEqual(config.keys.definitions, [{ name: "G", pitchClasses: [7] }],
        "definitions array taken as saved (arrays replace wholesale in Module A merge)");
      assertEqual(config.keys.keySignature, CNBConfig.createDefault().keys.keySignature,
        "default-off keySignature subsection added");
      // Partial keySignature: omitted fields gain defaults (fixed-shape merge).
      const partial = IO.mergeLoaded({
        version: "1.0",
        keys: { keySignature: { enabled: true, style: "notehead-chords", columnGap: 2 } },
      });
      assertEqual(partial.config.keys.keySignature.columnGap, 2, "provided field kept");
      assertEqual(partial.config.keys.keySignature.separator,
        CNBConfig.createDefault().keys.keySignature.separator,
        "omitted separator merged from defaults");
    },
  },
  {
    name: "round-trip: second save of a loaded config preserves created, updates modified",
    fn: () => {
      const first = IO.buildSaveFile(CNBConfig.createDefault(), { now: NOW_1 });
      const loaded = IO.loadFromText(first.json);
      const second = IO.buildSaveFile(loaded.config, { now: NOW_2 });
      assertEqual(second.config.meta.created, NOW_1, "created survives save→load→save");
      assertEqual(second.config.meta.modified, NOW_2, "modified re-stamped");
    },
  },
  {
    name: "loadFromText: malformed text throws (the render() load path catches this)",
    fn: () => {
      assertThrows(() => IO.loadFromText("{oops"), "not valid JSON", "malformed");
      assertThrows(() => IO.loadFromText("[]"), "an array", "array root");
    },
  },

  // ── render(): construction ──
  {
    name: "render: throws without getConfig; builds save row, load row, status/error/validation areas",
    fn: () => withDomStub((container) => {
      assertThrows(() => IO.render(container, {}), "getConfig", "missing accessor");
      IO.render(container, { getConfig: () => CNBConfig.createDefault() });
      const root = container.children[0];
      assertEqual(root.className, "cnb-config-io", "root class");
      assert(findAll(root, "cnb-cio-save").length === 1, "save button");
      const file = findAll(root, "cnb-cio-file")[0];
      assert(file && file.type === "file", "file input");
      assertEqual(file.getAttribute("accept"), ".json,application/json", "accept attr");
      assert(typeof file.onchange === "function", "file input change wired");
      assert(findAll(root, "cnb-cio-status").length === 1, "status area");
      assert(findAll(root, "cnb-cio-error").length === 1, "error area");
      assert(findAll(root, "cnb-cio-validation").length === 1, "validation area");
    }),
  },
  {
    name: "render: filename preview shows the derived name, or the derive error for a bad name",
    fn: () => withDomStub((container) => {
      const good = IO.render(container, { getConfig: () => CNBConfig.createDefault() });
      assertEqual(findAll(good.root, "cnb-cio-filename")[0].textContent,
        "default-4-8-system.cnb.json", "derived preview");
      const badCfg = CNBConfig.createDefault();
      badCfg.meta.configName = "";
      const bad = IO.render(container, { getConfig: () => badCfg });
      const preview = findAll(bad.root, "cnb-cio-filename")[0];
      assert(preview.className.includes("cnb-cio-filename-error"), "error class");
      assert(preview.textContent.includes("no filename"), "error text");
    }),
  },

  // ── render(): save path ──
  {
    name: "render save: button click delivers the file via download() and reports through onSave",
    fn: () => withDomStub((container) => {
      const cfg = CNBConfig.createDefault();
      const downloads = [];
      const saves = [];
      const api = IO.render(container, {
        getConfig: () => cfg,
        now: () => NOW_1,
        download: (d) => downloads.push(d),
        onSave: (stamped, info) => saves.push({ stamped, info }),
      });
      const btn = findAll(api.root, "cnb-cio-save")[0];
      btn.onclick();
      assertEqual(downloads.length, 1, "one download");
      assertEqual(downloads[0].filename, "default-4-8-system.cnb.json", "filename");
      assertEqual(saves.length, 1, "one onSave");
      assertEqual(saves[0].stamped.meta.created, NOW_1, "stamped config handed to host");
      assertEqual(JSON.parse(downloads[0].json), saves[0].stamped, "downloaded json = stamped config");
      assert(findAll(api.root, "cnb-cio-status")[0].textContent.includes("Saved as default-4-8-system.cnb.json"),
        "status updated");
      assertEqual(findAll(api.root, "cnb-cio-error")[0].textContent, "", "no error");
    }),
  },
  {
    name: "render save: underivable filename → error shown, no download, no onSave",
    fn: () => withDomStub((container) => {
      const cfg = CNBConfig.createDefault();
      cfg.meta.configName = "♯♯♯";
      let downloads = 0, saves = 0;
      const api = IO.render(container, {
        getConfig: () => cfg,
        now: () => NOW_1,
        download: () => downloads++,
        onSave: () => saves++,
      });
      assert(api.save() === null, "save returns null");
      assert(downloads === 0 && saves === 0, "no download, no onSave");
      assert(findAll(api.root, "cnb-cio-error")[0].textContent.includes("Save failed"), "error surfaced");
    }),
  },
  {
    name: "render save: download() failure is surfaced and onSave is not called",
    fn: () => withDomStub((container) => {
      let saves = 0;
      const api = IO.render(container, {
        getConfig: () => CNBConfig.createDefault(),
        now: () => NOW_1,
        download: () => { throw new Error("disk on fire"); },
        onSave: () => saves++,
      });
      assert(api.save() === null, "save returns null");
      assert(saves === 0, "no onSave after failed delivery");
      assert(findAll(api.root, "cnb-cio-error")[0].textContent.includes("disk on fire"), "cause surfaced");
    }),
  },

  // ── render(): load path ──
  {
    name: "render load: valid text → onLoad(config, {validation, notes}), status + validation shown",
    fn: () => withDomStub((container) => {
      const built = IO.buildSaveFile(customConfig(), { now: NOW_1 });
      const loads = [];
      const api = IO.render(container, {
        getConfig: () => CNBConfig.createDefault(),
        onLoad: (config, info) => loads.push({ config, info }),
      });
      const result = api.loadText(built.json, "kite.cnb.json");
      assert(result !== null, "load succeeded");
      assertEqual(loads.length, 1, "one onLoad");
      assertEqual(loads[0].config, built.config, "merged config handed to host");
      assert(loads[0].info.validation.valid === false || loads[0].info.validation.valid === true,
        "validation handed to host");
      const status = findAll(api.root, "cnb-cio-status")[0].textContent;
      assert(status.includes("Loaded kite.cnb.json") && status.includes("Kite 3-6-9"), "status names file and config");
    }),
  },
  {
    name: "render load: validation errors and warnings render in the validation area (load not blocked)",
    fn: () => withDomStub((container) => {
      const loads = [];
      const api = IO.render(container, {
        getConfig: () => CNBConfig.createDefault(),
        onLoad: (config, info) => loads.push({ config, info }),
      });
      api.loadText('{"version":"1.0","staff":{"semitonePattern":[4]}}');
      assertEqual(loads.length, 1, "onLoad still called");
      assert(findAll(api.root, "cnb-cio-verror").length > 0, "errors rendered");
      assert(findAll(api.root, "cnb-cio-valid").length === 0, "no valid badge");
      // A clean default file renders the valid badge and its warnings:
      api.loadText(IO.buildSaveFile(CNBConfig.createDefault(), { now: NOW_1 }).json);
      assert(findAll(api.root, "cnb-cio-valid").length === 1, "valid badge");
      assert(findAll(api.root, "cnb-cio-vwarning").length > 0, "warnings rendered (default has W3)");
    }),
  },
  {
    name: "render load: version-drift note renders in the validation area",
    fn: () => withDomStub((container) => {
      const api = IO.render(container, { getConfig: () => CNBConfig.createDefault() });
      api.loadText('{"version":"0.9"}');
      const notes = findAll(api.root, "cnb-cio-note");
      assert(notes.length === 1 && notes[0].textContent.includes('"0.9"'), "drift note shown");
    }),
  },
  {
    name: "render load: malformed file → error shown, onLoad NOT called, app state untouched",
    fn: () => withDomStub((container) => {
      let loads = 0;
      const api = IO.render(container, {
        getConfig: () => CNBConfig.createDefault(),
        onLoad: () => loads++,
      });
      assert(api.loadText("{not json") === null, "load returns null");
      assert(loads === 0, "onLoad not called");
      assert(findAll(api.root, "cnb-cio-error")[0].textContent.includes("not valid JSON"), "cause surfaced");
      assert(api.loadText("[1,2]") === null, "array root rejected");
      assert(loads === 0, "onLoad still not called");
    }),
  },
  {
    name: "render load: filename preview reflects the LOADED config once the host adopts it",
    fn: () => withDomStub((container) => {
      // Host wiring like the test page: onLoad replaces the shared config.
      let hostConfig = CNBConfig.createDefault();
      const api = IO.render(container, {
        getConfig: () => hostConfig,
        onLoad: (config) => { hostConfig = config; },
      });
      assertEqual(findAll(api.root, "cnb-cio-filename")[0].textContent,
        "default-4-8-system.cnb.json", "preview before load");
      api.loadText(IO.buildSaveFile(customConfig(), { now: NOW_1 }).json);
      assertEqual(findAll(api.root, "cnb-cio-filename")[0].textContent,
        "kite-3-6-9.cnb.json", "preview shows the loaded config's derived name");
    }),
  },
  {
    name: "render: a failed load keeps the previous successful load's validation display",
    fn: () => withDomStub((container) => {
      const api = IO.render(container, { getConfig: () => CNBConfig.createDefault() });
      api.loadText(IO.buildSaveFile(CNBConfig.createDefault(), { now: NOW_1 }).json);
      assert(findAll(api.root, "cnb-cio-valid").length === 1, "valid badge from good load");
      api.loadText("{broken");
      assert(findAll(api.root, "cnb-cio-error")[0].textContent.includes("Load failed"), "error shown");
      assert(findAll(api.root, "cnb-cio-valid").length === 1, "prior validation display intact");
    }),
  },

  // ── Hostile input (session 6) ─────────────────────────────────────────────

  {
    name: "mergeLoaded: an older-version save missing later sections loads with the version note and defaults filled",
    fn: () => {
      // Shaped like a pre-set-009 save: no clef section, keys without
      // keySignature, no pitchAxis.
      const old = CNBConfig.createDefault();
      old.version = "0.9";
      delete old.clef;
      delete old.keys.keySignature;
      const { config, validation, notes } = IO.mergeLoaded(JSON.parse(JSON.stringify(old)));
      assert(notes.length === 1 && notes[0].includes('"0.9"'), "version note: " + notes.join("; "));
      assertEqual(config.clef, CNBConfig.createDefault().clef, "clef section defaulted");
      assertEqual(config.keys.keySignature, CNBConfig.createDefault().keys.keySignature,
        "keySignature defaulted");
      assert(!("pitchAxis" in config), "no pitchAxis invented");
      assert(validation.valid, "loads clean: " + validation.errors.join("; "));
    },
  },
  {
    name: "mergeLoaded: a legacy-monolith-shaped save is rejected naming the field",
    fn: () => {
      // The legacy single-file app saved its App object: shapes as an array.
      const legacy = { meta: { name: "Old" }, shapes: [{ name: "kite" }], noteheadPalette: {} };
      assertThrows(() => IO.mergeLoaded(legacy), 'field "shapes" should be an object, got an array',
        "legacy save rejected");
    },
  },
  {
    name: "mergeLoaded: wrong-kinded sections are rejected naming the first such field",
    fn: () => {
      assertThrows(() => IO.mergeLoaded({ staff: { semitonePattern: "4,8" } }),
        '"staff.semitonePattern" should be an array, got a string', "string for array");
      assertThrows(() => IO.mergeLoaded({ noteheadRules: {} }),
        '"noteheadRules" should be an array, got an object', "object for array");
      assertThrows(() => IO.mergeLoaded({ clef: { gutter: "wide" } }),
        '"clef.gutter" should be an object', "nested");
      assertThrows(() => IO.mergeLoaded({ display: { pxPerSemi: "big" } }),
        '"display.pxPerSemi" should be a number, got a string', "number field");
      assertThrows(() => IO.mergeLoaded({ engine: { falseHollow: "no" } }),
        '"engine.falseHollow" should be a boolean', "boolean field");
    },
  },
  {
    name: "mergeLoaded: a config with the retired engine.stemsBehindHeads, true or false, loads as one without it, with no warning or note (session 105)",
    fn: () => {
      const plain = IO.mergeLoaded({ version: CNBConfig.VERSION, engine: { indent: 5 } });
      for (const v of [true, false]) {
        const saved = { version: CNBConfig.VERSION, engine: { indent: 5, stemsBehindHeads: v } };
        assert(JSON.stringify(IO.mergeLoaded(saved)) === JSON.stringify(plain), `${v}: the same config, validation and notes`);
        assert(saved.engine.stemsBehindHeads === v, `${v}: the file's own object is unchanged`);
      }
      assert(plain.notes.length === 0, "no notes");
    },
  },
  {
    name: "mergeLoaded: a config from an older version loads without the settings it retired, and none draws a warning (session 116)",
    fn: () => {
      const saved = {
        version: CNBConfig.VERSION,
        staff: { lineDefaults: { thicknessPct: 20 }, lineOverrides: { 4: { style: "dashed" } } },
        ledgers: { lineDefaults: { color: "black" }, lineOverrides: {} },
        display: { stemThicknessPct: 26, stemExtension: 2.5 },
        durations: { repeatCounts: { minim: 2 } },
        keys: { keySignature: { style: "accidentals", gutter: { paddingH: 8 }, dot: { radiusPct: 60 }, tonicOctave: null } },
        engine: { stemThickness: null, useAccessibleColors: false, multinotePadding: -0.5, stemsBehindHeads: true },
        palette: { colors: [{ pc: 0, hex: "#1b9e77", name: "Shamrock" }], useCBSafe: false },
      };
      const { config, validation } = IO.mergeLoaded(JSON.parse(JSON.stringify(saved)));
      assertEqual(validation.warnings.filter(w => w.includes("not a setting")), [], "no unknown key");
      assert(validation.valid, validation.errors.join("; "));
      assertEqual(config.staff, CNBConfig.createDefault().staff, "nothing of the line settings left");
      const sized = JSON.parse(readFileSync(new URL("../fixtures/sized-config.json", import.meta.url), "utf8"));
      assertEqual(IO.mergeLoaded(sized).validation.warnings.filter(w => w.includes("not a setting")), [],
        "the sized fixture, saved before session 34");
    },
  },
  {
    name: "load, save: an unknown key is a warning that stops nothing, and $schema is kept, unwarned and not exported (session 116)",
    fn: () => {
      const $schema = "https://configurator.darndestdabbler.org/schemas/1.0/config.schema.json";
      const text = JSON.stringify({ $schema, version: "1.0", staff: { semitonePatern: [3, 6, 9] } });
      const { config, validation } = IO.loadFromText(text);
      assert(validation.valid, "it loads, valid");
      assertEqual(validation.warnings.filter(w => w.includes("not a setting")),
        ['staff.semitonePatern is not a setting this version knows, and is not read: the nearest known name is "semitonePattern"'], "one warning");
      const saved = JSON.parse(IO.buildSaveFile(config, { now: NOW_1 }).json);
      assertEqual(saved.$schema, $schema, "a save keeps $schema");
      const { $schema: _, ...without } = config;
      assertEqual(CNBLilypond.generate(config), CNBLilypond.generate(without), "the exporter ignores it");
    },
  },
  {
    name: "mergeLoaded: engine.falseHollowColor loads as white when absent, keeps a colour, and refuses a wrong kind (session 105)",
    fn: () => {
      const color = (engine) => IO.mergeLoaded({ engine }).config.engine.falseHollowColor;
      assert(color({ falseHollow: true }) === "#ffffff", "absent");
      assert(color({ falseHollowColor: "#f4ecd8" }) === "#f4ecd8", "kept");
      assertThrows(() => color({ falseHollowColor: 7 }), '"engine.falseHollowColor" should be a string', "wrong kind");
    },
  },
  {
    name: "mergeLoaded: timeSignature (session 100) loads as the default when absent, keeps its values, and refuses a wrong kind",
    fn: () => {
      const absent = IO.mergeLoaded({ engine: { falseHollow: true } });
      assert(JSON.stringify(absent.config.timeSignature) ===
        JSON.stringify({ sizeSemis: null, anchor: "bottom", anchorSemi: null }),
        "absent loads as the default");
      assert(absent.validation.valid, "and is valid");
      const set = IO.mergeLoaded({ timeSignature: { sizeSemis: 10, anchor: "top", anchorSemi: 4 } });
      assert(set.config.timeSignature.sizeSemis === 10 && set.config.timeSignature.anchor === "top" &&
        set.config.timeSignature.anchorSemi === 4, "values kept");
      const one = IO.mergeLoaded({ timeSignature: { anchorSemi: 4 } });
      assert(one.config.timeSignature.sizeSemis === null && one.config.timeSignature.anchor === "bottom" &&
        one.config.timeSignature.anchorSemi === 4, "a missing field loads as its default");
      assertThrows(() => IO.mergeLoaded({ timeSignature: { anchor: 2 } }),
        "timeSignature.anchor", "the anchor's kind");
      assertThrows(() => IO.mergeLoaded({ timeSignature: 10 }),
        '"timeSignature" should be an object', "the section's kind");
      const wrong = IO.mergeLoaded({ timeSignature: { sizeSemis: "big" } });
      assert(!wrong.validation.valid &&
        wrong.validation.errors.includes('timeSignature.sizeSemis must be null or a finite number (got "big")'),
        "a field of the wrong type is refused by validation");
    },
  },
  {
    name: "mergeLoaded: kind check leaves user map keys, extra keys and null-default fields alone",
    fn: () => {
      const cfg = customConfig();
      cfg.keys.keySignature.placement.tonicOctave = 1;   // default null: number allowed
      cfg.clef.active = "none-yet";         // default null: string allowed
      cfg.extraNote = ["kept"];             // not in the schema
      const { config } = IO.mergeLoaded(JSON.parse(JSON.stringify(cfg)));
      assert(config.keys.keySignature.placement.tonicOctave === 1 && config.clef.active === "none-yet", "null-default fields");
      assert("kite-up" in config.shapes, "map keys not checked against defaults");
      assertEqual(config.extraNote, ["kept"], "extra key untouched");
    },
  },
  {
    name: "mergeLoaded: a file that still makes validation throw is a schema error, not a crash",
    fn: () => {
      // Elements of the wrong kind pass the section-level check (the
      // sections ARE an array / an object) but break Module A's validator.
      assertThrows(() => IO.mergeLoaded({ noteheadRules: [null] }),
        "does not match the configuration schema", "null rule");
      assertThrows(() => IO.mergeLoaded({ shapes: { kite: null } }),
        "does not match the configuration schema", "null shape entry");
    },
  },
  {
    name: "render load: truncated JSON and non-JSON text show 'not valid JSON' without calling onLoad",
    fn: () => withDomStub((container) => {
      let loads = 0;
      const api = IO.render(container, { getConfig: () => CNBConfig.createDefault(), onLoad: () => loads++ });
      const full = IO.buildSaveFile(CNBConfig.createDefault(), { now: NOW_1 }).json;
      for (const text of [full.slice(0, Math.floor(full.length / 2)), "Shape: kite-up\nColor: red", ""]) {
        assert(api.loadText(text, "bad.json") === null, "load returns null");
        assert(findAll(api.root, "cnb-cio-error")[0].textContent.includes("not valid JSON"),
          "cause shown for " + JSON.stringify(text.slice(0, 20)));
      }
      assert(loads === 0, "onLoad never called");
    }),
  },
  {
    name: "save and load keep a shape's two stem places, and add none to a shape without them (session 104)",
    fn: () => {
      const config = CNBConfig.createDefault();
      const plain = config.shapes["crotchet-minim"];
      const points = { crotchetUp: { x: 0, y: -43 }, crotchetDown: { x: 0, y: 43 } };
      config.shapes.both = { ...CNBConfig.clone(plain), anchorsPlace: "side", otherAnchors: points,
        lilypondOtherAnchors: { crotchetUp: { x: 0, y: 0.43 }, crotchetDown: { x: 0, y: -0.43 } } };
      const loaded = IO.loadFromText(IO.buildSaveFile(config, { now: NOW_1 }).json);
      assertEqual(loaded.config.shapes, config.shapes, "shapes");
      assertEqual(loaded.validation.errors, [], "errors");
      assert(!("anchorsPlace" in loaded.config.shapes["crotchet-minim"]), "no place added");
    },
  },
  {
    name: "render load: a wrong-kinded file shows the field in the error area without calling onLoad",
    fn: () => withDomStub((container) => {
      let loads = 0;
      const api = IO.render(container, { getConfig: () => CNBConfig.createDefault(), onLoad: () => loads++ });
      assert(api.loadText(JSON.stringify({ shapes: [] })) === null, "load returns null");
      assert(loads === 0, "onLoad not called");
      assert(findAll(api.root, "cnb-cio-error")[0].textContent.includes('"shapes" should be an object'),
        "field named in the visible error");
    }),
  },
  {
    name: "render load: a throwing onLoad leaves a visible error and loadText does not throw",
    fn: () => withDomStub((container) => {
      const api = IO.render(container, {
        getConfig: () => CNBConfig.createDefault(),
        onLoad: () => { throw new Error("the preview could not render this config"); },
      });
      let result;
      try { result = api.loadText(IO.buildSaveFile(CNBConfig.createDefault(), { now: NOW_1 }).json, "x.json"); }
      catch (err) { throw new Error("loadText threw: " + err.message); }
      assert(result === null, "failed adoption returns null");
      assert(findAll(api.root, "cnb-cio-error")[0].textContent ===
        "Load failed: the preview could not render this config", "error shown");
      assert(findAll(api.root, "cnb-cio-status")[0].textContent === "", "no Loaded status");
      assert(findAll(api.root, "cnb-cio-valid").length === 0, "no validation badge for the refused config");
    }),
  },
];
