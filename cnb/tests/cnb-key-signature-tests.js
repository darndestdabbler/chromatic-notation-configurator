/**
 * cnb-key-signature-tests.js — Unit tests for the set-010 key-signature
 * feature
 *
 * Covers: the key signature's LilyPond export (the default config against
 * its baseline fixture; an enabled signature left to the engine's 'chord, a
 * disabled one exported as 'none — session 30), the tonic
 * resolution chain (D3), auto/explicit vertical anchoring (D4), the
 * notehead-chords layout (the operator-directed default mirroring the
 * engine's keysig.ly: scale + octave tonic interleaved into two columns =
 * two stacked 7th chords, ledgers beneath, gold separator bar), the dot
 * style, resolution parity with CNBCard, and the collection's keysig
 * gutter column composing after the clef.
 *
 * The keySignature SECTION tests (schema defaults, merge, validation) live
 * in cnb-config-tests.js — they are Module A behavior (spec step 2
 * "config-test additions"); parseTonicPc tests live in cnb-music-tests.js
 * (Module B behavior).
 */

import fs from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import path from "node:path";

import { CNBConfig } from "../src/cnb-config.js";
import { CNBMusic } from "../src/cnb-music.js";
import { CNBGrid } from "../src/cnb-grid.js";
import { CNBKeySignature } from "../src/cnb-key-signature.js";
import { CNBAccidentalGlyphs } from "../src/cnb-accidental-glyphs.js";
import { CNBScheme } from "../src/cnb-scheme.js";
import { CNBCollection } from "../src/cnb-collection.js";
import { CNBCard } from "../src/cnb-card.js";
import { CNBNotehead } from "../src/cnb-notehead.js";
import { CNBLilypond } from "../src/cnb-lilypond.js";
import { CNBClef } from "../src/cnb-clef.js";
import { CNBStaff } from "../src/cnb-staff.js";
import { CNBConfigIO } from "../ui/config-io.js";
import { CNBBuiltinClefs } from "../ui/builtin-clefs.js";
import { findEngine, measureSpacing, readKeys } from "./engine-probe.js";
import { withSvgStub, withDomStub } from "./svg-stub.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FIXTURES = path.join(__dirname, "..", "fixtures");
const GALLERY_DIR = path.join(__dirname, "..", "assets", "examples", "gallery");
const BASELINE_PATH = path.join(FIXTURES, "default-export-baseline.ly");
const SIGNATURE_BASELINE = path.join(FIXTURES, "key-signature-baseline.json");
const STYLES_BASELINE = path.join(FIXTURES, "key-signature-styles-baseline.json");

// ─── The signature on the canvas, pinned (session 48) ───────────────────────
//
// The key-signature designer (design docs/planning/key-signature-designer-
// design.md) adds settings whose defaults are today's signature. Every probe
// renders CNBCollection.render at crotchet through the stub DOM, with keys and
// the signature on and one key defined, and hashes the JSON of the tree. The
// hashes in cnb/fixtures/key-signature-baseline.json were captured by
// captureSignatureBaseline() with the code before the designer, so a match
// proves each fixture and gallery file draws its signature exactly as before.
// The fixture's description lists the intentional re-captures since: in
// session 50 every probe, for the scale stack spaced by its ink (engine
// 1.4.1); the sized fixture and the Hass and Trilinear files, when each
// head's ledgers took its own width; and the Clairnote SN and DN files,
// which took their own Clairnote-style signatures (dots and slashed dots),
// so their probes pin those signatures instead, and again in session 55, when
// the files took Clairnote's own signatures (dots with tails, the tails
// imported shapes placed by their reference points). The Clairnote probes of
// key-signature-styles-baseline.json were re-captured in session 55 too.
// In session 58 the export probes of the Kite 4-369 and Oval-4-369 fixtures,
// which are in repeat mode, were re-captured when a repeat-mode export began
// writing cnb:multinote-overlap; their signatures are unchanged. They were
// re-captured again in session 72, when a repeat-mode export began writing
// cnb:multinote-stem-on-head and the Kite fixture's minim attachments were
// centred; their signatures are unchanged. In session 79 the drawn probes of
// the gallery files with a clef were re-captured in both files, the clef
// drawn 0.75 staff spaces after the staff's start and the marks spaced from a
// glyph clef's origin; their exports are unchanged. In session 89 the Kite
// 4-369 probes were re-captured in both files, drawn and exported, when the
// fixture lost its ledger line; every other probe matched its hash. In
// session 90 the Kite 4-369 and Oval-4-369 export probes of
// key-signature-styles-baseline.json were re-captured, when the two fixtures
// took the octave-groups ledgers beyond the staff; their drawn probes, and
// every probe of key-signature-baseline.json, matched their hashes. In
// session 94 the Kite 4-369 and Oval-4-369 probes were re-captured in both
// files, drawn and exported, when the fixtures took the staff extensions
// (ledgers.beyondStaff "octave-pattern"): the cards draw each note's
// continued lines, the row's grid grows to hold them, and a mark beyond the
// staff takes its continued lines as ledgers. In session 96 the Kite 4-369
// and Oval-4-369 export probes of key-signature-styles-baseline.json were
// re-captured, when the export split the staff extensions into the gap
// ledgers and engine 1.11.0's continued lines; every other probe matched.
// In session 99 every drawn probe of both files was re-captured, when the
// cards came to draw each stem over its noteheads, after them, as the engine
// layers it; the export probes matched their hashes. In session 105 every
// drawn probe of both was re-captured, when each stem went under its
// noteheads, clipped to the outside of their outlines, and a hollow took the
// card's own background; the export probes matched their hashes. In session
// 107 the Oval-4-369 probes were re-captured in both files, drawn and
// exported, when the notation was rebuilt on the operator's new oval; every
// other probe matched its hash. In session 108 the Kite 4-369 probes were, in
// both files, drawn and exported, when it took the operator's new kites, a C
// solid black, the clef and the time signature; every other probe matched. In
// session 111 every export probe of key-signature-styles-baseline.json was
// re-captured, when the export's header came to name engine 1.14.0, and the Kite
// 4-369 and Oval-4-369 ones again, when the two took cnb:collision-semitones;
// every drawn probe matched its hash.

/** The keys each probe draws: name, pitch classes and tonic. */
const SIGNATURE_KEYS = [
  { name: "C major", pitchClasses: [0, 2, 4, 5, 7, 9, 11], tonicPc: 0 },
  { name: "A minor", pitchClasses: [9, 11, 0, 2, 4, 5, 7], tonicPc: 9 },
  { name: "D major", pitchClasses: [2, 4, 6, 7, 9, 11, 1], tonicPc: 2 },
  { name: "E♭ major", pitchClasses: [3, 5, 7, 8, 10, 0, 2], tonicPc: 3 },
];

/** The pinned probes: [{ id, config, options }], in a fixed order. */
export function signatureProbes() {
  const load = file => CNBConfigIO.loadFromText(fs.readFileSync(file, "utf8")).config;
  const sources = [
    ["default", CNBConfig.createDefault()],
    ...["kite-4-369-config.json", "oval-4-369-config.json", "sized-config.json"]
      .map(f => [f, load(path.join(FIXTURES, f))]),
    ...fs.readdirSync(GALLERY_DIR).filter(f => f.endsWith(".json")).sort()
      .map(f => [`gallery/${f}`, load(path.join(GALLERY_DIR, f))]),
  ];
  const probes = [];
  for (const [id, source] of sources) {
    for (const key of SIGNATURE_KEYS) {
      const config = CNBConfig.clone(source);
      config.keys.enabled = true;
      config.keys.definitions = [CNBConfig.clone(key)];
      config.keys.keySignature.enabled = true;
      probes.push({ id: `${id} · ${key.name}`, config, options: { durations: ["crotchet"], keys: [key.name] } });
    }
  }
  return probes;
}

/** Recompute every probe's hash (used to write the fixture, and by the pin). */
export function captureSignatureBaseline() {
  return signatureProbes().map(p => {
    const json = withDomStub(container => JSON.stringify(CNBCollection.render(container, p.config, p.options)));
    return { id: p.id, sha256: createHash("sha256").update(json).digest("hex"), length: json.length };
  });
}

/**
 * The probes of key-signature-styles-baseline.json, hashed (session 54; a
 * function since session 55, to re-capture the Clairnote files): each
 * fixture and gallery file saved with one of session 53's styles and a place,
 * in four keys, loaded through CNBConfigIO.loadFromText, which converts the
 * style, then drawn, and exported with all four keys.
 */
export function captureStylesBaseline() {
  const load = file => CNBConfigIO.loadFromText(fs.readFileSync(file, "utf8")).config;
  const sources = [
    ["default", CNBConfig.createDefault()],
    ...["kite-4-369-config.json", "oval-4-369-config.json", "sized-config.json"].map(f => [f, load(path.join(FIXTURES, f))]),
    ...fs.readdirSync(GALLERY_DIR).filter(f => f.endsWith(".json")).sort().map(f => [`gallery/${f}`, load(path.join(GALLERY_DIR, f))]),
  ];
  const saved = (source, style, position, definitions) => {
    const config = CNBConfig.clone(source);
    config.keys.enabled = true;
    config.keys.definitions = CNBConfig.clone(definitions);
    const ks = config.keys.keySignature;
    config.keys.keySignature = { ...ks, enabled: true, style, placement: { ...ks.placement, position } };
    return CNBConfigIO.loadFromText(JSON.stringify(config)).config;
  };
  const sha = text => createHash("sha256").update(text).digest("hex");
  const current = [];
  for (const [id, source] of sources) {
    for (const [style, position] of [["notehead-chords", "middle"], ["accidentals", "middle"], ["accidentals", "every-set"]]) {
      for (const key of SIGNATURE_KEYS) {
        const config = saved(source, style, position, [key]);
        assert(!("style" in config.keys.keySignature), `${id} ${style}: no style after load`);
        const json = withDomStub(c => JSON.stringify(CNBCollection.render(c, config, { durations: ["crotchet"], keys: [key.name] })));
        current.push({ id: `${id} · ${style} · ${position} · ${key.name}`, sha256: sha(json), length: json.length });
      }
      const ly = CNBLilypond.generate(saved(source, style, position, SIGNATURE_KEYS)).replace(/^%% Date: .*$/m, "");
      current.push({ id: `${id} · ${style} · ${position} · export`, sha256: sha(ly), length: ly.length });
    }
  }
  return current;
}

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

function approx(a, b, msg, tol = 1e-6) {
  if (!(Math.abs(a - b) <= tol)) throw new Error(`${msg || "approx"}: expected ${b}, got ${a}`);
}

/** Normalize an export for comparison: date line + line endings. */
function normalizeLy(text) {
  return text
    .replace(/\r\n/g, "\n")
    .replace(/^%% Date: .*$/m, "%% Date: <NORMALIZED>");
}

/** Parse "translate(x,y)" into numbers. */
function parseTranslate(transform) {
  const m = /translate\(([-\d.eE+]+),([-\d.eE+]+)\)/.exec(transform || "");
  assert(m, `transform "${transform}" has no translate()`);
  return { x: parseFloat(m[1]), y: parseFloat(m[2]) };
}

const C_MAJOR = { name: "C", pitchClasses: [0, 2, 4, 5, 7, 9, 11] };

/** The traditional signature (session 54, design §13.2): session 51's
 *  "accidentals" style as the one model converts it, black signs climbing. */
const TRADITIONAL = CNBConfig.signatureStyleToModel({ keys: { keySignature: { style: "accidentals" } } }).keys.keySignature;
const A_MAJOR = { name: "A", pitchClasses: [9, 11, 1, 2, 4, 6, 8] };

/** Default config with keys + key signature enabled and the given defs. */
function keysigConfig(definitions = [C_MAJOR], ksOverrides = {}) {
  const config = CNBConfig.createDefault();
  config.keys.enabled = true;
  config.keys.definitions = CNBConfig.clone(definitions);
  config.keys.keySignature = {
    ...config.keys.keySignature,
    enabled: true,
    ...CNBConfig.clone(ksOverrides),
  };
  return config;
}

// Default-shape geometry at pxPerSemi 16 (crotchet-minim:
// semitoneHeight 2.724, naturalHeight 272.4, naturalWidth 344.852).
const PX_PER_SEMI = 16;
const MARK_W = (2.724 * PX_PER_SEMI / 272.4) * 344.852; // ≈ 55.17632
// 160% of a semitone = the engine bar's 0.4 staff-space at the default
// staff's 4 semitones per space (s2 UAT engine-render measurement).
const SEPARATOR_PX = (160 / 100) * PX_PER_SEMI;         // 25.6
// The engine's spacing (session 34): 0.75 staff spaces before the ink;
// the first card's notehead centred 4.8636 after it, behind its column
// padding (16) and its ledger (1.5 notehead widths). 64 px per staff space.
// The ink (session 50, engine 1.4.1): in C major both stacks of the default
// staff have a ledger (C's and D's in the gap, C′'s above), which reaches a
// sixth of the head's width and its 0.1-staff-space cap past the marks.
const OVERHANG = MARK_W / 6 + 0.1 * 64;                    // ≈ 15.596
const PAD_LEFT = 0.75 * 64 + OVERHANG;
const PAD_RIGHT = 4.8636 * 64 - (16 + 0.75 * MARK_W) + OVERHANG;
const GUTTER_W = PAD_LEFT + 2 * MARK_W + PAD_RIGHT;
const GRID_RANGE = { minSemi: -4, maxSemi: 28 };
const semiToYExpected = semi => (28 - semi) * PX_PER_SEMI;

