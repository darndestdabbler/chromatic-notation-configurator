/**
 * cnb-common-props-editor-tests.js — Unit tests for Module 15
 * (Common Properties Editor)
 *
 * Covers the state → config.durations / config.engine builds (including
 * every throw branch), the config → state inverse (round-tripped on every
 * branch), the retired repeatCounts and stemThickness (session 34), Module A
 * validation pass-through, exporter integration (Section C repeat field and
 * Section B emit-if-changed through Module 11), the render() UI driven
 * against a stub DOM, and renderPreview() (Module 10 composition) against
 * the same stub.
 */

import { CNBCommonPropsEditor } from "../ui/common-props-editor.js";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBLilypond } from "../src/cnb-lilypond.js";

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function assertEqual(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${msg || "values differ"}: expected ${e}, got ${a}`);
}

function assertThrows(fn, msg) {
  let threw = false;
  try { fn(); } catch (_) { threw = true; }
  if (!threw) throw new Error(msg || "expected function to throw");
}

// ─── HTML DOM stub (element-property event wiring, textContent clearing) ────
// Same stub pattern as the Module 12–14 tests: supports createElement and
// createElementNS so render() and renderPreview() both run.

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

const E = CNBCommonPropsEditor;

/** The default notation with rules naming two shapes, a and b, each with stems for both places, in the middle. */
function twoPlaces() {
  const cfg = CNBConfig.createDefault();
  const points = (x, y) => ({ crotchetUp: { x, y: -y }, crotchetDown: { x: -x, y } });
  for (const name of ["a", "b"]) {
    cfg.shapes[name] = {
      ...CNBConfig.clone(cfg.shapes["crotchet-minim"]),
      anchorsPlace: "middle", anchors: points(0, 0), otherAnchors: points(146, 43),
      lilypondAnchors: points(0, 0), lilypondOtherAnchors: points(1.46, -0.43),
    };
  }
  cfg.noteheadRules[0].apply.shape = "a";
  cfg.noteheadRules.push({ name: "B", priority: 2,
    match: { pitchClasses: [1], durations: "all", keys: "all" }, apply: { shape: "b" } });
  return cfg;
}

/** Editor state for the default 4-8 config. */
function defaultState() {
  return E.stateFromConfig(CNBConfig.createDefault());
}

// ─── Tests ───────────────────────────────────────────────────────────────────

export const tests = [

  // ── ENGINE_DEFAULTS ──
  {
    name: "ENGINE_DEFAULTS matches plan §4.10 / LY spec §5.2",
    fn: () => {
      assertEqual(E.ENGINE_DEFAULTS, {
        lilypondVersion: "2.24.2",
        falseHollow: false,
        falseHollowColor: "#ffffff",
        defaultMagnify: "7/4",
        indent: 0,
        collisionThreshold: 2,
        collisionSemis: null,
      }, "engine defaults");
    },
  },

  // ── stateFromConfig ──
  {
    name: "stateFromConfig: default config → shape mode, default engine, no repeat counts",
    fn: () => {
      const s = defaultState();
      assert(s.representationMode === "shape", "mode");
      assert(!("repeatCounts" in s), "no repeat counts: the engine's are fixed (session 34)");
      assertEqual(s.engine, E.ENGINE_DEFAULTS, "engine");
      assert(s.definitions.length === 4 && s.definitions[0].name === "crotchet", "definitions");
    },
  },
  {
    name: "stateFromConfig: repeat mode recognized; anything else normalizes to shape",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      cfg.durations.representationMode = "repeat";
      assert(E.stateFromConfig(cfg).representationMode === "repeat", "repeat kept");
      cfg.durations.representationMode = "bogus";
      assert(E.stateFromConfig(cfg).representationMode === "shape", "bogus → shape");
    },
  },
  {
    name: "stateFromConfig: missing engine fields fall back to §4.10 defaults",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      cfg.engine = { falseHollow: true };
      const s = E.stateFromConfig(cfg);
      assert(s.engine.falseHollow === true, "explicit kept");
      assert(s.engine.defaultMagnify === "7/4" && s.engine.indent === 0,
        "missing filled from defaults");
    },
  },
  {
    name: "stateFromConfig: state is independent of the config (deep clone)",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      const s = E.stateFromConfig(cfg);
      s.definitions[0].name = "mutated";
      assert(cfg.durations.definitions[0].name === "crotchet", "config defs untouched");
    },
  },

  // ── buildDurations ──
  {
    name: "buildDurations: default state emits the plan §4.8 slice unchanged",
    fn: () => {
      const out = E.buildDurations(defaultState());
      assertEqual(out, CNBConfig.createDefault().durations, "slice");
    },
  },
  {
    name: "buildDurations: emitted slice shares no references with state",
    fn: () => {
      const s = defaultState();
      const out = E.buildDurations(s);
      out.definitions[0].name = "mutated";
      assert(s.definitions[0].name === "crotchet", "definitions cloned");
    },
  },
  {
    name: "buildDurations: throws on representationMode outside {shape, repeat}",
    fn: () => {
      const s = defaultState();
      s.representationMode = "bogus";
      assertThrows(() => E.buildDurations(s), "bogus mode");
      s.representationMode = undefined;
      assertThrows(() => E.buildDurations(s), "undefined mode");
    },
  },
  {
    name: "buildDurations: throws on non-array definitions",
    fn: () => {
      const s = defaultState();
      s.definitions = null;
      assertThrows(() => E.buildDurations(s), "null definitions");
    },
  },
  {
    name: "buildDurations: a config's retired repeatCounts are not carried (session 34)",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      cfg.durations.repeatCounts = { minim: 3 };
      const out = E.buildDurations(E.stateFromConfig(cfg));
      assertEqual(Object.keys(out), ["definitions", "representationMode", "repeatOverlap"], "definitions, the mode and the overlap only");
    },
  },

  // ── buildEngine ──
  {
    name: "buildEngine: default state emits the plan §4.10 slice unchanged",
    fn: () => {
      assertEqual(E.buildEngine(defaultState()), CNBConfig.createDefault().engine, "slice");
    },
  },
  {
    name: "buildEngine: throws on empty or non-string lilypondVersion",
    fn: () => {
      for (const bad of ["", null, 2.24]) {
        const s = defaultState();
        s.engine.lilypondVersion = bad;
        assertThrows(() => E.buildEngine(s), `version ${JSON.stringify(bad)}`);
      }
    },
  },
  {
    name: "buildEngine: defaultMagnify accepts integer, decimal, and N/M fraction strings",
    fn: () => {
      for (const good of ["2", "1.75", "7/4"]) {
        const s = defaultState();
        s.engine.defaultMagnify = good;
        assert(E.buildEngine(s).defaultMagnify === good, `magnify ${good}`);
      }
    },
  },
  {
    name: "buildEngine: throws on malformed defaultMagnify (empty, non-numeric, zero denominator, number type)",
    fn: () => {
      for (const bad of ["", "abc", "7/0", "7/4/2", 1.75]) {
        const s = defaultState();
        s.engine.defaultMagnify = bad;
        assertThrows(() => E.buildEngine(s), `magnify ${JSON.stringify(bad)}`);
      }
    },
  },
  {
    name: "buildEngine: throws on non-finite indent / collisionThreshold",
    fn: () => {
      for (const field of ["indent", "collisionThreshold"]) {
        for (const bad of ["3", null, NaN, Infinity]) {
          const s = defaultState();
          s.engine[field] = bad;
          assertThrows(() => E.buildEngine(s), `${field} ${String(bad)}`);
        }
      }
    },
  },
  {
    name: "buildEngine: collisionSemis is null or a number above 0, none reads as null, and anything else throws (session 111)",
    fn: () => {
      const s = defaultState();
      for (const [given, built] of [[null, null], [undefined, null], [2.5, 2.5]]) {
        s.engine.collisionSemis = given;
        assert(E.buildEngine(s).collisionSemis === built, `${given} → ${built}`);
      }
      for (const bad of [0, -1, "3", NaN, Infinity]) {
        s.engine.collisionSemis = bad;
        assertThrows(() => E.buildEngine(s), `collisionSemis ${String(bad)}`);
      }
    },
  },
  {
    name: "buildEngine: a retired engine.stemThickness is dropped (session 34: the preview draws the engine's stem)",
    fn: () => {
      const s = defaultState();
      s.engine.stemThickness = 1.5;
      assert(!("stemThickness" in E.buildEngine(s)), "not built");
    },
  },
  {
    name: "buildEngine: a retired engine.multinotePadding is dropped (session 58: the overlap is durations.repeatOverlap)",
    fn: () => {
      const s = defaultState();
      s.engine.multinotePadding = -0.25;
      assert(!("multinotePadding" in E.buildEngine(s)), "not built");
    },
  },
  {
    name: "buildDurations / stateFromConfig: durations.repeatOverlap rides through unchanged (session 58)",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      cfg.durations.repeatOverlap = 0.25;
      const s = E.stateFromConfig(cfg);
      assert(s.repeatOverlap === 0.25, "state carries it");
      assert(E.buildDurations(s).repeatOverlap === 0.25, "the slice carries it");
      delete cfg.durations.repeatOverlap;
      assert(!("repeatOverlap" in E.buildDurations(E.stateFromConfig(cfg))), "absent stays absent");
    },
  },
  {
    name: "buildEngine: falseHollow coerces to a boolean; the retired useAccessibleColors is dropped (session 37)",
    fn: () => {
      const s = defaultState();
      s.engine.falseHollow = 1;
      s.engine.useAccessibleColors = true;
      const out = E.buildEngine(s);
      assert(out.falseHollow === true, "coerced");
      assert(!("useAccessibleColors" in out), "not built");
    },
  },
  {
    name: "buildEngine and stateFromConfig: falseHollowColor is carried, white when absent; the retired stemsBehindHeads is dropped (session 105)",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      cfg.engine.falseHollowColor = "#f4ecd8";
      cfg.engine.stemsBehindHeads = true;
      const built = E.buildEngine(E.stateFromConfig(cfg));
      assert(built.falseHollowColor === "#f4ecd8", "carried");
      assert(!("stemsBehindHeads" in built), "dropped");
      delete cfg.engine.falseHollowColor;
      assert(E.buildEngine(E.stateFromConfig(cfg)).falseHollowColor === "#ffffff", "white when absent");
    },
  },

  // ── The stems' place (session 105) ──
  {
    name: "withStemPlace: swaps both pairs of sets and the place on each shape at the other place, leaves the rest, and swaps back",
    fn: () => {
      const { shapes } = twoPlaces();
      shapes.b = E.withStemPlace({ b: shapes.b }, "side").b;
      const before = JSON.stringify(shapes);
      const side = E.withStemPlace(shapes, "side");
      assert(JSON.stringify(shapes) === before, "the input is unchanged");
      assertEqual(side.a.anchors, shapes.a.otherAnchors, "a's anchors");
      assertEqual(side.a.otherAnchors, shapes.a.anchors, "a's other anchors");
      assertEqual(side.a.lilypondAnchors, shapes.a.lilypondOtherAnchors, "a's LilyPond anchors");
      assertEqual(side.a.lilypondOtherAnchors, shapes.a.lilypondAnchors, "a's other LilyPond anchors");
      assert(side.a.anchorsPlace === "side", "a's place");
      assertEqual(side.b, shapes.b, "b was there already");
      assertEqual(side["crotchet-minim"], shapes["crotchet-minim"], "a shape with one set");
      assertEqual(E.withStemPlace(side, "middle").a, shapes.a, "and back");
      assertThrows(() => E.withStemPlace(shapes, "left"), "an unknown place");
    },
  },
  {
    name: "withStemPlace: a set without LilyPond's points swaps as null, so the export converts the anchors in use",
    fn: () => {
      const cfg = twoPlaces();
      delete cfg.shapes.a.lilypondOtherAnchors;
      cfg.shapes.a.lilypondAnchors = { crotchetUp: { x: 0, y: 0 }, crotchetDown: { x: 0, y: 0 } };
      cfg.shapes = E.withStemPlace(cfg.shapes, "side");
      assert(cfg.shapes.a.lilypondAnchors === null, "none for the side");
      const validation = CNBConfig.validate(cfg);
      assert(validation.valid, validation.errors.join("; "));
      const expected = twoPlaces();
      expected.shapes = E.withStemPlace(expected.shapes, "side");
      assert(CNBLilypond.sectionA(cfg) === CNBLilypond.sectionA(expected), "exported as the side's own points");
    },
  },

  // ── applyToConfig ──
  {
    name: "applyToConfig: replaces only durations and engine; other sections untouched",
    fn: () => {
      const cfg = CNBConfig.createDefault();
      const s = defaultState();
      s.representationMode = "repeat";
      s.engine.falseHollow = true;
      const out = E.applyToConfig(cfg, s);
      assert(out.durations.representationMode === "repeat", "durations replaced");
      assert(out.engine.falseHollow === true, "engine replaced");
      assertEqual(out.staff, cfg.staff, "staff untouched");
      assertEqual(out.noteheadRules, cfg.noteheadRules, "rules untouched");
      assertEqual(out.shapes, cfg.shapes, "shapes untouched");
      assert(cfg.durations.representationMode === "shape", "input config not mutated");
    },
  },
  {
    name: "applyToConfig: result passes CNBConfig.validate for the default config",
    fn: () => {
      const result = CNBConfig.validate(E.applyToConfig(CNBConfig.createDefault(), defaultState()));
      assert(result.valid, "valid: " + result.errors.join("; "));
    },
  },

  // ── Round-trips (stateFromConfig ∘ applyToConfig) ──
  {
    name: "round-trip: default state survives applyToConfig → stateFromConfig",
    fn: () => {
      const s = defaultState();
      assertEqual(E.stateFromConfig(E.applyToConfig(CNBConfig.createDefault(), s)), s, "state");
    },
  },
  {
    name: "round-trip: repeat mode",
    fn: () => {
      const s = defaultState();
      s.representationMode = "repeat";
      assertEqual(E.stateFromConfig(E.applyToConfig(CNBConfig.createDefault(), s)), s, "state");
    },
  },
  {
    name: "round-trip: fully edited engine",
    fn: () => {
      const s = defaultState();
      s.engine = {
        lilypondVersion: "2.25.0",
        falseHollow: true,
        falseHollowColor: "#f4ecd8",
        defaultMagnify: "3/2",
        indent: 5,
        collisionThreshold: 1,
        collisionSemis: 3,
      };
      assertEqual(E.stateFromConfig(E.applyToConfig(CNBConfig.createDefault(), s)), s, "state");
    },
  },
  // ── Exporter integration (Module 11) ──
  {
    name: "exporter: representationMode drives Section C's repeat field (LY spec §6.1)",
    fn: () => {
      const s = defaultState();
      let out = E.applyToConfig(CNBConfig.createDefault(), s);
      let c = CNBLilypond.sectionC(out);
      assert(c.includes("(repeat     . #f)") && !c.includes("(repeat     . #t)"), "shape → #f");
      s.representationMode = "repeat";
      out = E.applyToConfig(CNBConfig.createDefault(), s);
      c = CNBLilypond.sectionC(out);
      assert(c.includes("(repeat     . #t)") && !c.includes("(repeat     . #f)"), "repeat → #t");
    },
  },
  {
    name: "exporter: default engine state emits no engine settings in Section B (emit-if-changed)",
    fn: () => {
      const b = CNBLilypond.sectionB(E.applyToConfig(CNBConfig.createDefault(), defaultState()));
      for (const token of ["cnb:false-hollow", "cnb:multinote-padding", "cnb:default-magnify",
                           "cnb:indent", "cnb:collision-threshold", "cnb:stem-thickness"]) {
        assert(!b.includes(token), `${token} omitted at defaults`);
      }
    },
  },
  {
    name: "exporter: changed engine values reach Section B",
    fn: () => {
      const s = defaultState();
      s.engine.falseHollow = true;
      s.engine.defaultMagnify = "3/2";
      const b = CNBLilypond.sectionB(E.applyToConfig(CNBConfig.createDefault(), s));
      assert(b.includes("#(set! cnb:false-hollow #t)"), "falseHollow emitted");
      assert(b.includes("#(set! cnb:default-magnify 3/2)"), "magnify emitted");
    },
  },

  // ── render() against the DOM stub ──
  {
    name: "render: structure — definitions (read-only), engine, validation; no repeat counts (session 34), no mode control (session 36)",
    fn: () => withDomStub((container) => {
      const handle = E.render(container);
      const root = handle.root;
      const defRows = findAll(root, "cnb-cpe-def-row");
      assert(defRows.length === 4, "4 definition rows");
      assertEqual(defRows.map(r => r.attrs["data-duration"]),
        ["crotchet", "minim", "semibreve", "breve"], "definition order");
      assert(findAll(defRows[0], "input").length === 0 &&
             defRows[0].children.length === 0, "definition rows carry no inputs (read-only)");
      for (const cls of ["cnb-cpe-mode", "cnb-cpe-mode-option", "cnb-cpe-mode-help"]) {
        assert(findAll(root, cls).length === 0, `no ${cls}: the mode is chosen on the canvas`);
      }
      for (const cls of ["cnb-cpe-repeats", "cnb-cpe-repeat-row", "cnb-cpe-repeat-count"]) {
        assert(findAll(root, cls).length === 0, `no ${cls}: the engine's counts are fixed`);
      }
      assert(findAll(root, "cnb-cpe-engine-row").length === 6, "6 engine rows at the defaults: no Stem for a shape with one set and no Hollow colour while False hollow is off (session 105)");
      assert(findAll(root, "cnb-cpe-row-multinote").length === 0, "no Multinote padding: the overlap is set on the canvas (session 58)");
      assert(findAll(root, "cnb-cpe-valid").length === 1, "validation valid");
    }),
  },
  {
    name: "render: the config's mode rides through every slice unchanged (session 36)",
    fn: () => withDomStub((container) => {
      const cfg = CNBConfig.createDefault();
      cfg.durations.representationMode = "repeat";
      let last = null;
      const handle = E.render(container, { config: cfg, onChange: (slices) => { last = slices; } });
      findAll(handle.root, "cnb-cpe-false-hollow")[0].onchange({ target: { checked: true } });
      assert(last.durations.representationMode === "repeat", "an engine edit keeps the mode");
      assert(!("REPRESENTATION_MODES" in E), "the mode vocabulary left the editor");
    }),
  },
  {
    name: "render: engine checkbox edits propagate and flip the emit-if-changed badge",
    fn: () => withDomStub((container) => {
      let last = null;
      const handle = E.render(container, { onChange: (slices) => { last = slices; } });
      const badge = () => findAll(
        findAll(handle.root, "cnb-cpe-row-false-hollow")[0], "cnb-cpe-badge")[0].textContent;
      assert(badge() === "engine default — omitted at export", "default badge");
      findAll(handle.root, "cnb-cpe-false-hollow")[0].onchange({ target: { checked: true } });
      assert(last.engine.falseHollow === true, "slice");
      assert(badge() === "non-default — will be emitted", "changed badge");
    }),
  },
  {
    name: "render: Heads share a column from — empty by default, set on leaving the field, a refused value put back, emptied to null, and the threshold's row saying it is not used meanwhile (session 111)",
    fn: () => withDomStub((container) => {
      const engines = [];
      const handle = E.render(container, { onChange: ({ engine }) => engines.push(engine) });
      const field = () => findAll(handle.root, "cnb-cpe-collision-semis")[0];
      const leave = (value, validity) => field().onchange({ target: Object.assign(field(), { value, validity }) });
      const threshold = () => findAll(findAll(handle.root, "cnb-cpe-row-collision")[0], "cnb-cpe-badge")[0].textContent;
      const unused = 'Not used while "Heads share a column from" is set';
      assert(field().value === "" && threshold() !== unused, "empty: the threshold decides");
      leave("3");
      assert(field().value === "3" && engines.at(-1).collisionSemis === 3, "3 set and reported");
      assert(threshold() === unused, "the threshold's row says so");
      for (const bad of ["0", "-2", "x"]) {
        leave(bad);
        assert(field().value === "3" && engines.at(-1).collisionSemis === 3, `${bad} puts 3 back`);
      }
      leave("", { badInput: true });
      assert(field().value === "3", "a browser's unreadable number reads as empty text, and is refused");
      leave("");
      assert(field().value === "" && engines.at(-1).collisionSemis === null, "emptied: LilyPond decides");
    }),
  },
  {
    name: "render: Hollow colour sits under False hollow only while it is on, with its note, and writes the colour (session 105)",
    fn: () => withDomStub((container) => {
      let last = null;
      const handle = E.render(container, { onChange: (slices) => { last = slices; } });
      const row = () => findAll(handle.root, "cnb-cpe-row-false-hollow-color")[0];
      const tick = (checked) => findAll(handle.root, "cnb-cpe-false-hollow")[0].onchange({ target: { checked } });
      assert(!row(), "hidden while False hollow is off");
      tick(true);
      const rows = findAll(handle.root, "cnb-cpe-engine-row");
      assert(rows[rows.indexOf(row()) - 1].className.includes("cnb-cpe-row-false-hollow"), "under False hollow");
      assert(findAll(row(), "cnb-cpe-engine-label")[0].textContent === "Hollow colour", "label");
      assert(findAll(row(), "cnb-cpe-note")[0].textContent === "The colour of the page the score is printed on", "note");
      const input = findAll(row(), "cnb-cpe-false-hollow-color")[0];
      assert(input.type === "color" && input.value === "#ffffff", "white by default");
      input.onchange({ target: { value: "#f4ecd8" } });
      assert(last.engine.falseHollowColor === "#f4ecd8", "slice");
      assert(!("shapes" in last), "no shapes");
      tick(false);
      assert(!row() && last.engine.falseHollowColor === "#f4ecd8", "hidden again, the colour kept");
      assert(findAll(handle.root, "cnb-cpe-stems-behind-heads").length === 0, "no Stems behind noteheads");
    }),
  },
  {
    name: "render: Stem sits above False hollow where every shape in use has both places; a pick reports the swapped shapes once (session 105)",
    fn: () => withDomStub((container) => {
      const config = twoPlaces();
      const changes = [];
      const handle = E.render(container, { config, onChange: (slices) => changes.push(slices) });
      const row = () => findAll(handle.root, "cnb-cpe-row-stem-place")[0];
      const options = () => findAll(row(), "cnb-cpe-stem-option");
      const shown = () => options().map(o => [o.textContent, o.className.includes("selected"), o.attrs["aria-pressed"]]);
      const rows = findAll(handle.root, "cnb-cpe-engine-row");
      assert(rows[rows.indexOf(row()) + 1].className.includes("cnb-cpe-row-false-hollow"), "above False hollow");
      assertEqual(shown(), [["Middle", true, "true"], ["Side", false, "false"]], "Middle on");
      options()[0].onclick();
      assert(changes.length === 0, "the place in use changes nothing");
      options()[1].onclick();
      assert(changes.length === 1, "one change");
      assertEqual(changes[0].shapes, E.withStemPlace(config.shapes, "side"), "every shape's stems at the side");
      assertEqual(changes[0].engine, E.buildEngine(E.stateFromConfig(config)), "the engine as it was");
      assertEqual(shown(), [["Middle", false, "false"], ["Side", true, "true"]], "Side on");
      assert(config.shapes.a.anchorsPlace === "middle", "the host's config is not mutated");
    }),
  },
  {
    name: "render: no Stem row for a shape with one set; where the shapes differ neither is on, with a note, and a pick puts them all there (session 105)",
    fn: () => withDomStub((container) => {
      assert(findAll(E.render(container).root, "cnb-cpe-row-stem-place").length === 0, "the default notation");
      const config = twoPlaces();
      config.shapes.b = E.withStemPlace({ b: config.shapes.b }, "side").b;
      let last = null;
      const handle = E.render(container, { config, onChange: (slices) => { last = slices; } });
      const row = () => findAll(handle.root, "cnb-cpe-row-stem-place")[0];
      assert(findAll(row(), "selected").length === 0, "neither is on");
      assert(findAll(row(), "cnb-cpe-note")[0].textContent === "The shapes in use differ", "note");
      findAll(row(), "cnb-cpe-stem-option")[0].onclick();
      assertEqual([last.shapes.a.anchorsPlace, last.shapes.b.anchorsPlace], ["middle", "middle"], "both at the middle");
      assert(findAll(row(), "cnb-cpe-note").length === 0, "no note");
    }),
  },
  {
    name: "render: defaultMagnify commits valid forms and ignores malformed input",
    fn: () => withDomStub((container) => {
      const handle = E.render(container);
      const magnify = () => findAll(handle.root, "cnb-cpe-default-magnify")[0];
      magnify().oninput({ target: { value: "abc" } });
      assert(handle.getEngine().defaultMagnify === "7/4", "malformed ignored");
      magnify().oninput({ target: { value: "3/2" } });
      assert(handle.getEngine().defaultMagnify === "3/2", "fraction committed");
    }),
  },
  {
    name: "render: lilypondVersion commits non-empty strings and ignores empty input",
    fn: () => withDomStub((container) => {
      const handle = E.render(container);
      const version = () => findAll(handle.root, "cnb-cpe-lilypond-version")[0];
      version().oninput({ target: { value: "" } });
      assert(handle.getEngine().lilypondVersion === "2.24.2", "empty ignored");
      version().oninput({ target: { value: "2.25.0" } });
      assert(handle.getEngine().lilypondVersion === "2.25.0", "committed");
    }),
  },
  {
    name: "render: there is no stem thickness control (session 34)",
    fn: () => withDomStub((container) => {
      const handle = E.render(container);
      for (const cls of ["cnb-cpe-row-stem", "cnb-cpe-stem-auto", "cnb-cpe-stem-thickness"]) {
        assert(findAll(handle.root, cls).length === 0, `no ${cls}`);
      }
    }),
  },
  {
    name: "render: onChange slices and getState are clones — mutating them cannot corrupt state",
    fn: () => withDomStub((container) => {
      let last = null;
      const handle = E.render(container, { onChange: (slices) => { last = slices; } });
      findAll(handle.root, "cnb-cpe-false-hollow")[0].onchange({ target: { checked: true } });
      last.engine.falseHollow = "corrupted";
      last.durations.definitions[0].name = "corrupted";
      const st = handle.getState();
      st.engine.indent = 42;
      assert(handle.getEngine().falseHollow === true, "engine state intact");
      assert(handle.getDurations().definitions[0].name === "crotchet", "durations state intact");
      assert(handle.getEngine().indent === 0, "getState clone");
    }),
  },
  {
    name: "render: setState + applyTo produce a config that validates",
    fn: () => withDomStub((container) => {
      const handle = E.render(container);
      handle.setState({ representationMode: "repeat" });
      const cfg = handle.applyTo(CNBConfig.createDefault());
      assert(cfg.durations.representationMode === "repeat", "applied");
      assert(CNBConfig.validate(cfg).valid, "valid");
    }),
  },
  {
    name: "render: seeded from a non-default config",
    fn: () => withDomStub((container) => {
      const cfg = CNBConfig.createDefault();
      cfg.durations.representationMode = "repeat";
      cfg.engine.indent = 7;
      const handle = E.render(container, { config: cfg });
      assert(handle.getDurations().representationMode === "repeat", "mode seeded");
      assert(handle.getEngine().indent === 7, "engine seeded");
    }),
  },

  // ── renderPreview() against the DOM stub ──
  {
    name: "renderPreview: shape mode — one collection row per duration, no legend",
    fn: () => withDomStub((container) => {
      const cfg = CNBConfig.createDefault();
      const out = E.renderPreview(container, cfg, { pitchClasses: [0, 4, 7] });
      assert(out.mode === "shape", "mode");
      assertEqual(out.durationsShown, ["crotchet", "minim", "semibreve", "breve"], "all rows");
      assert(findAll(out.root, "cnb-duration-row").length === 4, "4 duration rows");
      assert(findAll(out.root, "cnb-cpe-repeat-legend").length === 0, "no legend");
      assertEqual(out.legendItems, [], "no legend items");
      assert(findAll(out.root, "cnb-cpe-preview-note")[0].textContent.includes("(repeat . #f)"),
        "note names the exporter field");
    }),
  },
  {
    name: "renderPreview: repeat mode — one row per duration plus a legend of the engine's counts (a retired repeatCounts ignored)",
    fn: () => withDomStub((container) => {
      const cfg = CNBConfig.createDefault();
      cfg.durations.representationMode = "repeat";
      cfg.durations.repeatCounts = { minim: 3 };
      const out = E.renderPreview(container, cfg, { pitchClasses: [0, 4, 7] });
      assert(out.mode === "repeat", "mode");
      assertEqual(out.durationsShown, ["crotchet", "minim", "semibreve", "breve"], "all rows");
      assert(findAll(out.root, "cnb-duration-row").length === 4, "4 duration rows");
      const items = findAll(out.root, "cnb-cpe-repeat-item");
      assert(items.length === 3, "3 legend items");
      assertEqual(out.legendItems,
        [{ name: "minim", count: 2 }, { name: "semibreve", count: 4 }, { name: "breve", count: 8 }],
        "legend items are the engine's counts");
      assert(items[0].textContent === "Minim (Half): 2 heads", "legend text");
      assert(items[2].textContent === "Breve (Double Whole): two tied semibreves, 8 heads",
        "the breve's legend text (session 44)");
      assert(findAll(out.root, "cnb-cpe-preview-note")[0].textContent.includes("(repeat . #t)"),
        "note names the exporter field");
    }),
  },
  {
    name: "renderPreview: throws on empty definitions and on invalid representationMode",
    fn: () => withDomStub((container) => {
      const cfg = CNBConfig.createDefault();
      cfg.durations.definitions = [];
      assertThrows(() => E.renderPreview(container, cfg), "empty definitions");
      const cfg2 = CNBConfig.createDefault();
      cfg2.durations.representationMode = "bogus";
      assertThrows(() => E.renderPreview(container, cfg2), "invalid mode");
    }),
  },
];
