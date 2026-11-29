/**
 * cnb-builtin-shapes-tests.js — Unit tests for the built-in notehead shapes
 * (session 27, design docs/planning/notehead-first-editor-design.md §2)
 *
 * Each built-in notehead shape equals its source (createDefault, the Oval-4-369 and
 * Kite 4-369 fixtures); withShape adds a shape once and never overwrites
 * one; and an unused shape added to a config leaves its export unchanged.
 */

import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { CNBBuiltinShapes as B } from "../ui/builtin-shapes.js";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBLilypond } from "../src/cnb-lilypond.js";
import { CNBNotehead } from "../src/cnb-notehead.js";
import { CNBSvgImporter } from "../ui/svg-importer.js";
import { CNBStaffRuleEditor } from "../ui/staff-rule-editor.js";
import { CNBCard } from "../src/cnb-card.js";
import { CNBGrid } from "../src/cnb-grid.js";
import { withDomStub, parseSvgDocument } from "./svg-stub.js";
import { findEngine, measureStems } from "./engine-probe.js";

const CNB_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function eq(a, b, msg) {
  if (a !== b) throw new Error(`${msg || "eq"}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}

function deepEq(a, b, msg) {
  const ja = JSON.stringify(a);
  const jb = JSON.stringify(b);
  if (ja !== jb) throw new Error(`${msg || "deepEq"}: expected ${jb}, got ${ja}`);
}

function fixture(name) {
  return JSON.parse(readFileSync(path.join(CNB_DIR, "fixtures", name), "utf8"));
}

function near(a, b, msg) {
  if (Math.abs(a - b) > 1e-3) throw new Error(`${msg}: expected ${b}, got ${a}`);
}

/**
 * A conventional notehead's SVG (cnb/assets/shapes/conventional/), read by
 * the SVG importer. Node has no DOMParser, so the document is the file's
 * svg, path and rect elements by id, which is all the importer reads.
 */
function importConventional(file) {
  const text = readFileSync(path.join(CNB_DIR, "assets", "shapes", "conventional", file + ".svg"), "utf8");
  const els = {};
  let root = null;
  for (const m of text.matchAll(/<(svg|path|rect)\b([^>]*?)\/?>/g)) {
    const attrs = {};
    for (const a of m[2].matchAll(/([\w:-]+)="([^"]*)"/g)) attrs[a[1]] = a[2].replace(/&#10;/g, "\n");
    const el = { tagName: m[1], getAttribute: k => (k in attrs ? attrs[k] : null) };
    if (m[1] === "svg") root = el;
    else if (attrs.id) els[attrs.id] = el;
  }
  const doc = { documentElement: root, getElementById: id => els[id] || null };
  const built = CNBSvgImporter.buildShape(CNBSvgImporter.extract(doc), file);
  if (built.error) throw new Error(`${file}: ${built.error}`);
  return { shape: built.shape, doc };
}

/** The built-in ovals of session 84, each with its angle and whether its stems are on its sides. */
const OVALS = [
  ["ellipse-20deg", 20, false], ["ellipse-25deg", 25, false], ["ellipse-30deg", 30, false],
  ["ellipse-45deg-1p42", 45, false], ["ellipse-60deg", 60, false],
  ["ellipse-20deg-side", 20, true], ["ellipse-25deg-side", 25, true], ["ellipse-30deg-side", 30, true],
  ["ellipse-45deg-side", 45, true], ["ellipse-60deg-side", 60, true],
];

/** An oval's SVG (cnb/assets/shapes/ovals/), read by the SVG importer under its built-in display name. */
function importOval(name) {
  const doc = parseSvgDocument(readFileSync(path.join(CNB_DIR, "assets", "shapes", "ovals", name + ".svg"), "utf8"));
  const built = CNBSvgImporter.buildShape(CNBSvgImporter.extract(doc), B.get(name).displayName);
  if (built.error) throw new Error(`${name}: ${built.error}`);
  return built.shape;
}

/**
 * An ellipse with axes r : 1 turned θ, held to a height: its width ÷ height
 * (docs/planning/oval-4-3579-investigation.md §2.2, width 2√(a²cos²θ + b²sin²θ)
 * over height 2√(a²sin²θ + b²cos²θ)).
 */
function widthOverHeight(r, angle) {
  const t = angle * Math.PI / 180, s2 = Math.sin(t) ** 2, c2 = Math.cos(t) ** 2;
  return Math.sqrt(r * r * c2 + s2) / Math.sqrt(r * r * s2 + c2);
}

/** A notation of one shape on the 3-6-9 staff, 3 semitones a staff space, its Automatic ledgers. */
function on369(name) {
  const config = B.withShape(CNBConfig.createDefault(), name);
  config.staff = { semitonePattern: [3, 6, 9], midpoint: 12, semitonesPerStaffSpace: 3 };
  config.ledgers = { templates: CNBStaffRuleEditor.automaticTemplates([3, 6, 9]), proximityRule: true };
  config.noteheadRules = [{ name: "Default", priority: 0,
    match: { pitchClasses: "all", durations: "all", keys: "all" },
    apply: { shape: name, hollow: false, color: null, offKeyMark: false } }];
  return config;
}

/**
 * Every card's stem on a grid, in staff spaces: its direction, its centre's
 * x from the card's centre, its width and its ends from the middle line;
 * the head's half width likewise.
 */
function previewStems(config, duration) {
  const grid = CNBGrid.create(config, { minSemi: -4, maxSemi: 28 });
  const ss = grid.pxPerSemi * config.staff.semitonesPerStaffSpace;
  const middleY = grid.semiToY(config.staff.midpoint);
  return [...Array(12).keys()].map(pc => withDomStub(container => {
    const [, svg] = CNBCard.render(container, grid, config, { pc, duration }).children;
    const stem = svg.children.find(c => c.tag === "line");
    const [y1, y2] = ["y1", "y2"].map(k => (middleY - Number(stem.getAttribute(k))) / ss);
    return { direction: y2 > y1 ? 1 : -1, width: Number(stem.getAttribute("stroke-width")) / ss,
      x: (Number(stem.getAttribute("x1")) - Number(svg.getAttribute("width")) / 2) / ss,
      bottom: Math.min(y1, y2), top: Math.max(y1, y2) };
  }));
}

/** A shape's half width at its own size, in staff spaces of `sps` semitones. */
const halfWidth = (shape, sps) => shape.naturalWidth / 2 * shape.semitoneHeight / shape.naturalHeight / sps;

/** Twice the signed area of a subpath's end points: its winding's sign. */
function winding(d) {
  const v = [...d.matchAll(/[MLC]([^MLCZ]*)/g)].map(m => m[1].trim().split(/\s+/).map(Number).slice(-2));
  return v.reduce((s, [x, y], i) => { const [x2, y2] = v[(i + 1) % v.length]; return s + x * y2 - x2 * y; }, 0);
}

export const tests = [

  { name: "NAMES: the four built-in shapes, the default oval first", fn: () => {
      deepEq(B.NAMES, ["crotchet-minim", "ellipse-45deg", "kite-up", "kite-down"], "names");
    }},

  { name: "OVALS: the ten ovals of session 84, each with its angle and stems, not among NAMES", fn: () => {
      deepEq(B.OVALS, OVALS.map(([name, angle, side]) => ({ name, angle, stems: side ? "sides" : "middle" })), "ovals");
      for (const { name } of B.OVALS) assert(!B.NAMES.includes(name), `${name}: not among NAMES`);
    }},

  { name: "get: each oval of session 84 is its SVG (cnb/assets/shapes/ovals/) as the importer reads it, named for its angle and stems", fn: () => {
      for (const [name, angle, side] of OVALS) {
        deepEq(B.get(name), importOval(name), name);
        eq(B.get(name).displayName, `Oval ${angle}°, stems ${side ? "on the sides" : "in the middle"}`, `${name}: display name`);
      }
    }},

  { name: "ovals: each turned its angle, 4 semitones tall, its width ÷ height the investigation's §2.2 for axes 1.42 : 1", fn: () => {
      for (const [name, angle] of OVALS) {
        const s = B.get(name);
        // The path starts at the end of the major axis (build-ovals.mjs).
        const [x0, y0] = s.svgPath.match(/^M (\S+) (\S+)/).slice(1).map(Number);
        near(Math.atan2(-y0, x0) * 180 / Math.PI, angle, `${name}: its major axis's angle`);
        eq(s.semitoneHeight, 4, `${name}: 4 semitones tall`);
        const box = CNBNotehead.box(s);
        assert(Math.abs((box.y[1] - box.y[0]) - 400) <= 0.002, `${name}: its path 400 units tall`);
        assert(Math.abs(s.naturalWidth / s.naturalHeight - widthOverHeight(1.42, angle)) <= 5e-4,
          `${name}: width ÷ height ${s.naturalWidth / s.naturalHeight}, §2.2 gives ${widthOverHeight(1.42, angle)}`);
      }
      // The investigation's table: 45° as wide as tall, 60° 0.84.
      near(B.get("ellipse-45deg-1p42").naturalWidth / 400, 1, "45°");
      assert(Math.abs(B.get("ellipse-60deg").naturalWidth / 400 - 0.84) < 0.005, "60°");
    }},

  { name: "ovals: a rule's height resizes each as it does any shape, in its proportions, and exports as a sized variant", fn: () => {
      for (const [name] of OVALS) {
        const config = on369(name);
        const s = config.shapes[name];
        Object.assign(config.noteheadRules[0].apply, { heightSemis: 3, widthSemis: 3 * s.naturalWidth / s.naturalHeight });
        assert(CNBConfig.validate(config).valid, `${name}: valid`);
        const r = CNBConfig.resolveNotehead(config, 0, "crotchet", null);
        const m = CNBNotehead.measure(s, 10, r);
        near(m.pixelHeight, 30, `${name}: 3 semitones tall`);
        near(m.pixelWidth / m.pixelHeight, s.naturalWidth / s.naturalHeight, `${name}: its proportions`);
        assert(CNBLilypond.generate(config).includes(`cnb:register-path! '${name}-h3-w`), `${name}: a sized variant registered`);
      }
    }},

  { name: "ovals: on the 3-6-9 staff the preview draws the middle stems through the middle and the side stems' edges on the head's sides", fn: () => {
      for (const [name, , side] of OVALS) {
        const config = on369(name);
        const half = halfWidth(config.shapes[name], 3);
        for (const duration of ["crotchet", "minim"]) {
          const stems = previewStems(config, duration);
          assert(new Set(stems.map(s => s.direction)).size === 2, `${name} ${duration}: stems up and down`);
          for (const s of stems) {
            if (side) near(s.x + s.direction * s.width / 2, s.direction * half, `${name} ${duration}: the stem's outer edge on the side`);
            else near(s.x, 0, `${name} ${duration}: the stem through the middle`);
          }
        }
      }
    }},

  // Engine-backed (session 84): each oval's stems on the 3-6-9 staff, every
  // card's octave chord, crotchet and minim, up and down, engrave where the
  // preview draws them (direction, centre's x, width and ends, ±0.001 staff
  // spaces), and a side stem's outer edge on the head's side. Skips with the
  // reason logged without LilyPond or the engine.
  { name: "ovals (engine): each oval's stems on 3-6-9 engrave as the preview draws them, the side stems' edges on the head's sides", fn: async () => {
      const engine = findEngine();
      if (engine.skip) { console.log(`      (skipped: ${engine.skip})`); return; }
      const names = ["c", "cis", "d", "dis", "e", "f", "fis", "g", "gis", "a", "ais", "b"];
      const failures = [];
      for (const [name, , side] of OVALS) {
        const config = on369(name);
        const half = halfWidth(config.shapes[name], 3);
        const ly = CNBLilypond.generate(config);
        for (const [duration, token] of [["crotchet", "4"], ["minim", "2"]]) {
          const want = previewStems(config, duration);
          const { stems, error } = await measureStems(engine, ly, names.map(n => `<${n}' ${n}''>${token}`).join(" "));
          if (error || stems.length !== 12) { failures.push(`${name} ${duration}: ${error || `${stems.length} stems engraved`}`); continue; }
          stems.forEach((got, pc) => {
            const w = want[pc], label = `${name} ${duration} pc ${pc}`;
            if (got.direction !== w.direction) { failures.push(`${label}: direction ${got.direction}, preview ${w.direction}`); return; }
            for (const k of ["x", "width", "bottom", "top"]) {
              if (!(Math.abs(got[k] - w[k]) <= 1e-3)) failures.push(`${label} ${k}: engraved ${got[k]}, preview ${w[k]} (±0.001)`);
            }
            const edge = got.x + got.direction * got.width / 2;
            if (side && !(Math.abs(edge - got.direction * half) <= 1e-3)) {
              failures.push(`${label}: the engraved stem's outer edge ${edge}, the head's side ${got.direction * half} (±0.001)`);
            }
          });
        }
      }
      if (failures.length > 0) throw new Error(failures.slice(0, 30).join("\n    ") + (failures.length > 30 ? `\n    … ${failures.length} in all` : ""));
    }},

  { name: "get: each built-in shape equals its source", fn: () => {
      deepEq(B.get("crotchet-minim"), CNBConfig.createDefault().shapes["crotchet-minim"], "crotchet-minim");
      deepEq(B.get("ellipse-45deg"), fixture("oval-4-369-config.json").shapes["ellipse-45deg"], "ellipse-45deg");
      const kite = fixture("kite-4-369-config.json").shapes;
      deepEq(B.get("kite-up"), kite["kite-up"], "kite-up");
      deepEq(B.get("kite-down"), kite["kite-down"], "kite-down");
      eq(B.get("diamond"), null, "not a built-in shape");
    }},

  { name: "get: returns a copy", fn: () => {
      const a = B.get("kite-up");
      a.naturalHeight = 1;
      assert(B.get("kite-up").naturalHeight !== 1, "the built-in data is unchanged");
    }},

  { name: "withShape: adds a built-in shape once, leaving the input unchanged", fn: () => {
      const config = CNBConfig.createDefault();
      const added = B.withShape(config, "kite-up");
      deepEq(Object.keys(added.shapes), ["crotchet-minim", "kite-up"], "added");
      deepEq(added.shapes["kite-up"], B.get("kite-up"), "its data");
      deepEq(Object.keys(config.shapes), ["crotchet-minim"], "input unchanged");
      eq(B.withShape(added, "kite-up"), added, "a second add is a no-op");
    }},

  { name: "withShape: never overwrites a shape of that name, and ignores unknown names", fn: () => {
      const config = CNBConfig.createDefault();
      config.shapes["kite-up"] = { ...B.get("kite-up"), displayName: "Mine" };
      eq(B.withShape(config, "kite-up").shapes["kite-up"].displayName, "Mine", "kept");
      eq(B.withShape(config, "diamond"), config, "unknown name");
    }},

  { name: "get: the parallelogram, 2 semitones high and 4 wide, leaning right, solid, stemless, no ledgers (session 64, design §3.5)", fn: () => {
      const p = B.get("parallelogram");
      assert(p !== null, "a built-in shape by name");
      assert(!B.NAMES.includes("parallelogram"), "not among the noteheads' NAMES");
      const unit = p.naturalHeight / p.semitoneHeight;
      eq(p.semitoneHeight, 2, "2 semitones high");
      eq(p.naturalWidth / unit, 4, "4 semitones wide");
      eq(p.svgHollowPath, null, "solid");
      eq(p.anchors, null, "stemless");
      eq(p.ledgers, false, "no ledger lines");
      eq(p.lilypondPath, null, "the exporter converts its SVG path");
      const pts = [...p.svgPath.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number);
      const xs = pts.filter((_, i) => i % 2 === 0), ys = pts.filter((_, i) => i % 2 === 1);
      eq(Math.max(...xs) - Math.min(...xs), p.naturalWidth, "its path spans its width");
      eq(Math.max(...ys) - Math.min(...ys), p.naturalHeight, "and its height, centred on its origin");
      const at = y => xs.filter((_, i) => ys[i] === y);
      assert(Math.min(...at(-p.naturalHeight / 2)) > Math.min(...at(p.naturalHeight / 2)), "leaning right: its top starts right of its bottom");
    }},

  { name: "withShape: the parallelogram enters a config by name, and a key signature drawn with it exports (session 64)", fn: () => {
      const config = B.withShape(CNBConfig.createDefault(), "parallelogram");
      deepEq(config.shapes.parallelogram, B.get("parallelogram"), "added");
      config.keys.enabled = true;
      config.keys.keySignature.enabled = true;
      config.keys.keySignature.looks.all = { shape: "parallelogram" };
      assert(CNBConfig.validate(config).valid, `valid: ${CNBConfig.validate(config).errors}`);
      const ly = CNBLilypond.generate(config);
      assert(ly.includes("cnb:register-path! 'parallelogram"), "its path registered");
      assert(/\(\d+ \d+ symbol parallelogram #f black-000000\)/.test(ly), "its marks the symbol kind, with no ledgers");
    }},

  { name: "get: the conventional crotchet and semibreve are their SVGs as the importer reads them, by name, not among NAMES (session 75)", fn: () => {
      for (const [name, file] of [["conventional-crotchet", "crotchet-and-minim"], ["conventional-semibreve", "semibreve"]]) {
        const { shape } = importConventional(file);
        const builtin = B.get(name);
        assert(!B.NAMES.includes(name), `${name}: not among the noteheads' NAMES`);
        deepEq({ ...builtin, displayName: null }, { ...shape, displayName: null }, name);
      }
    }},

  { name: "get: the conventional breve is the semibreve's head with its two bars joined, each winding as the head does (session 75)", fn: () => {
      const { shape, doc } = importConventional("breve-with-bars-01");
      const breve = B.get("conventional-breve");
      assert(!B.NAMES.includes("conventional-breve"), "not among NAMES");
      const parts = breve.svgPath.split(/(?=M )/).map(s => s.trim());
      eq(parts.length, 3, "the head and two bars");
      eq(parts[0], shape.svgPath, "the head is the file's notehead");
      eq(breve.svgHollowPath, shape.svgHollowPath, "its hollow is the file's");
      const points = d => [...d.matchAll(/-?\d+(?:\.\d+)?/g)].map(Number)
        .reduce((ps, v, i, a) => (i % 2 ? ps : [...ps, `${a[i]},${a[i + 1]}`]), []).sort();
      for (const [i, id] of [[1, "breve-bar-left"], [2, "breve-bar-right"]]) {
        const bar = CNBSvgImporter.normalizePath(doc.getElementById(id).getAttribute("d"));
        deepEq([...new Set(points(parts[i]))], [...new Set(points(bar))], `${id}: the file's bar`);
        eq(Math.sign(winding(parts[i])), Math.sign(winding(parts[0])), `${id} winds as the head does, so they fill together`);
      }
      const box = CNBNotehead.box(breve);
      eq(breve.naturalWidth, Math.round((box.x[1] - box.x[0]) * 1e4) / 1e4, "its natural width is the bars' extent");
      eq(breve.lilypondPath, null, "the exporter converts its SVG path");
    }},

  { name: "conventional heads: each 2 semitones tall at its own size, the breve's bars taller than its head (session 75)", fn: () => {
      for (const name of ["conventional-crotchet", "conventional-semibreve", "conventional-breve"]) {
        const s = B.get(name);
        eq(s.semitoneHeight, 2, `${name}: 2 semitones`);
        eq(s.naturalHeight, 200, `${name}: its head's height`);
      }
      const head = CNBNotehead.box(B.get("conventional-semibreve"));
      eq(Math.round(head.y[1] - head.y[0]), 200, "the semibreve's ink is its height");
      const breve = CNBNotehead.box(B.get("conventional-breve"));
      assert(breve.y[1] - breve.y[0] > 250, "the breve's bars reach past its head");
    }},

  { name: "conventional crotchet: its stem anchors at its stem rects, the stem's centre at each rect's end (session 75)", fn: () => {
      const { doc } = importConventional("crotchet-and-minim");
      const rect = id => Object.fromEntries(["x", "y", "width", "height"].map(k => [k, Number(doc.getElementById(id).getAttribute(k))]));
      const up = rect("stem-up"), down = rect("stem-down");
      const a = B.get("conventional-crotchet").anchors;
      near(a.crotchetUp.x, up.x + up.width / 2, "up: the rect's centre across");
      near(a.crotchetUp.y, up.y + up.height, "up: the rect's lower end");
      near(a.crotchetDown.x, down.x + down.width / 2, "down: the rect's centre across");
      near(a.crotchetDown.y, down.y, "down: the rect's upper end");
      deepEq(a.minimUp, a.crotchetUp, "the minim's as the crotchet's");
      eq(B.get("conventional-semibreve").anchors, null, "the semibreve is stemless");
      eq(B.get("conventional-breve").anchors, null, "and so is the breve");
    }},

  { name: "withShape: the conventional heads enter a config by name and export (session 75)", fn: () => {
      let config = CNBConfig.createDefault();
      for (const name of ["conventional-crotchet", "conventional-semibreve", "conventional-breve"]) config = B.withShape(config, name);
      config.noteheadRules[0].apply.shape = "conventional-crotchet";
      config.noteheadRules.push({ name: "Breves", priority: 5,
        match: { pitchClasses: "all", durations: ["breve"], keys: "all" }, apply: { shape: "conventional-breve" } });
      assert(CNBConfig.validate(config).valid, `valid: ${CNBConfig.validate(config).errors}`);
      const ly = CNBLilypond.generate(config);
      assert(ly.includes("cnb:register-path! 'conventional-crotchet"), "the crotchet registered");
      assert(ly.includes("cnb:register-path! 'conventional-breve"), "the breve registered");
    }},

  { name: "withShape: an unused shape leaves the export unchanged", fn: () => {
      const config = CNBConfig.createDefault();
      const ly = (c) => CNBLilypond.generate(c).replace(/^%% Date: .*$/m, "%% Date: <NORMALIZED>");
      eq(ly(B.withShape(config, "ellipse-45deg")), ly(config), "default export");
    }},
];