export const tests = [

  // ── Export (session 30, LY spec 1.3.7 §5.6) ────────────────────────────

  { name: "export: the default config matches default-export-baseline.ly byte-for-byte", fn: () => {
      const baseline = normalizeLy(fs.readFileSync(BASELINE_PATH, "utf8"));
      const current = normalizeLy(CNBLilypond.generate(CNBConfig.createDefault()));
      eq(current, baseline, "default export");
    }},

  { name: "export: a keysig-enabled config engraves the engine's signature, and the same config disabled exports 'none", fn: () => {
      const enabled = keysigConfig();
      const disabled = CNBConfig.clone(enabled);
      disabled.keys.keySignature.enabled = false;
      assert(!CNBLilypond.generate(enabled).includes("cnb:keysig-style"), "enabled at the defaults: the engine's 'chord");
      assert(CNBLilypond.generate(disabled).includes("#(set! cnb:keysig-style 'none)"), "disabled: no signature engraved");
    }},

  { name: "signature baseline: every fixture and gallery file draws its signature exactly as before the designer, in four keys", fn: () => {
      const baseline = JSON.parse(fs.readFileSync(SIGNATURE_BASELINE, "utf8")).probes;
      const current = captureSignatureBaseline();
      deepEq(current.map(p => p.id), baseline.map(p => p.id), "the probes");
      const changed = current.filter((p, i) => p.sha256 !== baseline[i].sha256 || p.length !== baseline[i].length);
      assert(changed.length === 0, `drawn differently: ${changed.map(p => p.id).join(", ")}`);
    }},

  // Engine-backed (session 48, design §9): the key-signature designer's mark
  // table is keyed by the tonic's spelling and the key's pitch classes, so
  // the engine must read both from the score's \key. A Staff engraver reads
  // them at each engraved signature: an enharmonic pair (F♯ and G♭ major,
  // the same pitch classes), a flat key, a key change, the signature repeated
  // at a system start, and a transposed score. Skips with the reason logged
  // without LilyPond or the engine.
  { name: "engine (key identity): the tonic's spelling and the key's pitch classes are read from \\key, at a key change, a system start and under \\transpose", fn: async () => {
      const engine = findEngine();
      if (engine.skip) { console.log(`      (skipped: ${engine.skip})`); return; }
      const got = await readKeys(engine, CNBLilypond.generate(CNBConfig.createDefault()),
        "\\key fis \\major c'1 \\key ges \\major c'1 \\break c'1 \\key bes \\major c'1 " +
        "\\transpose c d { \\key c \\major c'1 }");
      if (got.error) throw new Error(got.error);
      const FIS = { notename: 3, alteration: 0.5, pitchClasses: [1, 3, 5, 6, 8, 10, 11] };
      const GES = { notename: 4, alteration: -0.5, pitchClasses: [1, 3, 5, 6, 8, 10, 11] };
      const BES = { notename: 6, alteration: -0.5, pitchClasses: [0, 2, 3, 5, 7, 9, 10] };
      const D = { notename: 1, alteration: 0, pitchClasses: [1, 2, 4, 6, 7, 9, 11] };
      const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
      // Each key in the order engraved; a signature at a system start
      // repeats the key in force, so consecutive repeats are collapsed.
      const sequence = got.keys.filter((k, i) => i === 0 || !same(k, got.keys[i - 1]));
      deepEq(sequence, [FIS, GES, BES, D], "the keys engraved, in order");
      // The \break repeats G♭ major's signature at the second system's start.
      assert(got.keys.filter(k => same(k, GES)).length >= 2,
        `G♭ major is read again at the system start (read ${JSON.stringify(got.keys)})`);
    }},

  // ── activeKey gating (decision D5) ─────────────────────────────────────

  { name: "activeKey: null unless keys.enabled AND keySignature.enabled AND the key resolves", fn: () => {
      eq(CNBKeySignature.activeKey(CNBConfig.createDefault(), "C"), null, "default config");
      const keysOnly = keysigConfig();
      keysOnly.keys.keySignature.enabled = false;
      eq(CNBKeySignature.activeKey(keysOnly, "C"), null, "signature disabled");
      const ksOnly = keysigConfig();
      ksOnly.keys.enabled = false;
      eq(CNBKeySignature.activeKey(ksOnly, "C"), null, "keys disabled (E2 gate)");
      eq(CNBKeySignature.activeKey(keysigConfig(), null), null, "no key selected");
      eq(CNBKeySignature.activeKey(keysigConfig(), "G"), null, "unknown key name");
      const noPcs = keysigConfig([{ name: "C", pitchClasses: [] }]);
      eq(CNBKeySignature.activeKey(noPcs, "C"), null, "definition without usable pitch classes");
      const ok = CNBKeySignature.activeKey(keysigConfig(), "C");
      eq(ok.name, "C", "resolved name");
      deepEq(ok.def.pitchClasses, C_MAJOR.pitchClasses, "resolved definition");
    }},

  // ── Tonic resolution chain (decision D3) ───────────────────────────────

  { name: "parseTonicPc: natural note letters, either case", fn: () => {
      eq(CNBKeySignature.parseTonicPc("C"), 0);
      eq(CNBKeySignature.parseTonicPc("D"), 2);
      eq(CNBKeySignature.parseTonicPc("g"), 7);
      eq(CNBKeySignature.parseTonicPc("A"), 9);
      eq(CNBKeySignature.parseTonicPc("B"), 11);
    }},

  { name: "parseTonicPc: sharps and flats, ASCII and unicode accidentals", fn: () => {
      eq(CNBKeySignature.parseTonicPc("F#"), 6);
      eq(CNBKeySignature.parseTonicPc("F♯ minor"), 6);
      eq(CNBKeySignature.parseTonicPc("Eb"), 3);
      eq(CNBKeySignature.parseTonicPc("B♭ Dorian"), 10);
      eq(CNBKeySignature.parseTonicPc("bb"), 10, "lowercase b tonic + flat");
      eq(CNBKeySignature.parseTonicPc("Cb"), 11, "flat wraps below C");
    }},

  { name: "parseTonicPc: trailing words and leading whitespace are tolerated", fn: () => {
      eq(CNBKeySignature.parseTonicPc("C major"), 0);
      eq(CNBKeySignature.parseTonicPc("  A"), 9);
    }},

  { name: "parseTonicPc: null when the name does not begin with a note letter", fn: () => {
      eq(CNBKeySignature.parseTonicPc("Mystery"), null);
      eq(CNBKeySignature.parseTonicPc(""), null);
      eq(CNBKeySignature.parseTonicPc(null), null);
      eq(CNBKeySignature.parseTonicPc(undefined), null);
    }},

  { name: "tonicPc: explicit tonicPc → parsed name → first listed pitch class", fn: () => {
      eq(CNBKeySignature.tonicPc({ name: "C", pitchClasses: [0], tonicPc: 4 }), 4, "explicit tonicPc wins");
      eq(CNBKeySignature.tonicPc({ name: "F# minor", pitchClasses: [0] }), 6, "parsed from name");
      eq(CNBKeySignature.tonicPc({ name: "Mystery", pitchClasses: [7, 9] }), 7, "first-pc fallback");
    }},

  // ── Vertical anchoring (decision D4) ───────────────────────────────────

  { name: "tonicSemi: auto centers the octave span on staff.midpoint, ties resolve upward", fn: () => {
      const cfg = keysigConfig();
      // C, midpoint 12: |0+6−12| = |12+6−12| = 6 → tie → upward → 12
      // (engine parity: keysig.ly anchors the C tonic at the staff center).
      eq(CNBKeySignature.tonicSemi(cfg, { name: "C", pitchClasses: [0] }), 12, "C → 12");
      eq(CNBKeySignature.tonicSemi(cfg, { name: "A", pitchClasses: [9] }), 9, "A → 9");
      eq(CNBKeySignature.tonicSemi(cfg, { name: "B", pitchClasses: [11] }), 11, "B → 11");
      eq(CNBKeySignature.tonicSemi(cfg, { name: "F#", pitchClasses: [6] }), 6, "F# → 6 (span centered exactly)");
      const highMid = keysigConfig();
      highMid.staff.midpoint = 18;
      eq(CNBKeySignature.tonicSemi(highMid, { name: "C", pitchClasses: [0] }), 12, "midpoint 18 → C span 12–24 centered on it");
    }},

  { name: "tonicSemi: explicit integer placement.tonicOctave overrides the auto rule", fn: () => {
      const cfg = keysigConfig([C_MAJOR], { placement: { rule: "scale-from-tonic", tonicOctave: 2 } });
      eq(CNBKeySignature.tonicSemi(cfg, { name: "C", pitchClasses: [0] }), 24, "octave 2 → 24");
      eq(CNBKeySignature.tonicSemi(cfg, { name: "A", pitchClasses: [9] }), 33, "octave 2 → 33");
    }},

  // ── Placement rule surface (verification round-1 remediation) ──────────

  { name: "placement.rule: unknown rule renders nothing (signatureSemis null, gutterWidth 0)", fn: () => {
      const cfg = keysigConfig([C_MAJOR], { placement: { rule: "spiral", tonicOctave: null } });
      eq(CNBKeySignature.signatureSemis(cfg, "C"), null, "unknown rule → null");
      eq(CNBKeySignature.gutterWidth(cfg, PX_PER_SEMI, "C"), 0, "unknown rule → no gutter");
      const absent = keysigConfig([C_MAJOR], { placement: {} });
      deepEq(CNBKeySignature.signatureSemis(absent, "C"),
             [12, 14, 16, 17, 19, 21, 23, 24], "absent rule defaults to scale-from-tonic");
    }},

  // ── signatureSemis ──────────────────────────────────────────────────────

  { name: "signatureSemis: the key's scale ascending from the tonic plus the octave tonic (keysig.ly's 8 pitches)", fn: () => {
      deepEq(CNBKeySignature.signatureSemis(keysigConfig(), "C"),
             [12, 14, 16, 17, 19, 21, 23, 24], "C major from semi 12");
      const aMinor = keysigConfig([{ name: "A minor", pitchClasses: [9, 11, 0, 2, 4, 5, 7] }]);
      deepEq(CNBKeySignature.signatureSemis(aMinor, "A minor"),
             [9, 11, 12, 14, 16, 17, 19, 21], "A natural minor from semi 9");
      const dupes = keysigConfig([{ name: "C", pitchClasses: [0, 0, 7, 7] }]);
      deepEq(CNBKeySignature.signatureSemis(dupes, "C"), [12, 19, 24], "duplicate pitch classes collapse");
      eq(CNBKeySignature.signatureSemis(CNBConfig.createDefault(), "C"), null, "null when inactive");
    }},

  // ── measure / gutterWidth ───────────────────────────────────────────────

  { name: "gutterWidth: 0 when disabled or no key selected (no gutter reserved)", fn: () => {
      eq(CNBKeySignature.gutterWidth(CNBConfig.createDefault(), PX_PER_SEMI, "C"), 0, "disabled → 0");
      eq(CNBKeySignature.gutterWidth(keysigConfig(), PX_PER_SEMI, null), 0, "no key → 0");
      eq(CNBKeySignature.gutterWidth(keysigConfig(), PX_PER_SEMI, "G"), 0, "unknown key → 0");
    }},

  { name: "gutterWidth: notehead-chords → two columns plus the engine's spacing either side (the separator adds no width)", fn: () => {
      approx(CNBKeySignature.gutterWidth(keysigConfig(), PX_PER_SEMI, "C"), GUTTER_W, "2 notehead columns + the engine's spacing");
      const noBar = keysigConfig([C_MAJOR], { separator: { enabled: false } });
      approx(CNBKeySignature.gutterWidth(noBar, PX_PER_SEMI, "C"), GUTTER_W, "separator on/off does not change the width");
      const retired = keysigConfig([C_MAJOR], { gutter: { paddingH: 40 } });
      approx(CNBKeySignature.gutterWidth(retired, PX_PER_SEMI, "C"), GUTTER_W, "a retired gutter.paddingH is not read");
    }},

  { name: "padding: the engine's spacing either side, the right side from the first card's notehead centre when given", fn: () => {
      const config = keysigConfig();
      const p = CNBKeySignature.padding(config, PX_PER_SEMI, "C");
      approx(p.left, PAD_LEFT, "0.75 staff spaces before the ink, the first stack's ledger");
      approx(p.right, PAD_RIGHT, "a mark-sized notehead's column stands for the first card");
      approx(CNBKeySignature.padding(config, PX_PER_SEMI, "C", 100).right, 4.8636 * 64 - 100 + OVERHANG, "first card centred 100 px in");
      approx(CNBKeySignature.gutterWidth(config, PX_PER_SEMI, "C", 100), PAD_LEFT + 2 * MARK_W + 4.8636 * 64 - 100 + OVERHANG, "gutterWidth follows");
      eq(CNBKeySignature.padding(config, PX_PER_SEMI, null), null, "no key: null");
    }},

  { name: "gutterWidth: after a clef the marks start 3.5 staff spaces after the clef glyph's left edge", fn: () => {
      const config = keysigConfig();
      config.clef.enabled = true;
      config.clef.glyphs = { four: { displayName: "4", kind: "text", text: "4", textHeightSemis: 4, anchorSemi: 14 } };
      config.clef.active = "four";
      const glyph = CNBClef.measure(config.clef.glyphs.four, PX_PER_SEMI).pixelWidth;
      const clefPad = config.clef.gutter.paddingH;
      const left = CNBKeySignature.gutterWidth(config, PX_PER_SEMI, "C") - 2 * MARK_W - PAD_RIGHT;
      approx(clefPad + glyph + clefPad + left - clefPad, 3.5 * 64, "glyph left edge → marks: 3.5 staff spaces");
    }},

  { name: "gutterWidth: 0 for an unknown placement rule (validation reports it; renderer inactive); a carried style is not read", fn: () => {
      const cfg = keysigConfig([C_MAJOR], { placement: { rule: "spiral" } });
      eq(CNBKeySignature.gutterWidth(cfg, PX_PER_SEMI, "C"), 0, "unknown rule → no gutter");
      eq(CNBKeySignature.measure(cfg, PX_PER_SEMI, "C"), null, "measure null");
      approx(CNBKeySignature.gutterWidth(keysigConfig([C_MAJOR], { style: "dot" }), PX_PER_SEMI, "C"), GUTTER_W,
        "style is retired (session 54): the default signature's gutter");
    }},

  { name: "measure: null (and gutterWidth 0) when no referenced shape resolves", fn: () => {
      const cfg = keysigConfig();
      cfg.noteheadRules = [{
        name: "Broken", priority: 0,
        match: { pitchClasses: "all", durations: "all", keys: "all" },
        apply: { shape: "missing-shape", hollow: false, color: null, offKeyMark: false },
      }];
      eq(CNBKeySignature.measure(cfg, PX_PER_SEMI, "C"), null, "measure null");
      eq(CNBKeySignature.gutterWidth(cfg, PX_PER_SEMI, "C"), 0, "gutter 0");
    }},

  // ── render: notehead-chords (the operator-directed default) ────────────

  { name: "render: nothing rendered and null returned when inactive", fn: () => {
      withSvgStub(svg => {
        const config = CNBConfig.createDefault();
        const grid = CNBGrid.create(config, GRID_RANGE);
        eq(CNBKeySignature.render(svg, grid, config, "C"), null, "returns null");
        eq(svg.children.length, 0, "no children appended");
      });
    }},

  { name: "render: separator bar, two ledger layers, 8 noteheads — in that paint order (engine layering: bar at the bottom)", fn: () => {
      withSvgStub(svg => {
        const config = keysigConfig();
        const grid = CNBGrid.create(config, GRID_RANGE);
        const g = CNBKeySignature.render(svg, grid, config, "C");
        eq(g.getAttribute("class"), "cnb-key-signature", "group class");
        eq(g.children.length, 1 + 2 + 8, "separator + 2 ledger groups + 8 noteheads");
        // keysig.ly stencil-adds the gold bar UNDER the notehead/ledger
        // stencil (s2 UAT engine-render correction of the s1 layering).
        eq(g.children[0].tag, "line", "separator drawn first (bottom layer)");
        eq(g.children[1].getAttribute("class"), "cnb-ledger-set", "even-column ledgers next");
        eq(g.children[2].getAttribute("class"), "cnb-ledger-set", "odd-column ledgers next");
        // C major on the default 4-8 staff: even column [12,16,19,23] needs
        // the C-ledger at 12; odd column [14,17,21,24] needs 12 (D triggers
        // the C-ledger), 14, and 24 — the shared octave-aware ledger rules.
        eq(g.children[1].children.length, 1, "even column: ledger at 12");
        eq(g.children[2].children.length, 3, "odd column: ledgers at 12, 14, 24");
      });
    }},

  { name: "render: interleaved columns form the two stacked 7th chords (even left, odd right)", fn: () => {
      withSvgStub(svg => {
        const config = keysigConfig();
        const grid = CNBGrid.create(config, GRID_RANGE);
        const g = CNBKeySignature.render(svg, grid, config, "C");
        const noteheads = g.children.slice(3, 11);
        const leftX = PAD_LEFT + MARK_W / 2;
        const rightX = leftX + MARK_W;
        const semis = [12, 14, 16, 17, 19, 21, 23, 24];
        noteheads.forEach((nh, i) => {
          const { x, y } = parseTranslate(nh.getAttribute("transform"));
          approx(x, i % 2 === 0 ? leftX : rightX, `notehead ${i} column x`);
          approx(y, semiToYExpected(semis[i]), `notehead ${i} grid y`);
        });
        // Even column = scale degrees 1-3-5-7 (C E G B: C major 7th on the
        // root); odd column = degrees 2-4-6-8 (D F A C: minor 7th on the
        // second degree) — the keysig.ly reading pinned by the operator
        // directive.
        const evenSemis = semis.filter((_, i) => i % 2 === 0);
        const oddSemis = semis.filter((_, i) => i % 2 === 1);
        deepEq(evenSemis.map(s => ((s % 12) + 12) % 12), [0, 4, 7, 11], "left column = Cmaj7");
        deepEq(oddSemis.map(s => ((s % 12) + 12) % 12), [2, 5, 9, 0], "right column = Dmin7");
      });
    }},

  { name: "render: separator bar runs through the middle of the two columns (the engine's gold stem), spans midpoint ± extentSemis", fn: () => {
      withSvgStub(svg => {
        const config = keysigConfig();
        const grid = CNBGrid.create(config, GRID_RANGE);
        const g = CNBKeySignature.render(svg, grid, config, "C");
        const line = g.children[0];
        // keysig.ly bar x = max-notehead-x-offset − width/2 — exactly
        // midway between the column centers (engine-SVG-verified in s2
        // UAT: bar x 7.0212 = midpoint of columns 6.3545/7.6880).
        approx(parseFloat(line.getAttribute("x1")), PAD_LEFT + MARK_W, "bar x = column midpoint");
        eq(line.getAttribute("x1"), line.getAttribute("x2"), "vertical");
        approx(parseFloat(line.getAttribute("y1")), semiToYExpected(24), "top at midpoint+12");
        approx(parseFloat(line.getAttribute("y2")), semiToYExpected(0), "bottom at midpoint−12");
        eq(line.getAttribute("stroke"), "#ffd42a", "engine cnb:gold");
        // Engine bar = 0.4 staff-space (both sps-3 and sps-4 renders) →
        // 160% of a semitone on the default sps-4 staff.
        approx(parseFloat(line.getAttribute("stroke-width")), SEPARATOR_PX, "thickness 0.4 staff-space (160% of a semitone at sps 4)");
      });
    }},

  { name: "render: separator disabled → no bar element", fn: () => {
      withSvgStub(svg => {
        const config = keysigConfig([C_MAJOR], { separator: { enabled: false } });
        const grid = CNBGrid.create(config, GRID_RANGE);
        const g = CNBKeySignature.render(svg, grid, config, "C");
        eq(g.children.length, 10, "2 ledger groups + 8 noteheads only");
        assert(g.children.every(c => c.tag !== "line"), "no separator line");
      });
    }},

  { name: "render: notehead hollow/color parity with CNBCard.resolveNotehead (A major exercises hollow sharps)", fn: () => {
      withSvgStub(svg => {
        const config = keysigConfig([A_MAJOR]);
        for (let pc = 0; pc < 12; pc++) {
          config.noteheadRules.push({ name: `PC${pc}`, priority: 2, match: { pitchClasses: [pc], durations: "all", keys: "all" },
            apply: { color: `#1000${pc.toString(16).padStart(2, "0")}`.toUpperCase() } });
        }
        const grid = CNBGrid.create(config, GRID_RANGE);
        const g = CNBKeySignature.render(svg, grid, config, "A");
        const semis = CNBKeySignature.signatureSemis(config, "A");
        const noteheads = g.children.slice(3, 3 + semis.length);
        noteheads.forEach((nh, i) => {
          const pc = ((semis[i] % 12) + 12) % 12;
          const expected = CNBCard.resolveNotehead(config, pc, "crotchet", "A");
          eq(nh.children[0].getAttribute("fill"), expected.color, `notehead ${i} color parity`);
          eq(nh.children.length, expected.hollow ? 2 : 1, `notehead ${i} hollow overlay parity`);
        });
      });
    }},

  { name: "render: the selected key is the rule-match context for signature noteheads (engine keysig parity)", fn: () => {
      withSvgStub(svg => {
        const config = keysigConfig();
        config.noteheadRules.push({
          name: "C-key color", priority: 5,
          match: { pitchClasses: "all", durations: "all", keys: ["C"] },
          apply: { color: "#123456" },
        });
        const grid = CNBGrid.create(config, GRID_RANGE);
        const g = CNBKeySignature.render(svg, grid, config, "C");
        const noteheads = g.children.slice(3, 11);
        assert(noteheads.every(nh => nh.children[0].getAttribute("fill") === "#123456"),
          "key-scoped rule applies to the signature");
        // Cards still resolve with key = null (key rows deferred), so the
        // key-scoped rule must NOT apply there.
        eq(CNBCard.resolveNotehead(config, 0, "crotchet", null).color, "#000000", "cards unaffected");
      });
    }},

  // ── render: unknown placement rule renders nothing ──────────────────────

  { name: "render: an unknown placement rule renders nothing and returns null (validation reports it)", fn: () => {
      withSvgStub(svg => {
        const config = keysigConfig([C_MAJOR], { placement: { rule: "spiral" } });
        const grid = CNBGrid.create(config, GRID_RANGE);
        eq(CNBKeySignature.render(svg, grid, config, "C"), null, "returns null");
        eq(svg.children.length, 0, "nothing appended");
      });
    }},

  // ── Collection integration ─────────────────────────────────────────────

  { name: "collection: default config renders no keysig column (layout unchanged)", fn: () => {
      withDomStub(container => {
        const root = CNBCollection.render(container, CNBConfig.createDefault(), { keys: ["C"] });
        const columns = root.children[0].children
          .find(c => c.className === "preview-container").children
          .find(c => c.className === "pc-columns");
        eq(columns.children.length, 13, "13 cards, no gutter columns");
        assert(columns.children.every(c => c.className === "pc-col"), "cards only");
      });
    }},

  // Engine-backed (session 34): the signature's gutter gives the engine's
  // spacing. In the default config with G's signature, the marks start where
  // the engraved signature starts after the staff's start (or after a text
  // clef's left edge), and the first card's notehead is centred as far after
  // the marks as the first engraved notehead (±0.005 staff spaces). Skips
  // with the reason logged without LilyPond or the engine.
  { name: "gutter (engine): the marks and the first notehead sit where the engine spaces them — with and without a clef, with marks wider than the first card's notehead, fixed and fluid at any row width", fn: async () => {
      const engine = findEngine();
      if (engine.skip) { console.log(`      (skipped: ${engine.skip})`); return; }
      const G = { name: "G", pitchClasses: [7, 9, 11, 0, 2, 4, 6] };
      const BF = { name: "B♭", pitchClasses: [10, 0, 2, 3, 5, 7, 9] };
      const failures = [];
      // A signature from the mark table is spaced by its ink (session 49,
      // engine handoff 030 §3): G's stacks at each change of parity, its first
      // and last stacks with no ledger, then its first stack with a ledger
      // reaching past the marks (G♭ with ledgers in the top line set).
      // The spacing is in staff spaces, so it holds at any magnification.
      // Sharps or flats (session 51) are spaced by their boxes, the flat's in
      // the optical size LilyPond picks for the staff's magnification.
      for (const { label, clef, wideG, stacking, position, magnify, gallery, traditional, flat, signs, kite, clefHeight } of [
        { label: "no clef" }, { label: "text clef", clef: true }, { label: "a wide G mark", wideG: true },
        { label: "text clef, magnify 1", clef: true, magnify: "1" },
        { label: "mark table, no clef", stacking: "parity-stacks" },
        { label: "mark table, text clef", clef: true, stacking: "parity-stacks" },
        { label: "mark table, the top line set", position: "top-set" },
        { label: "mark table, text clef, magnify 5/2", clef: true, stacking: "parity", magnify: "5/2" },
        // Clairnote's dots, each with its own ledgers, and their tails (session
        // 55), which reach out to the left and take no ledgers.
        { label: "Clairnote SN, dots and tails", gallery: "clairnote-sn.json" },
        { label: "Clairnote SN, text clef", gallery: "clairnote-sn.json", clef: true },
        { label: "sharps, no clef", traditional: true },
        { label: "sharps, text clef", traditional: true, clef: true },
        { label: "flats, no clef", traditional: true, flat: true },
        { label: "flats, text clef", traditional: true, flat: true, clef: true },
        // Sized by hand (session 52), and at other magnifications.
        { label: "sharps 5 semitones, no clef", traditional: true, signs: 5 },
        { label: "sharps 5 semitones, text clef", traditional: true, signs: 5, clef: true },
        { label: "flats 1.5 semitones, text clef", traditional: true, flat: true, signs: 1.5, clef: true },
        { label: "sharps, text clef, magnify 1", traditional: true, clef: true, magnify: "1" },
        { label: "flats 5 semitones, text clef, magnify 5/2", traditional: true, flat: true, signs: 5, clef: true, magnify: "5/2" },
        // Kite 4-369's staff, 3 semitones a staff space, at each magnification.
        { label: "Kite, sharps, no clef", traditional: true, kite: true },
        { label: "Kite, flats 4 semitones, text clef", traditional: true, flat: true, signs: 4, clef: true, kite: true },
        { label: "Kite, sharps, text clef, magnify 1", traditional: true, clef: true, magnify: "1", kite: true },
        { label: "Kite, flats 4 semitones, no clef, magnify 1", traditional: true, flat: true, signs: 4, magnify: "1", kite: true },
        { label: "Kite, sharps 4 semitones, text clef, magnify 5/2", traditional: true, signs: 4, clef: true, magnify: "5/2", kite: true },
        { label: "Kite, flats, no clef, magnify 5/2", traditional: true, flat: true, magnify: "5/2", kite: true },
        // The built-in clefs, 0.75 staff spaces after the staff's start
        // (session 79), the marks after them measured from the staff's start.
        { label: "treble clef", clef: "treble" },
        { label: "treble clef, magnify 1", clef: "treble", magnify: "1" },
        { label: "treble clef, magnify 5/2", clef: "treble", magnify: "5/2" },
        { label: "dozenal clef", clef: "dozenal" },
        { label: "dozenal clef, magnify 1", clef: "dozenal", magnify: "1" },
        { label: "dozenal clef, magnify 5/2", clef: "dozenal", magnify: "5/2" },
        { label: "mark table, treble clef, magnify 5/2", clef: "treble", stacking: "parity-stacks", magnify: "5/2" },
        { label: "sharps, dozenal clef, magnify 1", traditional: true, clef: "dozenal", magnify: "1" },
        { label: "Kite, flats, treble clef", traditional: true, flat: true, clef: "treble", kite: true },
        // The bass clef's origin is right of its ink, the treble clef's left:
        // the marks follow the origin (CNBClef.origin).
        { label: "bass clef", clef: "bass" },
        { label: "sharps, bass clef, magnify 5/2", traditional: true, clef: "bass", magnify: "5/2" },
        // A clef wider than the space before the marks: a mark table's
        // origin follows its gutter.
        { label: "mark table, a wide alto clef", clef: "alto", clefHeight: 30, stacking: "parity-stacks" },
      ]) {
        let config;
        if (gallery) {
          config = CNBConfigIO.loadFromText(fs.readFileSync(path.join(GALLERY_DIR, gallery), "utf8")).config;
        } else if (kite) {
          config = CNBConfigIO.loadFromText(fs.readFileSync(path.join(FIXTURES, "kite-4-369-config.json"), "utf8")).config;
          config.keys.enabled = true;
          config.keys.definitions = CNBConfig.clone([C_MAJOR, G, BF]);
          config.keys.keySignature.enabled = true;
          config.clef.enabled = false;                 // each case names its clef
          config.timeSignature = CNBConfig.createDefault().timeSignature;
        } else {
          config = keysigConfig([C_MAJOR, G, BF]);
        }
        const key = flat ? "B♭" : "G";
        if (traditional) Object.assign(config.keys.keySignature, CNBConfig.clone(TRADITIONAL));
        if (signs) config.keys.keySignature.signs = { heightSemis: signs };
        if (stacking) config.keys.keySignature.stacking = stacking;
        if (position) config.keys.keySignature.placement.position = position;
        if (magnify) config.engine.defaultMagnify = magnify;
        if (clef === true) {
          config.clef.enabled = true;
          config.clef.glyphs = { four: { displayName: "4", kind: "text", text: "4", textHeightSemis: 4, anchorSemi: 14 } };
          config.clef.active = "four";
        } else if (clef) {
          // A built-in clef (session 79): the marks follow its left edge,
          // 0.75 staff spaces after the staff's start.
          config.clef.enabled = true;
          config.clef.glyphs = { [clef]: CNBBuiltinClefs.definition(config, clef) };
          if (clefHeight) config.clef.glyphs[clef].semitoneHeight = clefHeight;
          config.clef.active = clef;
        }
        // G's marks (its tonic among them) twice as wide as the first card's C.
        if (wideG) {
          config.noteheadRules.push({ name: "wide G", priority: 9,
            match: { pitchClasses: [7], durations: "all", keys: "all" }, apply: { widthSemis: 6 } });
        }
        const space = config.staff.semitonesPerStaffSpace * PX_PER_SEMI;   // 64 px, Kite's 48
        const preview = withDomStub(container => {
          const root = CNBCollection.render(container, config, { keys: [key] });
          const pc = root.children[0].children.find(c => c.className === "preview-container");
          const cols = pc.children.find(c => c.className === "pc-columns").children;
          const widths = cols.map(c => parseFloat(c.style.width));
          const k = clef ? 1 : 0;                          // the keysig column
          const kStart = widths.slice(0, k).reduce((a, b) => a + b, 0);
          const sig = cols[k].children[1].children[0];
          // Every drawn symbol (in the order measure gives the marks, each
          // mark's base then its added symbols, session 55), each its own box
          // about its origin: a stack may go left, or hold narrower marks, and
          // a tail reaches out to one side.
          const heads = sig.children.filter(c => String(c.getAttribute("transform") || "").startsWith("translate"));
          const symbols = CNBKeySignature.measure(config, PX_PER_SEMI, key).layouts.flat();
          eq(heads.length, symbols.length, `${label}: one drawing per symbol`);
          let left = Infinity;
          let right = -Infinity;
          heads.forEach((h, i) => {
            const sym = symbols[i];
            if (sym.kind === "sign") {
              // A sign's box, from its origin, at its scale (session 52).
              const r = CNBScheme.parseRatio(config.engine.defaultMagnify);
              const box = CNBAccidentalGlyphs.glyph(sym.sign, r.num / (r.den ?? 1)).x;
              const origin = kStart + parseFloat(/translate\(([-\d.eE+]+) /.exec(h.getAttribute("transform"))[1]);
              left = Math.min(left, origin + box[0] * space * sym.scale);
              right = Math.max(right, origin + box[1] * space * sym.scale);
              return;
            }
            const box = CNBNotehead.box(config.shapes[sym.shape]).x;
            const x = kStart + parseTranslate(h.getAttribute("transform")).x;
            left = Math.min(left, x + box[0] * sym.scaleX);
            right = Math.max(right, x + box[1] * sym.scaleX);
          });
          // The ink, as drawn: the ledgers reach past the marks. Since engine
          // 1.4.1 the scale stack's heads take the notation's ledgers too, so
          // its ink is measured the same way (session 50).
          for (const set of sig.children.filter(c => c.getAttribute("class") === "cnb-ledger-set")) {
            for (const r of set.children) {
              left = Math.min(left, kStart + Number(r.getAttribute("x")));
              right = Math.max(right, kStart + Number(r.getAttribute("x")) + Number(r.getAttribute("width")));
            }
          }
          return {
            before: left / space,                          // from the staff's start, a clef or not
            after: (kStart + widths[k] + widths[k + 1] / 2 - right) / space,
            inkRight: right - kStart,                      // from the signature's column
          };
        });
        const got = await measureSpacing(engine, CNBLilypond.generate(config), `\\key ${flat ? "bes" : "g"} \\major c'4 d'4`);
        if (got.error || !got.keySignature || !got.firstNote) { failures.push(`${label}: ${got.error || "nothing engraved"}`); continue; }
        const before = got.keySignature.left - got.staffStart;
        const after = (got.firstNote.left + got.firstNote.right) / 2 - got.keySignature.right;
        if (Math.abs(before - preview.before) > 5e-3) failures.push(`${label}: before the marks, engraved ${before}, preview ${preview.before}`);
        if (Math.abs(after - preview.after) > 5e-3) failures.push(`${label}: marks to the first notehead, engraved ${after}, preview ${preview.after}`);

        // The app's fluid canvas stretches the cards: its key-signature track,
        // as CSS resolves it at rows from the minimum to columns 3000 px wide
        // (past where the cards stop growing), keeps the first notehead as far
        // after the marks as the engraving.
        const template = withDomStub(container => {
          const row = CNBCollection.render(container, config, { fluid: true, keys: [key] }).children[0];
          const system = row.children.find(c => c.className === "preview-container");
          return system.children.find(c => c.className === "pc-columns").style.gridTemplateColumns;
        });
        const tracks = /^(?:(\S+)px )?max\(0px, min\(calc\((\S+)px - (\S+) \* 100%\), (\S+)px\)\) repeat\(13, minmax\((\S+)px, (\S+)px\)\)$/.exec(template);
        if (!tracks) { failures.push(`${label}: fluid track template ${template}`); continue; }
        const [fixed, P, Q, hi, colMin, maxCol] = [Number(tracks[1] || 0), ...tracks.slice(2).map(Number)];
        const marks = preview.inkRight;
        for (const W of [fixed + hi + 13 * colMin, fixed + hi + 13 * colMin + 500, 13 * 800, 13 * 3000]) {
          const K = Math.max(0, Math.min(P - Q * W, hi));
          const t = Math.min(maxCol, Math.max(colMin, (W - fixed - K) / 13));
          const fluidAfter = (K + t / 2 - marks) / space;
          if (Math.abs(after - fluidAfter) > 5e-3) failures.push(`${label}, fluid row ${W} px: marks to the first notehead, engraved ${after}, preview ${fluidAfter}`);
        }
      }
      if (failures.length > 0) throw new Error(failures.join("\n    "));
    }},

  { name: "collection: enabled key signature with a selected key prepends a keysig-col", fn: () => {
      withDomStub(container => {
        const config = keysigConfig();
        const root = CNBCollection.render(container, config, { keys: ["C"] });
        const previewContainer = root.children[0].children.find(c => c.className === "preview-container");
        const columns = previewContainer.children.find(c => c.className === "pc-columns");
        eq(columns.children.length, 14, "keysig column + 13 cards");
        const col = columns.children[0];
        eq(col.className, "keysig-col", "keysig column first");
        approx(parseFloat(col.style.width), GUTTER_W, "gutter width");
        const slice = col.children[1];
        eq(slice.getAttribute("class"), "keysig-slice", "keysig SVG between the spacers");
        eq(slice.children[0].getAttribute("class"), "cnb-key-signature", "signature rendered into the slice");
        const bg = previewContainer.children.find(c => c.getAttribute("class") === "staff-lines-bg");
        const cardsWidth = columns.children.slice(1)
          .reduce((sum, c) => sum + parseFloat(c.style.width), 0);
        approx(parseFloat(bg.getAttribute("width")), parseFloat(col.style.width) + cardsWidth,
               "staff background spans the gutter");
      });
    }},

  { name: "collection: no key selected → no keysig column even when enabled (key = example data, D5)", fn: () => {
      withDomStub(container => {
        const root = CNBCollection.render(container, keysigConfig());
        const columns = root.children[0].children
          .find(c => c.className === "preview-container").children
          .find(c => c.className === "pc-columns");
        eq(columns.children.length, 13, "no gutter without a selected key");
      });
    }},

  { name: "collection: clef and key signature compose left to right (clef-col, keysig-col, cards)", fn: () => {
      withDomStub(container => {
        const config = keysigConfig();
        config.clef = {
          ...config.clef,
          enabled: true,
          active: "test-clef",
          glyphs: { "test-clef": {
            displayName: "Test Clef", kind: "glyph",
            svgPath: "M 0 0 L 100 0 L 100 300 L 0 300 Z",
            naturalHeight: 300, naturalWidth: 100, semitoneHeight: 6,
            viewBoxMinX: 0, viewBoxMinY: 0, lilypondPath: null, anchorSemi: 20,
          } },
        };
        const root = CNBCollection.render(container, config, { keys: ["C"] });
        const columns = root.children[0].children
          .find(c => c.className === "preview-container").children
          .find(c => c.className === "pc-columns");
        eq(columns.children.length, 15, "clef + keysig + 13 cards");
        eq(columns.children[0].className, "clef-col", "clef first (binding rule 3)");
        eq(columns.children[1].className, "keysig-col", "key signature second");
        eq(columns.children[2].className, "pc-col", "cards follow");
      });
    }},

  // ── Pitch axis (set 014 s2, design §2.3) ──────────────────────────────────

  { name: "measure (axis): resolved xOffsetStaffSpaces widens the content; linear measure unchanged", fn: () => {
      const config = axisKeysigConfig();
      const pxPerSemi = config.display.pxPerSemi;
      const m = CNBKeySignature.measure(config, pxPerSemi, "C");
      const off = 0.85 * 2 * pxPerSemi;  // E, A, B carry the 0.85 rule
      deepEq(m.offsets, m.semis.map(s => [4, 9, 11].includes(s % 12) ? off : 0), "per-mark offsets");
      eq(m.extraLeftPx, 0, "no leftward offsets");
      approx(m.contentWidth, 2 * m.markWidth + off, "content widened by the largest offset");

      const linear = CNBConfig.clone(config);
      linear.pitchAxis.enabled = false;
      const lm = CNBKeySignature.measure(linear, pxPerSemi, "C");
      assert(!("offsets" in lm), "no offsets on a linear config");
      approx(lm.contentWidth, 2 * lm.markWidth, "linear content width");
    }},

  { name: "render (axis): offset marks shift right; separator extent is a length, not an axis span", fn: () => {
      const config = axisKeysigConfig();
      const grid = CNBGrid.create(config, CNBCollection.gridRange([0, 12]));
      const m = CNBKeySignature.measure(config, grid.pxPerSemi, "C");
      const space = grid.pxPerSemi * config.pitchAxis.axisUnitsPerStaffSpace;
      // The engine's 0.75 staff spaces before the ink, which here starts at
      // the first stack's ledger (session 50, engine 1.4.1).
      const paddingH = 0.75 * space + m.markWidth / 6 + 0.1 * space;
      const leftX = paddingH + m.markWidth / 2;
      withSvgStub(svg => {
        const g = CNBKeySignature.render(svg, grid, config, "C");
        const sep = g.children[0];
        eq(sep.getAttribute("class"), "cnb-key-signature-separator", "separator first");
        const midY = grid.semiToY(7);
        approx(Number(sep.getAttribute("y1")), midY - 12 * grid.pxPerSemi, "separator top = midY − 12 semitone lengths");
        approx(Number(sep.getAttribute("y2")), midY + 12 * grid.pxPerSemi, "separator bottom");
        const heads = g.children.filter(c => c.tag === "g" && c.getAttribute("class") !== "cnb-ledger-set");
        eq(heads.length, m.semis.length, "one notehead per mark");
        m.semis.forEach((semi, i) => {
          const { x, y } = parseTranslate(heads[i].getAttribute("transform"));
          approx(x, leftX + (i % 2) * m.markWidth + m.offsets[i], `mark ${semi} x`);
          approx(y, grid.semiToY(semi), `mark ${semi} y`);
        });
      });
    }},

  // ── session 22: resolved notehead size ─────────────────────────────────────

  { name: "size: the widest resolved mark sets markWidth; marks draw at their resolved size", fn: () => {
      const config = keysigConfig();
      config.noteheadRules.push({
        name: "wide G", priority: 2, match: { pitchClasses: [7], durations: "all", keys: "all" },
        apply: { heightSemis: 2, widthSemis: 5 },
      });
      const m = CNBKeySignature.measure(config, PX_PER_SEMI, "C");
      approx(m.markWidth, 5 * PX_PER_SEMI, "markWidth = the sized G's width");
      approx(m.contentWidth, 2 * 5 * PX_PER_SEMI, "content width follows");
      const grid = CNBGrid.create(config, GRID_RANGE);
      const shape = config.shapes["crotchet-minim"];
      const sized = CNBNotehead.measure(shape, PX_PER_SEMI, { heightSemis: 2, widthSemis: 5 });
      const plainScale = CNBNotehead.measure(shape, PX_PER_SEMI).scaleFactor;
      withSvgStub(svg => {
        const g = CNBKeySignature.render(svg, grid, config, "C");
        const heads = g.children.filter(c => c.tag === "g" && c.getAttribute("class") !== "cnb-ledger-set");
        m.semis.forEach((semi, i) => {
          const t = heads[i].children[0].getAttribute("transform");
          eq(t, semi % 12 === 7 ? `scale(${sized.scaleX},${sized.scaleY})` : `scale(${plainScale})`, `mark ${semi} scale`);
        });
      });
    }},

  { name: "size: an unsized key signature measures as before", fn: () => {
      const m = CNBKeySignature.measure(keysigConfig(), PX_PER_SEMI, "C");
      approx(m.markWidth, MARK_W, "markWidth unchanged");
    }},

  // ── session 48: marks, the key-signature designer's scale notes ───────────

  { name: "marks: the default is today's scale stack — eight marks in two stacked sevenths, one gold stem over the middle ± 12, 0.4 staff spaces", fn: () => {
      const sig = CNBKeySignature.marks(keysigConfig(), C_KEY);
      deepEq(sig.marks.map(m => m.semi), [12, 14, 16, 17, 19, 21, 23, 24], "C major from the middle's C");
      deepEq(sig.marks.map(m => m.column), [0, 1, 0, 1, 0, 1, 0, 1], "1 3 5 7 left, 2 4 6 8 right");
      approx(sig.columns[1] - sig.columns[0], MARK_W / 64, "the stacks a mark's width apart, in staff spaces");
      eq(sig.bars.length, 1, "one stem");
      const [bar] = sig.bars;
      deepEq([bar.top, bar.bottom, bar.column, bar.middle, bar.color], [24, 0, 0, true, "#ffd42a"], "the stem");
      approx(bar.x, MARK_W / 64, "between the stacks");
      approx(bar.thickness, 0.4, "160% of a semitone at 4 semitones per staff space");
      assert(!("overlaps" in sig), "overlaps are the touch check's (session 56)");
      deepEq(CNBKeySignature.signatureSemis(keysigConfig(), "C"), [12, 14, 16, 17, 19, 21, 23, 24], "signatureSemis");
      eq(CNBKeySignature.marks(keysigConfig([], { placement: { rule: "spiral" } }), C_KEY), null, "an unknown placement rule");
    }},

  { name: "marks: the four stacking rules, for an even tonic (C major, A minor's parity) and an odd one (D♭ major)", fn: () => {
      const cols = (stacking, key) => CNBKeySignature.marks(keysigConfig([], { stacking }), key).marks.map(m => m.column);
      // C major: C D E F G A B C′, semitone parity e e e o o o o e.
      deepEq(cols("degrees", C_KEY), [0, 1, 0, 1, 0, 1, 0, 1], "C: stacked sevenths");
      deepEq(cols("parity", C_KEY), [1, 1, 1, 0, 0, 0, 0, 1], "C: odd semitones left, even right");
      deepEq(cols("parity-stacks", C_KEY), [0, 0, 0, 1, 1, 1, 1, 2], "C: C D E | F G A B | C′");
      deepEq(cols("parity-zigzag", C_KEY), [0, 0, 0, 1, 1, 1, 1, 0], "C: the zigzag, odd-left mirrored");
      deepEq(cols("parity-stacks", A_MINOR_KEY), [0, 0, 1, 1, 1, 2, 2, 2], "A minor: A B | C D E | F G A′");
      // D♭ major: D♭ E♭ F G♭ A♭ B♭ C D♭′, parity o o o e e e e o.
      deepEq(cols("degrees", DB_KEY), [0, 1, 0, 1, 0, 1, 0, 1], "D♭: stacked sevenths");
      deepEq(cols("parity", DB_KEY), [0, 0, 0, 1, 1, 1, 1, 0], "D♭: odd left");
      deepEq(cols("parity-stacks", DB_KEY), [0, 0, 0, 1, 1, 1, 1, 2], "D♭: new stacks");
      deepEq(cols("parity-zigzag", DB_KEY), [0, 0, 0, 1, 1, 1, 1, 0], "D♭: the zigzag is odd-left itself");
    }},

  { name: "marks: the upper tonic off, and the tonic and the half steps alone, keep each note's stack", fn: () => {
      const sig = (ks, key = C_KEY) => CNBKeySignature.marks(keysigConfig([], ks), key).marks;
      const noUpper = sig({ upperTonic: false, stacking: "parity-stacks" });
      deepEq(noUpper.map(m => m.semi), [12, 14, 16, 17, 19, 21, 23], "seven notes");
      deepEq(noUpper.map(m => m.column), [0, 0, 0, 1, 1, 1, 1], "Clairnote's 3–4");
      deepEq(sig({ upperTonic: false, stacking: "parity-stacks" }, A_MINOR_KEY).map(m => m.column),
        [0, 0, 1, 1, 1, 2, 2], "A minor: Clairnote's 2–3–2");
      const halves = sig({ notes: "tonic-and-half-steps" });
      deepEq(halves.map(m => m.semi), [12, 16, 17, 23, 24], "C, E and F, B and C′");
      deepEq(halves.map(m => m.column), [0, 0, 1, 0, 1], "their stacked-seventh stacks");
      deepEq(sig({ notes: "tonic-and-half-steps" }, A_MINOR_KEY).map(m => m.semi), [9, 11, 12, 16, 17],
        "A minor: A, B and C, E and F (G to A′ is a whole step)");
      deepEq(sig({ notes: "tonic-and-half-steps", upperTonic: false }).map(m => m.semi), [12, 16, 17, 23],
        "without the upper tonic");
    }},

  { name: "marks: each mark's look — the notehead's own, then all marks, then flats or sharps by the key's spelling, then every second stack", fn: () => {
      const config = keysigConfig([], {
        looks: { all: { heightSemis: 1, widthSemis: 1 }, flat: { color: "#0000ff" }, sharp: { color: "#ff0000", hollow: true } },
        alternate: { color: "#00ff00" },
      });
      config.noteheadRules.push({ name: "D is grey", priority: 5,
        match: { pitchClasses: [2], durations: "all", keys: "all" }, apply: { color: "#888888" } });
      const looks = key => CNBKeySignature.marks(config, key).marks.map(({ mark }) =>
        `${mark.color}${mark.hollow ? " hollow" : ""}`);
      // B♭ major: B♭ C D E♭ F G A B♭′; odd-numbered notes are the second stack.
      // The default rules hollow the black-key pitch classes (B♭, E♭), which
      // no look changes.
      deepEq(looks(BB_KEY), ["#0000ff hollow", "#00ff00", "#888888", "#00ff00 hollow", "#000000", "#00ff00", "#000000", "#00ff00 hollow"],
        "flats blue, every second stack green over them; D grey from its rule");
      const mark = CNBKeySignature.marks(config, BB_KEY).marks[0].mark;
      deepEq([mark.heightSemis, mark.widthSemis, mark.shape], [1, 1, "crotchet-minim"], "all marks' size, the notehead's shape");
      // The default rule hollows the black-key pitch classes; the sharps' look keeps it, and adds red.
      deepEq(looks(D_KEY).filter((_, i) => i % 2 === 0), ["#888888", "#ff0000 hollow", "#000000", "#ff0000 hollow"],
        "D major's first stack: D grey, F♯ and C♯ red and hollow");
    }},

  { name: "marks: the spelling tells F♯ major from G♭ major — the definition's, the name's, else the default", fn: () => {
      const config = keysigConfig([], { looks: { all: {}, flat: { color: "#0000ff" }, sharp: { color: "#ff0000" } } });
      const colors = key => CNBKeySignature.marks(config, key).marks.map(m => m.mark.color);
      const pcs = [6, 8, 10, 11, 1, 3, 5];
      deepEq(colors({ name: "F♯ major", pitchClasses: pcs, tonicPc: 6 }),
        ["#ff0000", "#ff0000", "#ff0000", "#000000", "#ff0000", "#ff0000", "#ff0000", "#ff0000"], "F♯ G♯ A♯ B C♯ D♯ E♯ F♯′");
      deepEq(colors({ name: "G♭ major", pitchClasses: pcs, tonicPc: 6 }),
        ["#0000ff", "#0000ff", "#0000ff", "#0000ff", "#0000ff", "#0000ff", "#000000", "#0000ff"], "G♭ A♭ B♭ C♭ D♭ E♭ F G♭′");
      deepEq(colors({ name: "Picked", pitchClasses: pcs, tonicPc: 6, spelling: "G♭" }),
        colors({ name: "G♭ major", pitchClasses: pcs, tonicPc: 6 }), "the definition's spelling (the picker's)");
      deepEq(colors({ name: "Mystery", pitchClasses: pcs, tonicPc: 6 }),
        colors({ name: "F♯ major", pitchClasses: pcs, tonicPc: 6 }), "no spelling: the default, a tie to the sharp");
      deepEq(colors({ name: "Pentatonic", pitchClasses: [0, 2, 4, 7, 9], tonicPc: 0 }), Array(6).fill("#000000"),
        "a key no name spells: every note natural");
    }},

  // ─── Accidentals (session 51, design §5) ──────────────────────────────────

  { name: "marks: accidentals — the sharps in the order F C G D A E B, the flats B E A D G C F, each its own column; nothing for C major", fn: () => {
      const acc = key => CNBKeySignature.marks(keysigConfig([], TRADITIONAL), key);
      const signs = key => acc(key).marks.map(m => [m.mark.sign, CNBMusic.pitchClass(m.semi), m.column]);
      deepEq(signs(C_KEY), [], "C major: no signs");
      deepEq(acc(C_KEY).columns, [], "…and no columns");
      deepEq(signs(D_KEY), [["sharp", 6, 0], ["sharp", 1, 1]], "D major: F♯ C♯");
      const EB_KEY = { name: "E♭ major", pitchClasses: [3, 5, 7, 8, 10, 0, 2], tonicPc: 3 };
      deepEq(signs(EB_KEY), [["flat", 10, 0], ["flat", 3, 1], ["flat", 8, 2]], "E♭ major: B♭ E♭ A♭");
      deepEq(signs(FS_KEY).map(s => s[1]), [6, 1, 8, 3, 10, 5], "F♯ major: F♯ C♯ G♯ D♯ A♯ E♯");
      deepEq(signs(FS_KEY).map(s => s[2]), [0, 1, 2, 3, 4, 5], "…one column each");
      const CB_KEY = { name: "C♭ major", pitchClasses: [11, 1, 3, 4, 6, 8, 10], tonicPc: 11 };
      deepEq(signs(CB_KEY).map(s => s[1]), [10, 3, 8, 1, 6, 11, 4], "C♭ major: B♭ E♭ A♭ D♭ G♭ C♭ F♭");
      deepEq(signs({ name: "E minor", pitchClasses: [4, 6, 7, 9, 11, 0, 2], tonicPc: 4 }), [["sharp", 6, 0]], "E minor: F♯");
      deepEq(signs({ name: "D minor", pitchClasses: [2, 4, 5, 7, 9, 10, 0], tonicPc: 2 }), [["flat", 10, 0]], "D minor: B♭");
      deepEq(signs({ name: "Pentatonic", pitchClasses: [0, 2, 4, 7, 9], tonicPc: 0 }), [], "a key no letters spell: none");
      // Each sign at its scale (session 52): 2.724 semitones between a
      // sharp's bars, emmentaler-26's 1.052 staff spaces at 4 semitones each.
      const s = 2.724 / 1.052 / 4;
      acc(D_KEY).marks.forEach(m => approx(m.mark.scale, s, "each sign carries its scale"));
      acc(D_KEY).columns.forEach((x, c) => approx(x, (c + 0.5) * 1.1 * s, "columns a scaled sharp's 1.1 staff spaces apart"));
      // At the default magnification, 7/4, LilyPond draws emmentaler-26's flat, 0.9037 wide.
      acc(EB_KEY).columns.forEach((x, c) => approx(x, (c + 0.5) * 0.9037 * s, "columns a scaled flat's 0.9037 staff spaces apart"));
      const one = keysigConfig([], TRADITIONAL);
      one.engine.defaultMagnify = "1";
      CNBKeySignature.marks(one, EB_KEY).columns.forEach((x, c) =>
        approx(x, (c + 0.5) * 0.92 * (2.724 / 1.052 / 4), "at magnify 1, emmentaler-20's 0.92 and bars 1.052"));
      deepEq(acc(D_KEY).bars, [], "no gold stems");
    }},

  { name: "marks: accidentals — each sign at the note it makes, in the octave of the scale from the place's tonic; every line set restarts the columns", fn: () => {
      const at = (position, key, staff) => {
        const config = keysigConfig([], { ...TRADITIONAL,
          placement: { rule: "scale-from-tonic", tonicOctave: null, position } });
        if (staff) config.staff = staff;
        return CNBKeySignature.marks(config, key).marks.map(m => [m.semi, m.column]);
      };
      const EB_KEY = { name: "E♭ major", pitchClasses: [3, 5, 7, 8, 10, 0, 2], tonicPc: 3 };
      deepEq(at("middle", D_KEY), [[6, 0], [13, 1]], "D major in the middle: D at 2, F♯ 6, C♯ 13");
      deepEq(at("middle", EB_KEY), [[10, 0], [3, 1], [8, 2]], "E♭ major: E♭ at 3, B♭ 10, A♭ 8");
      deepEq(at("bottom-set", D_KEY), [[6, 0], [13, 1]], "the bottom set 4–8: D at 2");
      deepEq(at("top-set", D_KEY), [[18, 0], [25, 1]], "the top set 16–20: D at 14");
      deepEq(at("every-set", D_KEY), [[6, 0], [13, 1], [18, 0], [25, 1]], "every set: two copies, each from column 0");
      const kite = { semitonePattern: [3, 6, 9], midpoint: 12, semitonesPerStaffSpace: 3 };
      deepEq(at("middle", D_KEY, kite), [[6, 0], [13, 1]], "Kite's staff, the middle: the same notes");
      deepEq(at("top-set", D_KEY, kite), [[18, 0], [25, 1]], "Kite's top set 15–21: D at 14");
      deepEq(at("bottom-set", EB_KEY, kite), [[10, 0], [3, 1], [8, 2]], "Kite's bottom set 3–9: E♭ at 3");
    }},

  // ─── One model for every signature (session 54, design §13) ──────────────

  { name: "model: both of today's styles, converted on load, draw and export exactly as before (renders and exports hashed with session 53's code)", fn: () => {
      const load = f => CNBConfigIO.loadFromText(fs.readFileSync(f, "utf8")).config;
      const sources = {
        default: CNBConfig.createDefault(),
        kite: load(path.join(FIXTURES, "kite-4-369-config.json")),
        twinline: load(path.join(GALLERY_DIR, "twinline-compact.json")),
        "clairnote-dn": load(path.join(GALLERY_DIR, "clairnote-dn.json")),
      };
      const KEYS = [
        { name: "C major", pitchClasses: [0, 2, 4, 5, 7, 9, 11], tonicPc: 0 },
        { name: "D major", pitchClasses: [2, 4, 6, 7, 9, 11, 1], tonicPc: 2 },
        { name: "B♭ major", pitchClasses: [10, 0, 2, 3, 5, 7, 9], tonicPc: 10 },
        { name: "C♯ major", pitchClasses: [1, 3, 5, 6, 8, 10, 0], tonicPc: 1 },
        { name: "E♭ minor", pitchClasses: [3, 5, 6, 8, 10, 11, 1], tonicPc: 3 },
      ];
      const VARIANTS = {
        "acc-middle": { style: "accidentals" },
        "acc-bottom": { style: "accidentals", placement: { position: "bottom-set" } },
        "acc-every": { style: "accidentals", placement: { position: "every-set" } },
        "acc-sized": { style: "accidentals", signs: { heightSemis: 4 }, looks: { all: { color: "#ff0000" } } },
        "acc-octave": { style: "accidentals", placement: { tonicOctave: 2 } },
        "chords-looks": { style: "notehead-chords", looks: { all: { heightSemis: 1.5 }, flat: { color: "#0000ff" }, sharp: { hollow: true } },
          alternate: { color: "#00ff00" }, notes: "tonic-and-half-steps", columns: "left-in-sharp-keys" },
      };
      // Saved with a style, as session 53 saved them, and loaded.
      const saved = (source, variant) => {
        const cfg = CNBConfig.clone(sources[source]);
        cfg.keys.enabled = true;
        cfg.keys.definitions = CNBConfig.clone(KEYS);
        const v = VARIANTS[variant];
        const ks = cfg.keys.keySignature;
        cfg.keys.keySignature = { ...ks, enabled: true, ...v, placement: { ...ks.placement, ...(v.placement || {}) } };
        return CNBConfigIO.loadFromText(JSON.stringify(cfg)).config;
      };
      const sha = text => createHash("sha256").update(text).digest("hex");
      // Every drawn hash re-captured in session 99, when the cards came to draw
      // each stem over its noteheads, after them, as the engine layers it, and in
      // session 105, when it went under them, clipped to the outside of their outlines.
      for (const [source, variant, key, hash] of [
        ["default", "acc-middle", "D major", "f4d8d56bcf45030439ed9fa910450de3c891ec1833030331fb81a329533f7a41"],
        ["default", "acc-every", "B♭ major", "04b9d0377d9eafe47fdbbdb83bea479ead9808dab99e4022d61585e7a51e0727"],
        ["default", "acc-octave", "C♯ major", "ed7979f605b289c8389caf5c863f69bff5b4dc09f76a257d276d99fb2e981da5"],
        // Kite's re-captured in session 89, when the fixture lost its ledger line, and in
        // session 94, when it took the staff extensions (ledgers.beyondStaff "octave-pattern"),
        // and with its export below in session 108, when it took its new heads and colours.
        ["kite", "acc-bottom", "C♯ major", "edaa52a97a47fa2e9a50d72de4617eb23e1994ec39a5bd1878a7204756dbc9bb"],
        ["kite", "acc-sized", "E♭ minor", "9769d80f306dee1fb3c2bf8ce98179307d23aac2a1a61f63920a4baf15d040bd"],
        ["twinline", "acc-middle", "D major", "2e2fa258b5c4b7ab395853eb1aed0a6dadc8dedc3d82f6a23062cd52714eab28"],
        ["clairnote-dn", "acc-every", "B♭ major", "257d34c44fc987a0198aa02439cccbe9d27c40035eea8bbd313f9d41f4e92171"],
        ["default", "chords-looks", "D major", "8fc1eb1c19f616faeff43f9b67d95bc9276128338a32951ee9abe223ee499504"],
      ]) {
        const config = saved(source, variant);
        assert(!("style" in config.keys.keySignature), `${source} ${variant}: no style after load`);
        const json = withDomStub(c => JSON.stringify(CNBCollection.render(c, config, { durations: ["crotchet"], keys: [key] })));
        eq(sha(json), hash, `${source} ${variant} in ${key}: drawn as before`);
      }
      for (const [source, variant, hash] of [
        ["default", "acc-every", "fd4035eb8254289fcfaedcfaee46058bba988308235793d8cf5019485cd02ee6"],
        // Re-captured in session 58: a repeat-mode export (Kite is one) writes cnb:multinote-overlap;
        // and in session 72, when it began writing cnb:multinote-stem-on-head and Kite's minim
        // attachments were centred; and in session 89, when the fixture lost its ledger line;
        // and in session 90, when it took the octave-groups ledgers beyond the staff; and in
        // session 94, when it took the staff extensions in their place; and in session 96,
        // when they split into the gap ledgers and engine 1.11.0's continued lines. All three
        // were re-captured in session 106, when the header began naming the engine it needs,
        // and in session 111, when it came to name engine 1.14.0 and Kite took
        // cnb:collision-semitones.
        ["kite", "acc-sized", "d111975be943e894bd5fdb413bb6a48207d1ec5d4c931911527011e5f3e6e64f"],
        ["twinline", "acc-middle", "9a75ad9824c94c303ebf217ba21146a00e60755d20e6cdf2fef2af7f548efebd"],
      ]) {
        const ly = CNBLilypond.generate(saved(source, variant)).replace(/^%% Date: .*$/m, "");
        eq(sha(ly), hash, `${source} ${variant}: exported as before`);
      }
    }},

  { name: "model: every fixture and gallery file, saved with each of session 53's styles, loads, draws and exports exactly as before (key-signature-styles-baseline.json)", fn: () => {
      const baseline = JSON.parse(fs.readFileSync(STYLES_BASELINE, "utf8")).probes;
      const current = captureStylesBaseline();
      deepEq(current.map(p => p.id), baseline.map(p => p.id), "the probes");
      const changed = current.filter((p, i) => p.sha256 !== baseline[i].sha256 || p.length !== baseline[i].length);
      assert(changed.length === 0, `drawn or exported differently: ${changed.map(p => p.id).join(", ")}`);
    }},

  { name: "model: the cycle of fifths in a window zigzags, on the default and Kite staffs, in sharp and flat keys, the window raised", fn: () => {
      const CS_KEY = { name: "C♯ major", pitchClasses: [1, 3, 5, 6, 8, 10, 0], tonicPc: 1 };
      const CB_KEY = { name: "C♭ major", pitchClasses: [11, 1, 3, 4, 6, 8, 10], tonicPc: 11 };
      const at = (key, position, { window, staff } = {}) => {
        const config = keysigConfig([], { ...TRADITIONAL, heights: "window",
          placement: { rule: "scale-from-tonic", tonicOctave: null, position }, ...(window ? { window } : {}) });
        if (staff) config.staff = staff;
        const sig = CNBKeySignature.marks(config, key);
        deepEq(sig.marks.map(m => m.column), sig.marks.map((_, i) => i % 7), "one mark to a column, left to right");
        deepEq(sig.bars, [], "no gold stem");
        return sig.marks.map(m => m.semi);
      };
      // The default staff's bottom set, lines 4 and 8: its middle 6, the window 0–11 (design §13.5).
      deepEq(at(CS_KEY, "bottom-set"), [6, 1, 8, 3, 10, 5, 0], "sharps F♯ C♯ G♯ D♯ A♯ E♯ B♯");
      deepEq(at(CB_KEY, "bottom-set"), [10, 3, 8, 1, 6, 11, 4], "flats B♭ E♭ A♭ D♭ G♭ C♭ F♭");
      deepEq(at(CS_KEY, "middle"), [6, 13, 8, 15, 10, 17, 12], "the middle: the window around the midpoint, 6–17");
      deepEq(at(CS_KEY, "every-set"), [6, 1, 8, 3, 10, 5, 0, 18, 13, 20, 15, 22, 17, 12], "every set: each copy its own window");
      deepEq(at(CS_KEY, "bottom-set", { window: { sharp: 3, flat: 0 } }), [6, 13, 8, 3, 10, 5, 12], "sharps raised 3: the window 3–14");
      deepEq(at(CB_KEY, "bottom-set", { window: { sharp: 3, flat: 0 } }), [10, 3, 8, 1, 6, 11, 4], "…the flats keep theirs");
      deepEq(at(CB_KEY, "bottom-set", { window: { sharp: 0, flat: -2 } }), [-2, 3, 8, 1, 6, -1, 4], "flats lowered 2: the window −2–9");
      deepEq(at(C_KEY, "bottom-set", { window: { sharp: 5, flat: 5 } }), [], "a key with neither draws nothing");
      // Kite 4-369: line sets 3–9 and 15–21, middles 6 and 18, the staff's 12.
      const kite = { semitonePattern: [3, 6, 9], midpoint: 12, semitonesPerStaffSpace: 3 };
      deepEq(at(D_KEY, "middle", { staff: kite }), [6, 13], "Kite, D major in the middle: F♯ C♯ in 6–17");
      deepEq(at(D_KEY, "bottom-set", { staff: kite }), [6, 1], "Kite's bottom set: 0–11");
      deepEq(at(CB_KEY, "top-set", { staff: kite }), [22, 15, 20, 13, 18, 23, 16], "Kite's top set, flats: 12–23");
      deepEq(at(CS_KEY, "top-set", { staff: kite, window: { sharp: -4, flat: 0 } }), [18, 13, 8, 15, 10, 17, 12],
        "Kite's top set, sharps lowered 4: 8–19");
      // Climbing ("scale"): session 51's rule, each at its note in the scale from the tonic.
      const climbing = keysigConfig([], TRADITIONAL);
      deepEq(CNBKeySignature.marks(climbing, CS_KEY).marks.map(m => m.semi), [6, 1, 8, 3, 10, 5, 12], "climbing from C♯ at 1");
    }},

  { name: "model: under the cycle of fifths every note is ordered by letter, naturals included, without the upper tonic", fn: () => {
      const config = keysigConfig([], { stacking: "fifths", heights: "window", alternate: { color: "#00aa00" } });
      const sig = key => CNBKeySignature.marks(config, key);
      deepEq(sig(C_KEY).marks.map(m => [m.semi, m.column]), [[11, 0], [16, 1], [9, 2], [14, 3], [7, 4], [12, 5], [17, 6]],
        "C major, a key with neither: B E A D G C F, in the window 6–17");
      deepEq(sig(D_KEY).marks.map(m => m.semi), [6, 13, 7, 14, 9, 16, 11], "D major, a sharp key: F♯ C♯ G D A E B");
      deepEq(sig(D_KEY).marks.map(m => m.mark.color), ["#000000", "#00aa00", "#000000", "#00aa00", "#000000", "#00aa00", "#000000"],
        "every second column takes every second stack's look");
      eq(sig(D_KEY).columns.length, 7, "seven columns");
      deepEq(sig(D_KEY).bars, [], "no gold stem");
      assert(!CNBKeySignature.isScaleStack(config), "not the engine's scale stack");
    }},

  { name: "model: the looks for a line or ledger and a space, and for naturals, by the mark's pitch", fn: () => {
      const config = keysigConfig([], { looks: { ...CNBConfig.createDefault().keys.keySignature.looks,
        line: { color: "#111111" }, space: { color: "#222222" }, natural: { heightSemis: 1.5 } } });
      const sig = CNBKeySignature.marks(config, C_KEY);
      // C (12) and D (14) on their ledgers in the gap, E (16) on a line, C′ (24) on its ledger; F G A B in spaces.
      deepEq(sig.marks.map(m => [m.semi, m.mark.color]), [[12, "#111111"], [14, "#111111"], [16, "#111111"], [17, "#222222"],
        [19, "#222222"], [21, "#222222"], [23, "#222222"], [24, "#111111"]], "line, ledger or space");
      assert(sig.marks.every(m => m.mark.heightSemis === 1.5), "C major's notes are all naturals");
      const d = CNBKeySignature.marks(config, D_KEY).marks;
      deepEq(d.filter(m => m.mark.heightSemis !== 1.5).map(m => CNBMusic.pitchClass(m.semi)), [6, 1], "D major: F♯ and C♯ are not naturals");
      assert(!CNBKeySignature.isScaleStack(config), "a line or space look is not the engine's scale stack");
    }},

  { name: "model: a sign is a look, black unless a look colours it, never the notehead's colour", fn: () => {
      const red = keysigConfig([D_KEY], TRADITIONAL);
      red.noteheadRules.push({ name: "red", priority: 9, match: { pitchClasses: "all", durations: "all", keys: "all" }, apply: { color: "#ff0000" } });
      const fills = config => withSvgStub(svg => {
        const g = CNBKeySignature.render(svg, CNBGrid.create(config, GRID_RANGE), config, D_KEY.name);
        return g.children.filter(c => c.getAttribute("class") === "cnb-key-signature-sign").map(c => c.getAttribute("fill"));
      });
      deepEq(fills(red), ["#000000", "#000000"], "a red notehead: its sign black");
      const green = CNBConfig.clone(red);
      green.keys.keySignature.looks.all = { color: "#00aa00" };
      deepEq(fills(green), ["#000000", "#000000"], "the traditional sharps' look sets no colour, black");
      green.keys.keySignature.looks.sharp = { sign: "sharp" };
      deepEq(fills(green), ["#00aa00", "#00aa00"], "a sharps' look with no colour: all marks' green");
      const own = CNBConfig.clone(green);
      own.keys.keySignature.looks.sharp = { sign: "sharp", color: "#cc0000" };
      deepEq(fills(own), ["#cc0000", "#cc0000"], "the sharps' look colours them");
      const m = CNBKeySignature.marks(own, D_KEY).marks[0];
      eq(m.mark.shape, undefined, "a sign and a shape are one slot");
      deepEq(m.symbols.map(s => [s.kind, s.sign, s.color]), [["sign", "sharp", "#cc0000"]], "its symbol");
      // A shape set above a sign replaces it.
      const head = CNBConfig.clone(own);
      head.keys.keySignature.looks.line = { shape: "crotchet-minim" };
      head.keys.keySignature.looks.space = { shape: "crotchet-minim" };
      assert(CNBKeySignature.marks(head, D_KEY).marks.every(x => !x.mark.sign && x.symbols[0].kind === "head"), "a head again");
    }},

  { name: "model: a one-sided symbol is placed by its reference point, its ledgers move with it, and the step is the farthest reach", fn: () => {
      const config = keysigConfig();
      // A tail-like shape: the default notehead with its reference 100 units left of its centre.
      const tail = { ...CNBConfig.clone(config.shapes["crotchet-minim"]), reference: { x: -100, y: 0 } };
      config.shapes.tail = tail;
      config.keys.keySignature.looks.all = { shape: "tail" };
      const k = 2.724 * PX_PER_SEMI / 272.4;               // px per native unit
      const sig = CNBKeySignature.marks(config, C_KEY);
      approx(sig.marks[0].symbols[0].x, 100 * k / 64, "its origin 100 units right of its point, in staff spaces");
      eq(sig.marks[0].symbols[0].reference, true, "placed by its reference point");
      // Placed by its origin, a mark reaches as far as its path's box (session 55).
      const boxW = (b => (b[1] - b[0]) * k)(CNBNotehead.box(tail).x);
      const boxC = (b => (b[0] + b[1]) / 2 * k)(CNBNotehead.box(tail).x);
      approx(sig.columns[1] - sig.columns[0], boxW / 64, "every mark shifted alike: the step is a mark's width");
      approx(sig.columns[0], boxW / 64 / 2 - 100 * k / 64, "the first line its farthest reach left from the start");
      withSvgStub(svg => {
        const m = CNBKeySignature.measure(config, PX_PER_SEMI, "C");
        const g = CNBKeySignature.render(svg, CNBGrid.create(config, GRID_RANGE), config, "C");
        const { left } = CNBKeySignature.padding(config, PX_PER_SEMI, "C");
        const line = left + m.lead;
        const head = g.children.find(c => c.tag === "g" && c.getAttribute("class") !== "cnb-ledger-set");
        approx(parseTranslate(head.getAttribute("transform")).x, line + 100 * k, "the head's origin right of the stack's line");
        const ledger = g.children.find(c => c.getAttribute("class") === "cnb-ledger-set").children[0];
        approx(Number(ledger.getAttribute("x")) + Number(ledger.getAttribute("width")) / 2, line + 100 * k + boxC, "its ledger centred on its box");
        approx(Number(ledger.getAttribute("width")), boxW * 4 / 3 + 0.2 * 64, "as long as its base");
      });
      // A box off its origin, as a tail's is: the reach is the box's, all to the right.
      const bar = keysigConfig();
      bar.shapes.bar = { displayName: "Bar", svgPath: "M 0 -10 L 100 -10 L 100 10 L 0 10 Z", svgHollowPath: null,
        naturalHeight: 20, naturalWidth: 100, semitoneHeight: 0.2, anchors: null, reference: { x: 0, y: 0 } };
      bar.keys.keySignature.looks.all = { shape: "bar" };
      const one = CNBKeySignature.marks(bar, C_KEY);
      approx(one.columns[0], 0, "its line at the stacks' start: nothing reaches left");
      approx(one.columns[1] - one.columns[0], PX_PER_SEMI / 64, "the step its box's width, 1 semitone");
      // An added symbol reaching out to the right widens every column.
      const added = keysigConfig();
      added.keys.keySignature.looks.all = { added: [{ shape: "crotchet-minim", offset: { x: 2, y: 0 } }] };
      const wide = CNBKeySignature.marks(added, C_KEY);
      // The moved symbol reaches as far as its box; the base, centred, as far as its natural width.
      const reach = MARK_W / 2 + 2 * PX_PER_SEMI + boxC + boxW / 2;
      approx(wide.columns[1] - wide.columns[0], reach / 64, "the step: half a mark left, 2 semitones and half a mark right");
      approx(CNBKeySignature.measure(added, PX_PER_SEMI, "C").markWidth, reach, "measure's step in px");
    }},

  { name: "model: added symbols are drawn over the base, solid, in the mark's colour, with no ledgers; a shape with ledgers false takes none", fn: () => {
      const count = config => withSvgStub(svg => {
        const g = CNBKeySignature.render(svg, CNBGrid.create(config, GRID_RANGE), config, "C");
        const sets = g.children.filter(c => c.getAttribute("class") === "cnb-ledger-set");
        return { ledgers: sets.reduce((n, s) => n + s.children.length, 0),
          heads: g.children.filter(c => c.tag === "g" && c.getAttribute("class") !== "cnb-ledger-set") };
      });
      const plain = count(keysigConfig());
      const config = keysigConfig();
      config.keys.keySignature.looks.all = { color: "#3366cc", hollow: true,
        added: [{ shape: "crotchet-minim", heightSemis: 1, widthSemis: 1, offset: { x: 1, y: 0.5 } }] };
      const sig = CNBKeySignature.marks(config, C_KEY);
      deepEq(sig.marks[0].symbols.map(s => [s.kind, s.hollow, s.color]), [["head", true, "#3366cc"], ["symbol", false, "#3366cc"]],
        "the base, then the added symbol, solid");
      approx(sig.marks[0].symbols[1].x, 1 / 4, "1 semitone right of the base's point, in staff spaces");
      approx(sig.marks[0].symbols[1].y, 0.5 / 4, "and half a semitone up");
      const drawn = count(config);
      eq(drawn.ledgers, plain.ledgers, "no ledgers of its own");
      eq(drawn.heads.length, 2 * plain.heads.length, "each mark draws two symbols");
      eq(drawn.heads[1].children.length, 1, "the added symbol solid: no cut-out");
      eq(drawn.heads[1].children[0].getAttribute("fill"), "#3366cc", "in the mark's colour");
      // A symbol whose shape takes no ledgers.
      const bare = keysigConfig();
      bare.shapes.dot = { ...CNBConfig.clone(bare.shapes["crotchet-minim"]), ledgers: false };
      bare.keys.keySignature.looks.all = { shape: "dot" };
      eq(CNBKeySignature.marks(bare, C_KEY).marks[0].symbols[0].kind, "symbol", "a symbol, not a head");
      eq(count(bare).ledgers, 0, "no ledgers drawn");
    }},

  { name: "model: offset and added are each replaced whole by a higher layer", fn: () => {
      const config = keysigConfig([], { looks: { ...CNBConfig.createDefault().keys.keySignature.looks,
        all: { offset: { x: 1, y: 1 }, added: [{ shape: "crotchet-minim" }] },
        sharp: { offset: { x: 0, y: 0 }, added: [] } } });
      const marks = CNBKeySignature.marks(config, D_KEY).marks;
      const fs6 = marks.find(m => CNBMusic.pitchClass(m.semi) === 6);
      const d = marks.find(m => CNBMusic.pitchClass(m.semi) === 2);
      deepEq([fs6.mark.offset, fs6.symbols.length], [{ x: 0, y: 0 }, 1], "F♯: the sharps' offset and no added symbol");
      deepEq([d.mark.offset, d.symbols.length], [{ x: 1, y: 1 }, 2], "D: all marks' offset and its added symbol");
      approx(d.symbols[0].x, 1 / 4, "D's base moved 1 semitone right");
      approx(d.symbols[1].x, 1 / 4, "its added symbol with it");
    }},

  // ─── The signs' size (session 52) ─────────────────────────────────────────

  { name: "signHeight: automatic, the least of the noteheads' mean height, one staff space and 3 semitones; a size set by hand kept", fn: () => {
      const gallery = f => CNBConfigIO.loadFromText(fs.readFileSync(path.join(GALLERY_DIR, f), "utf8")).config;
      const kite = CNBConfigIO.loadFromText(fs.readFileSync(path.join(__dirname, "..", "fixtures", "kite-4-369-config.json"), "utf8")).config;
      for (const [label, config, semis] of [
        ["the default: its noteheads, 2.724", keysigConfig(), 2.724],
        ["Kite 4-369: its 4-semitone noteheads held to 3", kite, 3],
        ["0-5-7: a line every semitone, one staff space", gallery("0-5-7-notation.json"), 1],
        ["Avique: one staff space", gallery("avique-notation.json"), 1],
        ["Clairnote DN: its noteheads, 2", gallery("clairnote-dn.json"), 2],
        ["Twinline, a pitch axis: its noteheads, 2", gallery("twinline-compact.json"), 2],
      ]) {
        const h = CNBKeySignature.signHeight(config);
        assert(h.automatic, `${label}: automatic`);
        approx(h.semis, semis, label);
        // The rule is CNBStaff.symbolSpace, which the clefs share (session 59).
        eq(h.semis, CNBStaff.symbolSpace(config), `${label}: CNBStaff.symbolSpace`);
      }
      // The mean of the twelve crotchet noteheads, as they resolve with no key.
      const mixed = keysigConfig();
      mixed.noteheadRules.push({ name: "small sharps", priority: 9,
        match: { pitchClasses: [1, 3, 6, 8, 10], durations: "all", keys: "all" }, apply: { heightSemis: 1.5 } });
      approx(CNBKeySignature.signHeight(mixed).semis, (7 * 2.724 + 5 * 1.5) / 12, "seven at 2.724, five at 1.5");
      const minims = keysigConfig();
      minims.noteheadRules.push({ name: "small minims", priority: 9,
        match: { pitchClasses: "all", durations: ["minim"], keys: "all" }, apply: { heightSemis: 1 } });
      approx(CNBKeySignature.signHeight(minims).semis, 2.724, "the crotchets' alone");
      // A number set by hand stays when the noteheads or the staff change.
      const set = keysigConfig([], { signs: { heightSemis: 5 } });
      deepEq(CNBKeySignature.signHeight(set), { semis: 5, automatic: false }, "set by hand");
      set.noteheadRules[0].apply.heightSemis = 1;
      set.staff = { semitonePattern: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], midpoint: 12, semitonesPerStaffSpace: 1 };
      deepEq(CNBKeySignature.signHeight(set), { semis: 5, automatic: false }, "…kept on other noteheads and staff");
      deepEq(CNBKeySignature.signHeight(keysigConfig([], { signs: { heightSemis: null } })), { semis: 2.724, automatic: true }, "null: automatic");
    }},

  { name: "signScale: the size ÷ the sharp's bars in the optical size drawn ÷ the semitones per staff space", fn: () => {
      approx(CNBKeySignature.signScale(keysigConfig()), 2.724 / 1.052 / 4, "the default: 0.6473");
      const kite = CNBConfigIO.loadFromText(fs.readFileSync(path.join(__dirname, "..", "fixtures", "kite-4-369-config.json"), "utf8")).config;
      approx(CNBKeySignature.signScale(kite), 3 / 1.052 / 3, "Kite 4-369: 3 semitones at 3 a staff space");
      const small = keysigConfig();
      small.engine.defaultMagnify = "1/2";                 // emmentaler-11, bars 1.048
      approx(CNBKeySignature.signScale(small), 2.724 / 1.048 / 4, "emmentaler-11's bars");
      approx(CNBKeySignature.signScale(keysigConfig([], { signs: { heightSemis: 1.052 * 4 } })), 1, "LilyPond's own size: 1");
      const twinline = CNBConfigIO.loadFromText(fs.readFileSync(path.join(GALLERY_DIR, "twinline-compact.json"), "utf8")).config;
      approx(CNBKeySignature.signScale(twinline), 2 / 1.052 / 2, "a pitch axis: axis units per staff space");
    }},

  { name: "accidentals: the traditional signature is not the scale stack, and validates", fn: () => {
      assert(CNBKeySignature.isScaleStack(keysigConfig()), "the default is the scale stack");
      assert(!CNBKeySignature.isScaleStack(keysigConfig([], TRADITIONAL)), "the traditional signature is not");
      assert(CNBConfig.validate(keysigConfig([D_KEY], TRADITIONAL)).valid, "valid");
    }},

  { name: "render: accidentals — black Emmentaler signs at their size, in LilyPond's optical size, centred on their columns, no ledgers or stems", fn: () => {
      const EB_KEY = { name: "E♭ major", pitchClasses: [3, 5, 7, 8, 10, 0, 2], tonicPc: 3 };
      const space = 4 * PX_PER_SEMI;                       // the default staff: 64 px a staff space
      for (const [key, sign, extent, width, magnify, height, heightSemis] of [
        [D_KEY, "sharp", [0, 1.1], 1.1, "1", 3], [EB_KEY, "flat", [-0.12, 0.8], 0.92, "1", 2.512],
        [EB_KEY, "flat", [-0.1037, 0.8], 0.9037, "7/4", 2.508],      // emmentaler-26
        [D_KEY, "sharp", [0, 1.1], 1.1, "7/4", 3, 5],                // a size set by hand
      ]) {
        withSvgStub(svg => {
          const config = keysigConfig([key], TRADITIONAL);
          config.engine.defaultMagnify = magnify;
          if (heightSemis) config.keys.keySignature.signs = { heightSemis };
          // Sized in semitones (session 52): bars 1.052 staff spaces apart
          // in emmentaler-20 and -26, at 4 semitones a staff space.
          const s = (heightSemis ?? 2.724) / 1.052 / 4;
          approx(CNBKeySignature.signScale(config), s, `${key.name} at ${magnify}: the scale`);
          const grid = CNBGrid.create(config, GRID_RANGE);
          const g = CNBKeySignature.render(svg, grid, config, key.name);
          const marks = CNBKeySignature.marks(config, key).marks;
          eq(g.children.length, marks.length, `${key.name}: the signs alone, no ledgers or stems`);
          const m = CNBKeySignature.measure(config, PX_PER_SEMI, key.name);
          approx(m.markWidth, width * s * space, `${key.name}: a column is a scaled ${sign}'s width`);
          const { left } = CNBKeySignature.padding(config, PX_PER_SEMI, key.name);
          approx(left, 0.75 * space, `${key.name}: its ink 0.75 staff spaces after the staff's start`);
          g.children.forEach((p, c) => {
            eq(p.tag, "path", "a path");
            eq(p.getAttribute("class"), "cnb-key-signature-sign", "its class");
            eq(p.getAttribute("fill"), "#000000", "black");
            const t = /translate\(([-\d.eE+]+) ([-\d.eE+]+)\) scale\(([-\d.eE+]+)\)/.exec(p.getAttribute("transform"));
            assert(t, "translate and scale");
            approx(parseFloat(t[3]), space * s / 250, "250 font units a staff space, at the scale");
            // The scaled glyph's extent centred on its column.
            const centre = left + (c + 0.5) * width * s * space;
            approx(parseFloat(t[1]) + (extent[0] + extent[1]) / 2 * s * space, centre, `${sign} ${c} centred`);
            approx(parseFloat(t[2]), semiToYExpected(marks[c].semi), `${sign} ${c}: its origin at its semitone`);
          });
          // The glyph's outline: a sharp 3 staff spaces tall at LilyPond's
          // size, drawn at the scale.
          const ys = g.children[0].getAttribute("d").match(/-?\d+(\.\d+)?/g).map(Number).filter((_, i) => i % 2 === 1);
          approx((Math.max(...ys) - Math.min(...ys)) / 250, height, `${sign} at magnify ${magnify}: its outline's height in staff spaces`, 1e-3);
          if (sign === "sharp" && !heightSemis && magnify === "1") {
            approx(height * s * 4, 7.768, "on the default staff a sharp is 7.77 semitones tall, not 12", 1e-3);
          }
        });
      }
      eq(CNBKeySignature.gutterWidth(keysigConfig([C_KEY], TRADITIONAL), PX_PER_SEMI, C_KEY.name), 0,
        "C major: nothing drawn, no gutter");
    }},

  { name: "marks: stacks go to the left in sharp keys — mirrored for D major, not for B♭ or C major, nor under odd-left-even-right", fn: () => {
      const cols = (key, stacking) => CNBKeySignature.marks(keysigConfig([], { stacking, columns: "left-in-sharp-keys" }), key)
        .marks.map(m => m.column);
      // D major: D E F♯ | G A B C♯ | D′ under new stacks at each parity change.
      deepEq(cols(D_KEY, "parity-stacks"), [2, 2, 2, 1, 1, 1, 1, 0], "D major, a sharp key: mirrored");
      deepEq(cols(BB_KEY, "parity-stacks"), [0, 0, 0, 1, 1, 1, 1, 2], "B♭ major, a flat key: B♭ C D | E♭ F G A | B♭′ to the right");
      deepEq(cols(C_KEY, "parity-stacks"), [0, 0, 0, 1, 1, 1, 1, 2], "C major, neither: to the right");
      deepEq(cols(D_KEY, "parity"), [1, 1, 1, 0, 0, 0, 0, 1], "odd-left-even-right fixes each side");
      deepEq(cols(D_KEY, "degrees"), [1, 0, 1, 0, 1, 0, 1, 0], "stacked sevenths mirror too");
    }},

  { name: "marks: the bottom, top and every line set, each copy's octave centred on its set; the middle keeps the tonic octave", fn: () => {
      const at = (position, key, extra = {}) => CNBKeySignature.marks(
        keysigConfig([], { placement: { rule: "scale-from-tonic", tonicOctave: null, position, ...extra } }), key).marks;
      // The default 4-8 staff's sets: 4–8 (middle 6) and 16–20 (middle 18).
      eq(at("bottom-set", C_KEY)[0].semi, 0, "C on the bottom set: C to C′, 0–12");
      eq(at("bottom-set", G_KEY)[0].semi, -5, "G on the bottom set: from the G below the set to the G inside it");
      eq(at("top-set", C_KEY)[0].semi, 12, "C on the top set: 12–24");
      eq(at("bottom-set", FS_KEY)[0].semi, 6, "F♯ midway on the set: the higher octave on a tie");
      eq(at("middle", C_KEY, { tonicOctave: 2 })[0].semi, 24, "an explicit tonic octave moves the middle");
      eq(at("bottom-set", C_KEY, { tonicOctave: 2 })[0].semi, 0, "…and not a line set");
      // Every line set: two copies, the root at 12 a double notehead under stacked sevenths.
      const every = at("every-set", C_KEY);
      eq(every.length, 16, "two copies of eight");
      deepEq(every.filter(m => m.semi === 12).map(m => m.column), [1, 0], "the lower copy's C′ right, the upper's C left");
      const parity = CNBKeySignature.marks(keysigConfig([], { stacking: "parity",
        placement: { rule: "scale-from-tonic", tonicOctave: null, position: "every-set" } }), C_KEY).marks;
      eq(parity.filter(m => m.semi === 12).length, 1, "one stack: the root drawn once");
      // Kite's 3-6-9 staff: sets 3–9 and 15–21.
      const kite = keysigConfig([], { placement: { rule: "scale-from-tonic", tonicOctave: null, position: "top-set" } });
      kite.staff = { semitonePattern: [3, 6, 9], midpoint: 12, semitonesPerStaffSpace: 3 };
      eq(CNBKeySignature.marks(kite, C_KEY).marks[0].semi, 12, "Kite's top set, middle 18: C at 12");
      // A staff of one set (lines 0, 4, … 20, one space apart): every set is one copy.
      const one = keysigConfig([], { placement: { rule: "scale-from-tonic", tonicOctave: null, position: "every-set" } });
      one.staff = { semitonePattern: [0, 4, 8], midpoint: 12, semitonesPerStaffSpace: 4 };
      eq(CNBKeySignature.marks(one, C_KEY).marks.length, 8, "one copy");
    }},

  { name: "marks: a gold stem between each pair of neighbouring stacks, sharing the thickness when set; over each copy's marks on a line set", fn: () => {
      const bars = (ks, key = C_KEY) => CNBKeySignature.marks(keysigConfig([], ks), key).bars;
      const shared = bars({ stacking: "parity-stacks" });
      deepEq(shared.map(b => b.column), [0, 1], "two stems for three stacks");
      shared.forEach(b => approx(b.thickness, 0.2, "half each"));
      approx(shared[1].x - shared[0].x, MARK_W / 64, "a stack apart");
      bars({ stacking: "parity-stacks", separator: { enabled: true, color: "#123456", thicknessPct: 160, extentSemis: 12, shareThickness: false } })
        .forEach(b => { approx(b.thickness, 0.4, "full each"); eq(b.color, "#123456", "its colour"); });
      approx(bars({ separator: { enabled: true, color: "#ffd42a", thicknessPct: 160, extentSemis: 12, shareThickness: false } })[0].thickness,
        0.4, "one stem: unchanged either way");
      deepEq(bars({ separator: { enabled: false, color: "#ffd42a", thicknessPct: 160, extentSemis: 12 } }), [], "off: none");
      const every = bars({ placement: { rule: "scale-from-tonic", tonicOctave: null, position: "every-set" } });
      deepEq(every.map(b => [b.bottom, b.top, b.middle]), [[0, 12, false], [12, 24, false]], "each copy's stem over its marks");
    }},

  { name: "render: marks of two widths — each head's ledgers at its own width, and the ink from them (session 50, as the engine draws them)", fn: () => {
      // C narrower than the other marks: its in-gap ledger (semitone 12)
      // is 4/3 of its own width and its caps, not of the widest mark's.
      const config = keysigConfig();
      config.noteheadRules.push({ name: "narrow C", priority: 9,
        match: { pitchClasses: [0], durations: "all", keys: "all" }, apply: { widthSemis: 2 } });
      const space = 64;
      const narrow = 2 * PX_PER_SEMI;
      withSvgStub(svg => {
        const grid = CNBGrid.create(config, GRID_RANGE);
        const g = CNBKeySignature.render(svg, grid, config, "C");
        const widths = g.children.filter(c => c.getAttribute("class") === "cnb-ledger-set")
          .flatMap(set => set.children.map(r => Number(r.getAttribute("width"))));
        assert(widths.some(w => Math.abs(w - (narrow * 4 / 3 + 0.2 * space)) < 1e-6), `C's own ledger: ${widths}`);
        assert(widths.some(w => Math.abs(w - (MARK_W * 4 / 3 + 0.2 * space)) < 1e-6), `D's, at the wide marks' width: ${widths}`);
      });
      // The first stack (C E G B) starts its ink at C's ledger, which reaches
      // 2/3 of C's width and its cap from the stack's centre.
      const inkLeft = Math.min(0, MARK_W / 2 - (narrow * 2 / 3 + 0.1 * space));
      approx(CNBKeySignature.padding(config, PX_PER_SEMI, "C").left, 0.75 * space - inkLeft,
        "0.75 staff spaces before the ink");
    }},

  { name: "render: three stacks and two stems for a new stack at each change of parity; the gutter widens by a stack", fn: () => {
      const config = keysigConfig([C_MAJOR], { stacking: "parity-stacks" });
      eq(CNBKeySignature.measure(config, PX_PER_SEMI, "C").contentWidth, 3 * MARK_W, "three stacks wide");
      // Spaced by its ink (session 49), as the scale stack is since session
      // 50: C and D (first stack) and the upper C (last) have ledgers, each
      // reaching 1/6 of a head and its 0.1-staff-space cap past the marks, as
      // the scale stack's first and last stacks do in C (GUTTER_W).
      approx(CNBKeySignature.gutterWidth(config, PX_PER_SEMI, "C"), GUTTER_W + MARK_W,
        "a stack wider than the scale stack's, the ledgers past the marks as for it");
      withSvgStub(svg => {
        const grid = CNBGrid.create(config, GRID_RANGE);
        const g = CNBKeySignature.render(svg, grid, config, "C");
        const left = PAD_LEFT;
        const stems = g.children.filter(c => c.getAttribute("class") === "cnb-key-signature-separator");
        deepEq(stems.map(s => Number(s.getAttribute("x1"))).map(x => Math.round((x - left) / MARK_W)), [1, 2], "between the stacks");
        stems.forEach(s => approx(Number(s.getAttribute("stroke-width")), SEPARATOR_PX / 2, "shared"));
        stems.forEach(s => eq(s.getAttribute("stroke-linecap"), "round", "round caps, as engraved"));
        const heads = g.children.filter(c => String(c.getAttribute("transform") || "").startsWith("translate"));
        const xs = [...new Set(heads.map(h => Math.round((parseTranslate(h.getAttribute("transform")).x - left) / MARK_W * 2)))];
        deepEq(xs, [1, 3, 5], "the heads at three stack centres");
      });
    }},

  { name: "isScaleStack: the defaults, and settings that do not apply, are the scale stack; any other setting is not", fn: () => {
      assert(CNBKeySignature.isScaleStack(keysigConfig([C_MAJOR])), "the defaults");
      const unused = keysigConfig([C_MAJOR]);
      unused.keys.keySignature.separator.shareThickness = false;   // two stacks: one stem, nothing to share
      unused.keys.keySignature.looks = { all: { color: undefined }, flat: {}, sharp: {} };
      assert(CNBKeySignature.isScaleStack(unused), "a setting that does not apply");
      for (const [label, ks] of [
        ["notes", { notes: "tonic-and-half-steps" }], ["upper tonic", { upperTonic: false }],
        ["stacking", { stacking: "parity" }], ["columns", { columns: "left-in-sharp-keys" }],
        ["place", { placement: { rule: "scale-from-tonic", tonicOctave: null, position: "top-set" } }],
        ["a look", { looks: { all: {}, flat: { hollow: true }, sharp: {} } }],
        ["a colour of none", { looks: { all: { color: null }, flat: {}, sharp: {} } }],
        ["every second stack", { alternate: { color: "#cc79a7" } }],
      ]) {
        assert(!CNBKeySignature.isScaleStack(keysigConfig([C_MAJOR], ks)), label);
      }
      // Session 60: a shape whose reference point is off its origin across is
      // placed by it on the canvas, which 'chord's heads are not; its height
      // alone the noteheads' -ref variants carry, so it stays the scale stack.
      const across = keysigConfig([C_MAJOR]);
      across.shapes["crotchet-minim"].reference = { x: 100, y: 50 };
      assert(!CNBKeySignature.isScaleStack(across), "a reference off the origin across");
      across.shapes["crotchet-minim"].reference = { x: 0, y: 50 };
      assert(CNBKeySignature.isScaleStack(across), "a reference off it only in height");
    }},

  { name: "render: a signature's ledgers are 4/3 of a head and their round caps long, as engraved", fn: () => {
      const config = keysigConfig([C_MAJOR]);
      withSvgStub(svg => {
        const g = CNBKeySignature.render(svg, CNBGrid.create(config, GRID_RANGE), config, "C");
        const rects = g.children.filter(c => c.getAttribute("class") === "cnb-ledger-set").flatMap(s => s.children);
        assert(rects.length > 0, "C major draws ledgers");
        rects.forEach(r => approx(Number(r.getAttribute("width")), MARK_W * 4 / 3 + 0.2 * 64, "length"));
      });
    }},

  { name: "render: on every line set the shared root is a double notehead — two heads side by side at one height", fn: () => {
      const config = keysigConfig([C_MAJOR], { placement: { rule: "scale-from-tonic", tonicOctave: null, position: "every-set" } });
      withSvgStub(svg => {
        const grid = CNBGrid.create(config, GRID_RANGE);
        const g = CNBKeySignature.render(svg, grid, config, "C");
        const heads = g.children.filter(c => String(c.getAttribute("transform") || "").startsWith("translate"))
          .map(h => parseTranslate(h.getAttribute("transform")));
        eq(heads.length, 16, "two copies");
        const root = heads.filter(h => Math.abs(h.y - semiToYExpected(12)) < 1e-9);
        eq(root.length, 2, "two heads at the root");
        approx(Math.abs(root[0].x - root[1].x), MARK_W, "side by side");
        eq(g.children.filter(c => c.getAttribute("class") === "cnb-key-signature-separator").length, 2, "a stem per copy");
      });
    }},

  { name: "render: marked, each drawn symbol carries its mark's index and its own, the base 0 (session 56, for the editor's canvas); unmarked by default", fn: () => {
      const sn = CNBConfigIO.loadFromText(fs.readFileSync(path.join(GALLERY_DIR, "clairnote-sn.json"), "utf8")).config;
      sn.keys.enabled = true;
      sn.keys.keySignature.enabled = true;
      sn.keys.definitions = [{ name: "D major", pitchClasses: [2, 4, 6, 7, 9, 11, 1], tonicPc: 2 }];
      const sig = CNBKeySignature.marks(sn, sn.keys.definitions[0]);
      withSvgStub(svg => {
        CNBKeySignature.render(svg, CNBGrid.create(sn, { minSemi: -6, maxSemi: 30 }), sn, "D major", { marked: true });
        const found = [];
        const walk = el => {
          if (el.getAttribute && el.getAttribute("data-mark") !== null && el.getAttribute("data-mark") !== undefined) {
            found.push([Number(el.getAttribute("data-mark")), Number(el.getAttribute("data-symbol"))]);
          }
          for (const c of el.children || []) walk(c);
        };
        walk(svg);
        const expected = sig.marks.flatMap((m, i) => m.symbols.map((_, k) => [i, k]));
        deepEq(found, expected, "every symbol, in order: D major's sharps a dot then its tail");
        assert(expected.some(([, k]) => k === 1), "the added tails are marked 1");
      });
      withSvgStub(svg => {
        CNBKeySignature.render(svg, CNBGrid.create(sn, { minSemi: -6, maxSemi: 30 }), sn, "D major");
        const marked = [];
        const walk = el => { if (el.getAttribute && el.getAttribute("data-mark") !== null) marked.push(el); (el.children || []).forEach(walk); };
        walk(svg);
        eq(marked.length, 0, "not marked unless asked: the preview's drawing is unchanged");
      });
    }},

  // ── The touch check (session 56, design §13.7) ──────────────────────────
  { name: "keys: the 105 keys, the 7 modes' 15 spellings, each as the picker gives it (session 56)", fn: () => {
      const config = keysigConfig([{ name: "Mine", pitchClasses: [7, 9, 11, 0, 2, 4, 6] }]);
      const keys = CNBKeySignature.keys(config);
      eq(keys.length, 105, "105 keys");
      eq(new Set(keys.map(k => `${k.spelling} ${k.mode}`)).size, 105, "each once");
      const g = keys.find(k => k.spelling === "G" && k.mode === "major");
      deepEq(g.pcs, [0, 2, 4, 6, 7, 9, 11], "its pitch classes, ascending");
      eq(g.tonic, 7, "its tonic");
      eq(g.def.name, "Mine", "a defined key with those notes gives its name");
      eq(g.def.spelling, "G", "and the spelling picked");
      eq(keys.find(k => k.spelling === "D" && k.mode === "major").def.name, "D major", "else '<spelling> <mode>'");
    }},

  { name: "touches: the default signature and the Clairnote SN file touch nowhere, in any of the 105 keys", fn: () => {
      deepEq(CNBKeySignature.touchingKeys(keysigConfig()), [], "the default");
      const sn = CNBConfigIO.loadFromText(fs.readFileSync(path.join(GALLERY_DIR, "clairnote-sn.json"), "utf8")).config;
      sn.keys.enabled = true;
      sn.keys.keySignature.enabled = true;
      deepEq(CNBKeySignature.touchingKeys(sn), [], "Clairnote SN: a dot and its own tail are one mark");
    }},

  { name: "touches: the default noteheads a whole step apart touch, and touchingKeys counts the places", fn: () => {
      const config = keysigConfig([], { stacking: "parity" });
      const sig = CNBKeySignature.marks(config, C_KEY);
      const pairs = CNBKeySignature.touches(config, C_KEY);
      assert(pairs.some(([i, j]) => sig.marks[i].column === sig.marks[j].column &&
        Math.abs(sig.marks[i].semi - sig.marks[j].semi) === 2), `F and G, 2 semitones apart: ${JSON.stringify(pairs)}`);
      const keys = CNBKeySignature.touchingKeys(config);
      eq(keys.length, 105, "every key");
      eq(keys.find(k => k.spelling === "C" && k.mode === "major").count, pairs.length, "C major's count");
      deepEq(CNBKeySignature.touchingKeys(keysigConfig([], { stacking: "parity", looks: { all: { heightSemis: 1.2, widthSemis: 1.2 } } })),
        [], "marks 1.2 semitones tall do not");
      const off = keysigConfig([], { stacking: "parity" });
      off.keys.keySignature.enabled = false;
      deepEq(CNBKeySignature.touchingKeys(off), [], "nothing while the signature is off");
    }},

  { name: "touches: by ink, not boxes — parallel diagonal strokes whose boxes overlap do not touch", fn: () => {
      const config = keysigConfig([], { stacking: "parity", looks: { all: { shape: "diag" } } });
      config.shapes.diag = { displayName: "Diagonal", svgPath: "M -150 130 L 130 -150 L 150 -130 L -130 150 Z",
        svgHollowPath: null, naturalHeight: 300, naturalWidth: 300, semitoneHeight: 3, anchors: null,
        lilypondPath: null, lilypondHollowPath: null, lilypondAnchors: null };
      // A whole step apart in one stack, 3 semitones tall: the boxes overlap
      // by a semitone, the strokes stay about 1.4 semitones apart.
      deepEq(CNBKeySignature.touches(config, C_KEY), [], "no touch");
    }},

  { name: "touches: a hollow mark's cut-out is not ink — marks that overlap only inside it do not touch", fn: () => {
      // A square 6 semitones tall whose cut-out leaves only its top band,
      // 1.9 semitones: a whole step apart in one stack, the squares overlap
      // by 4 semitones, the bands not at all.
      const config = hollow => {
        const c = keysigConfig([], { stacking: "parity", looks: { all: { shape: "cup", hollow } } });
        c.shapes.cup = { displayName: "Cup", svgPath: "M -300 -300 L 300 -300 L 300 300 L -300 300 Z",
          svgHollowPath: "M -300 -110 L 300 -110 L 300 300 L -300 300 Z", naturalHeight: 600, naturalWidth: 600,
          semitoneHeight: 6, anchors: null, lilypondPath: null, lilypondHollowPath: null, lilypondAnchors: null };
        return c;
      };
      const inStack = c => {
        const sig = CNBKeySignature.marks(c, C_KEY);
        return CNBKeySignature.touches(c, C_KEY).filter(([i, j]) => sig.marks[i].column === sig.marks[j].column);
      };
      assert(inStack(config(false)).length > 0, "solid, the squares touch in their stacks");
      deepEq(inStack(config(true)), [], "hollow, the overlap is all cut-out: no touch");
    }},

  { name: "touches: a tail made steep and long reaches the next dot (Clairnote SN, B♭ major)", fn: () => {
      const sn = CNBConfigIO.loadFromText(fs.readFileSync(path.join(GALLERY_DIR, "clairnote-sn.json"), "utf8")).config;
      const BB_KEY = { name: "B♭ major", pitchClasses: [10, 0, 2, 3, 5, 7, 9], tonicPc: 10 };
      deepEq(CNBKeySignature.touches(sn, BB_KEY), [], "the gallery's tail clears");
      // Each flat's tail, one of its spelled looks since session 64.
      for (const [note, look] of Object.entries(sn.keys.keySignature.looks.spelled)) {
        if (!note.endsWith("♭")) continue;
        const tail = sn.shapes[look.added[0].shape];
        look.added = [{ ...look.added[0], heightSemis: tail.semitoneHeight * 3,
          widthSemis: tail.naturalWidth / tail.naturalHeight * tail.semitoneHeight }];
      }
      const sig = CNBKeySignature.marks(sn, BB_KEY);
      const pairs = CNBKeySignature.touches(sn, BB_KEY);
      assert(pairs.length > 0, "three times as tall, it touches");
      assert(pairs.every(([i, j]) => sig.marks[i].column === sig.marks[j].column), "a dot of its own stack");
    }},

  { name: "touches: the seam between two line sets' copies — tall flats on every line set meet", fn: () => {
      const BB_KEY = { name: "B♭ major", pitchClasses: [10, 0, 2, 3, 5, 7, 9], tonicPc: 10 };
      const ks = h => ({ ...CNBConfig.clone(TRADITIONAL), heights: "window",
        placement: { rule: "scale-from-tonic", tonicOctave: null, position: "every-set" }, signs: { heightSemis: h } });
      deepEq(CNBKeySignature.touches(keysigConfig([], ks(3)), BB_KEY), [], "signs 3 semitones tall do not");
      const config = keysigConfig([], ks(6));
      const sig = CNBKeySignature.marks(config, BB_KEY);
      const seams = CNBKeySignature.touches(config, BB_KEY).map(([i, j]) => [sig.marks[i].semi, sig.marks[j].semi]);
      assert(seams.some(([a, b]) => Math.abs(a - b) === 12), `a copy's B♭ meets the next copy's: ${JSON.stringify(seams)}`);
    }},

  // ─── Spelled looks and the column gap (session 64, step-by-step design §3.5) ─

  { name: "marks: looks.spelled is laid over line or space and under alternate", fn: () => {
      const config = keysigConfig([], {
        looks: { ...CNBConfig.createDefault().keys.keySignature.looks,
          all: { color: "#111111" }, line: { hollow: false }, space: { hollow: true },
          spelled: { E: { hollow: false, color: "#ff0000", shape: "ring" } } },
      });
      config.shapes.ring = CNBConfig.clone(config.shapes["crotchet-minim"]);
      const at = (cfg, pc) => CNBKeySignature.marks(cfg, D_KEY).marks.find(m => CNBMusic.pitchClass(m.semi) === pc && (pc !== 2 || m.column === 0));
      // D major in the middle: E at 4, a line on the default staff; F♯ at 6, a space.
      const e = at(config, 4).mark;
      deepEq([e.shape, e.hollow, e.color], ["ring", false, "#ff0000"], "E: its spelled look over all and line");
      const fs = at(config, 6).mark;
      deepEq([fs.shape, fs.hollow, fs.color], ["crotchet-minim", true, "#111111"], "F♯: no spelled look, the space's");
      config.keys.keySignature.looks.spelled.E.hollow = true;
      eq(at(config, 4).mark.hollow, true, "E: the spelled note's fill over the line's");
      // E is the second degree, on the stack beside the tonic's: every second stack.
      eq(at(config, 4).column, 1, "E on the second stack");
      config.keys.keySignature.alternate = { color: "#00ff00" };
      const alt = at(config, 4).mark;
      deepEq([alt.shape, alt.color], ["ring", "#00ff00"], "an alternate colour keeps the spelled symbol");
      eq(at(config, 2).mark.color, "#111111", "D, on the first stack: no alternate");
      config.keys.keySignature.alternate = { shape: "crotchet-minim" };
      eq(at(config, 4).mark.shape, "crotchet-minim", "an alternate symbol replaces it in its stacks");
    }},

  { name: "marks: a partial spelled map changes only its own notes; an empty or absent map changes nothing", fn: () => {
      const plain = keysigConfig();
      const before = CNBKeySignature.marks(plain, D_KEY);
      const partial = keysigConfig([], { looks: { ...plain.keys.keySignature.looks, spelled: { "F♯": { color: "#0000ff" } } } });
      const after = CNBKeySignature.marks(partial, D_KEY);
      eq(after.marks.length, before.marks.length, "the same marks");
      after.marks.forEach((m, i) => {
        const was = before.marks[i];
        if (CNBMusic.pitchClass(m.semi) === 6) eq(m.mark.color, "#0000ff", "F♯ coloured");
        else deepEq(m, was, `the mark at ${m.semi} as before`);
      });
      deepEq(after.columns, before.columns, "the columns as before");
      const empty = keysigConfig([], { looks: { ...plain.keys.keySignature.looks, spelled: { "F♯": {} } } });
      deepEq(CNBKeySignature.marks(empty, D_KEY), before, "an empty look");
      const absent = keysigConfig();
      delete absent.keys.keySignature.looks.spelled;
      delete absent.keys.keySignature.columnGap;
      deepEq(CNBKeySignature.marks(absent, D_KEY), before, "no spelled looks or gap");
    }},

  { name: "marks: enharmonic notes are kept apart — C♯ in D major, D♭ in D♭ major, B♯ never C", fn: () => {
      const config = keysigConfig([], { looks: { ...CNBConfig.createDefault().keys.keySignature.looks,
        spelled: { "C♯": { color: "#ff0000" }, "D♭": { color: "#0000ff" }, "B♯": { color: "#00ff00" } } } });
      const colourOf = (key, pc) => CNBKeySignature.marks(config, key).marks
        .filter(m => CNBMusic.pitchClass(m.semi) === pc).map(m => m.mark.color);
      deepEq(colourOf(D_KEY, 1), ["#ff0000"], "D major's C♯");
      deepEq([...new Set(colourOf(DB_KEY, 1))], ["#0000ff"], "D♭ major's D♭");
      deepEq([...new Set(colourOf(C_KEY, 0))], ["#000000"], "C major's C is not B♯");
      const cs = { name: "C♯ major", pitchClasses: [1, 3, 5, 6, 8, 10, 0], tonicPc: 1 };
      deepEq(colourOf(cs, 0), ["#00ff00"], "C♯ major's B♯");
      // F♯ and G♭ major: the same pitch classes, spelled apart.
      const spelledF = keysigConfig([], { looks: { ...CNBConfig.createDefault().keys.keySignature.looks,
        spelled: { "E♯": { color: "#ff0000" }, F: { color: "#0000ff" } } } });
      const gb = { name: "G♭ major", pitchClasses: [6, 8, 10, 11, 1, 3, 5], tonicPc: 6, spelling: "G♭" };
      const pc5 = key => [...new Set(CNBKeySignature.marks(spelledF, key).marks
        .filter(m => CNBMusic.pitchClass(m.semi) === 5).map(m => m.mark.color))];
      deepEq(pc5(FS_KEY), ["#ff0000"], "F♯ major's E♯");
      deepEq(pc5(gb), ["#0000ff"], "G♭ major's F");
    }},

  { name: "marks: columnGap moves each stack by the gap, in staff spaces, the gold stems midway between the stacks' boxes", fn: () => {
      const base = CNBKeySignature.marks(keysigConfig(), C_KEY);
      for (const gap of [1, -0.5]) {
        const sig = CNBKeySignature.marks(keysigConfig([C_MAJOR], { columnGap: gap }), C_KEY);
        approx(sig.columns[0], base.columns[0], `gap ${gap}: the first stack where it was`);
        approx(sig.columns[1] - sig.columns[0], base.columns[1] - base.columns[0] + gap / 4,
          `gap ${gap}: the step widened by the gap, ${gap / 4} staff spaces at 4 semitones a space`);
        approx(sig.bars[0].x, (sig.columns[0] + sig.columns[1]) / 2, `gap ${gap}: the stem midway between centred stacks`);
        deepEq(sig.marks.map(m => [m.semi, m.column]), base.marks.map(m => [m.semi, m.column]), `gap ${gap}: the same marks`);
      }
    }},

  { name: "measure and render: columnGap widens or tightens the step between stacks, not the marks", fn: () => {
      const gap = -0.75;
      const m0 = CNBKeySignature.measure(keysigConfig(), PX_PER_SEMI, "C");
      const m = CNBKeySignature.measure(keysigConfig([C_MAJOR], { columnGap: gap }), PX_PER_SEMI, "C");
      approx(m.markWidth, m0.markWidth, "the box's width unchanged");
      approx(m.gap, gap * PX_PER_SEMI, "the gap in px");
      approx(m.step, MARK_W + gap * PX_PER_SEMI, "the step");
      approx(m.contentWidth, 2 * MARK_W + gap * PX_PER_SEMI, "the first box's left to the last's right");
      withSvgStub(svg => {
        const config = keysigConfig([C_MAJOR], { columnGap: gap });
        const grid = CNBGrid.create(config, GRID_RANGE);
        const g = CNBKeySignature.render(svg, grid, config, "C");
        const noteheads = g.children.slice(3, 11);
        const leftX = PAD_LEFT + MARK_W / 2;
        noteheads.forEach((nh, i) => {
          approx(parseTranslate(nh.getAttribute("transform")).x, i % 2 === 0 ? leftX : leftX + MARK_W + gap * PX_PER_SEMI,
            `notehead ${i} column x`);
        });
        const stem = g.children.find(c => c.getAttribute("class") === "cnb-key-signature-separator");
        approx(Number(stem.getAttribute("x1")), PAD_LEFT + MARK_W + gap * PX_PER_SEMI / 2, "the gold stem in the gap's middle");
      });
    }},

  { name: "isScaleStack: a spelled look or a column gap draws the signature from the mark table", fn: () => {
      assert(CNBKeySignature.isScaleStack(keysigConfig()), "the defaults");
      const looks = CNBConfig.createDefault().keys.keySignature.looks;
      assert(CNBKeySignature.isScaleStack(keysigConfig([], { looks: { ...looks, spelled: { E: {} } } })), "an empty spelled look");
      assert(!CNBKeySignature.isScaleStack(keysigConfig([], { looks: { ...looks, spelled: { E: { hollow: true } } } })), "a spelled look");
      assert(!CNBKeySignature.isScaleStack(keysigConfig([], { columnGap: -0.5 })), "a gap");
    }},

  // ─── The 21 spelled notes (session 65, step-by-step design §3.2) ─────────

  { name: "spelledNotes: the 21 spelled notes in letter order, each flat, natural and sharp", fn: () => {
      const notes = CNBKeySignature.spelledNotes(CNBConfig.createDefault());
      deepEq(notes.map(n => n.name), CNBConfig.SPELLED_NOTES, "C♭ … B♯");
      deepEq(notes.slice(0, 3).map(n => [n.letter, n.alteration]), [["C", -1], ["C", 0], ["C", 1]], "C♭, C, C♯");
      eq(notes[20].name, "B♯", "B♯ last");
    }},

  { name: "spelledNotes: each at its pitch from the C below the middle, on a line or ledger or in a space (default staff)", fn: () => {
      const notes = CNBKeySignature.spelledNotes(CNBConfig.createDefault());
      const at = name => notes.find(n => n.name === name);
      deepEq(["C♭", "C", "C♯", "D♭", "E♯", "F♭", "B♯"].map(n => [at(n).semi, at(n).pc]),
        [[11, 11], [12, 0], [13, 1], [13, 1], [17, 5], [16, 4], [24, 0]], "the middle's C at 12, C♭ below it, B♯ on the next");
      // The 4-8 staff's lines at 16 and 20, the in-gap ledgers at 12 and 14
      // (C and D), and A♯'s ledger at 22.
      deepEq(notes.filter(n => n.line).map(n => n.name),
        ["C", "D", "E", "F♭", "G♯", "A♭", "A♯", "B♭", "B♯"], "the notes on a line or ledger");
      const twinline = CNBConfig.createDefault();
      twinline.staff.midpoint = 7;
      eq(CNBKeySignature.spelledNotes(twinline)[1].semi, 0, "a middle at 7: the C at 0");
    }},

  { name: "spelledNotes: the default config's marks are its noteheads at crotchet, no key", fn: () => {
      const config = CNBConfig.createDefault();
      for (const n of CNBKeySignature.spelledNotes(config)) {
        const r = CNBConfig.resolveNotehead(config, n.pc, "crotchet", null);
        deepEq([n.mark.shape, n.mark.hollow, n.mark.color], [r.shape, r.hollow, r.color ?? "#000000"], n.name);
      }
    }},

  { name: "spelledNotes: all, the alteration's look, line or space and the spelled look, in order; not every second stack", fn: () => {
      const config = keysigConfig([], {
        looks: { ...CNBConfig.createDefault().keys.keySignature.looks,
          all: { color: "#111111", hollow: true }, sharp: { color: "#222222" }, natural: { heightSemis: 2 },
          line: { hollow: false }, space: { widthSemis: 5 },
          spelled: { "C♯": { color: "#333333" }, E: { hollow: true } } },
        alternate: { color: "#00ff00" },
      });
      const at = name => CNBKeySignature.spelledNotes(config).find(n => n.name === name).mark;
      deepEq([at("C♯").color, at("D♯").color, at("D♭").color], ["#333333", "#222222", "#111111"],
        "C♯ its spelled colour, D♯ the sharps', D♭ all marks'");
      deepEq([at("C").hollow, at("F").hollow, at("E").hollow], [false, true, true],
        "C on a ledger solid, F in a space all marks' hollow, E's spelled fill over the line's");
      deepEq([at("C").heightSemis, at("F").widthSemis, at("C").widthSemis], [2, 5, undefined], "naturals, then a space");
      assert(!CNBKeySignature.spelledNotes(config).some(n => n.mark.color === "#00ff00"), "no alternate");
    }},

  { name: "spelledNotes: Clairnote SN's dots are solid on a line and hollow in a space, tails on the sharps and flats", fn: () => {
      const sn = CNBConfigIO.loadFromText(fs.readFileSync(path.join(GALLERY_DIR, "clairnote-sn.json"), "utf8")).config;
      for (const n of CNBKeySignature.spelledNotes(sn)) {
        eq(n.mark.shape, "clairnote-dot", `${n.name} a dot`);
        eq(n.mark.hollow, !n.line, `${n.name} ${n.line ? "on a line, solid" : "in a space, hollow"}`);
        const tail = n.alteration === 1 ? "clairnote-tail-down" : n.alteration === -1 ? "clairnote-tail-up" : null;
        deepEq((n.mark.added || []).map(a => a.shape), tail ? [tail] : [], `${n.name}'s tail`);
      }
    }},

  { name: "renderMark: a head with its ledger, a sign, and a mark with an added symbol", fn: () => {
      const config = keysigConfig([], {
        looks: { ...CNBConfig.createDefault().keys.keySignature.looks,
          sharp: { sign: "sharp" }, spelled: { D: { added: [{ shape: "crotchet-minim", heightSemis: 1 }] } } },
      });
      const notes = CNBKeySignature.spelledNotes(config);
      const at = name => notes.find(n => n.name === name);
      withSvgStub(svg => {
        const grid = CNBGrid.create(config, { minSemi: 10, maxSemi: 15 });
        const c = CNBKeySignature.renderMark(svg, grid, config, at("C"), 40);
        eq(c.getAttribute("class"), "cnb-key-signature-mark", "a group");
        const ledgers = c.children[0];
        eq(ledgers.getAttribute("class"), "cnb-ledger-set", "the ledgers first");
        eq(ledgers.children.length, 1, "C's in-gap ledger");
        eq(c.children.length, 2, "then the head");
        eq(c.children[1].getAttribute("transform"), `translate(40,${grid.semiToY(12)})`, "on C, at x");

        const cs = CNBKeySignature.renderMark(svg, grid, config, at("C♯"), 40);
        deepEq(cs.children.map(e => e.getAttribute("class")), ["cnb-key-signature-sign"], "a sign alone: no ledgers");

        const d = CNBKeySignature.renderMark(svg, grid, config, at("D"), 40);
        eq(d.children.length, 3, "ledgers, the head and the added symbol");
        eq(d.children[0].children.length, 2, "D's ledgers at 12 and 14");
        eq(svg.children.length, 3, "each mark appended");
      });
    }},

  { name: "render: a mark beyond the staff takes its staff extensions as ledgers (session 94, lines-beyond-the-staff design §6.1)", fn: () => {
      const kite = extended => {
        const c = CNBConfigIO.mergeLoaded(JSON.parse(fs.readFileSync(path.join(FIXTURES, "kite-4-369-config.json"), "utf8"))).config;
        c.keys.enabled = true;
        c.keys.keySignature.enabled = true;
        c.keys.keySignature.placement.position = "bottom-set";
        c.keys.definitions = [{ name: "C", pitchClasses: [0, 2, 4, 5, 7, 9, 11] }];
        if (extended) c.ledgers.beyondStaff = "octave-pattern"; else delete c.ledgers.beyondStaff;
        return c;
      };
      deepEq(CNBKeySignature.signatureSemis(kite(true), "C"), [0, 2, 4, 5, 7, 9, 11, 12], "C at 0, beyond the staff's line at 3");
      const lines = config => withSvgStub(svg => {
        const grid = CNBGrid.create(config, { minSemi: -12, maxSemi: 24 });
        const g = CNBKeySignature.render(svg, grid, config, "C");
        const rects = g.children.filter(c => c.getAttribute("class") === "cnb-ledger-set").flatMap(s => s.children);
        return { grid, rects };
      });
      const off = lines(kite(false));
      eq(off.rects.length, 0, "without the staff extensions 4-369 draws no ledgers");
      const on = lines(kite(true));
      eq(on.rects.length, 3, "C at 0 takes the group below, −9 −6 −3");
      const ys = on.rects.map(r => Number(r.getAttribute("y")) + Number(r.getAttribute("height")) / 2).sort((a, b) => a - b);
      deepEq(ys.map(y => Math.round(y * 1e6)), [-3, -6, -9].map(s => Math.round(on.grid.semiToY(s) * 1e6)), "at the lines");
      for (const r of on.rects) {
        assert(r.getAttribute("rx") !== null && r.getAttribute("rx") !== undefined, "drawn as ledgers, rounded");
        eq(r.getAttribute("class"), null, "not as continued lines");
      }
    }},

];

// Keys for the marks tests (session 48): definitions as the picker passes them.
const C_KEY = { name: "C major", pitchClasses: [0, 2, 4, 5, 7, 9, 11], tonicPc: 0 };
const A_MINOR_KEY = { name: "A minor", pitchClasses: [9, 11, 0, 2, 4, 5, 7], tonicPc: 9 };
const G_KEY = { name: "G major", pitchClasses: [7, 9, 11, 0, 2, 4, 6], tonicPc: 7 };
const D_KEY = { name: "D major", pitchClasses: [2, 4, 6, 7, 9, 11, 1], tonicPc: 2 };
const FS_KEY = { name: "F♯ major", pitchClasses: [6, 8, 10, 11, 1, 3, 5], tonicPc: 6 };
const BB_KEY = { name: "B♭ major", pitchClasses: [10, 0, 2, 3, 5, 7, 9], tonicPc: 10 };
const DB_KEY = { name: "D♭ major", pitchClasses: [1, 3, 5, 6, 8, 10, 0], tonicPc: 1 };

/** C-major key signature on the 013 Twinline axis with the 0.85 offset rule. */
function axisKeysigConfig() {
  const config = keysigConfig();
  config.pitchAxis = {
    enabled: true,
    kind: "pitch-class-map-v1",
    octaveStride: 7,
    axisUnitsPerStaffSpace: 2,
    pitchClasses: [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6].map((position, pc) => ({ pc, position })),
  };
  config.staff.semitonePattern = [2, 5, 9];
  config.staff.midpoint = 7;
  config.noteheadRules.push({
    name: "shared-position sharps sit right",
    priority: 10,
    match: { pitchClasses: [1, 4, 6, 9, 11], durations: "all", keys: "all" },
    apply: { xOffsetStaffSpaces: 0.85 },
  });
  return config;
}
