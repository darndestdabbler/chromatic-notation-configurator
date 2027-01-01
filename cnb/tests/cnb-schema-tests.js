/**
 * cnb-schema-tests.js — the published JSON Schemas (cnb/schemas/, session 116)
 *
 * The schemas say in JSON Schema what CNBConfig.validate says in code. These
 * tests hold the two together: the same property names, defaults and kinds,
 * and the same verdict on every config here and on a bad sample for each
 * rule. Uses ajv, a devDependency; the page loads neither ajv nor a schema.
 */
import { spawnSync } from "child_process";
import { mkdtempSync, readFileSync, readdirSync, rmSync } from "fs";
import { createRequire } from "module";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBConfigIO } from "../ui/config-io.js";
import { CONFIG_KEYS } from "../src/cnb-config-keys.js";

let Ajv;
try {
  Ajv = createRequire(import.meta.url)("ajv/dist/2020").default;
} catch {
  throw new Error("ajv not found. Run `npm install` at the repository root.");
}

const CNB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(CNB, "schemas", CNBConfig.VERSION);
const SITE = "https://configurator.darndestdabbler.org/";
const WHOLE = `${SITE}schemas/${CNBConfig.VERSION}/config.schema.json`;

const schemas = new Map(readdirSync(DIR).map(file => [file, JSON.parse(readFileSync(path.join(DIR, file), "utf8"))]));
const ajv = new Ajv({ strict: true, strictTypes: false, strictRequired: false, allErrors: true, schemas: [...schemas.values()] });

function assert(cond, msg) {
  if (!cond) throw new Error(msg || "Assertion failed");
}

function deepEq(a, b, msg) {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x !== y) throw new Error(`${msg || "deepEq"}: expected ${y}, got ${x}`);
}

// ─── Reading the schemas ─────────────────────────────────────────────────────

/** The schema a $ref in `file` names, and the file it is in. */
function resolve(schema, file) {
  while (schema.$ref) {
    const [target, pointer] = schema.$ref.split("#");
    if (target) file = target;
    schema = pointer.split("/").slice(1).reduce((s, key) => s[key], schemas.get(file));
  }
  return { schema, file };
}

/** The object, list or plain schema a value of this property is held to: a
 *  property that may also be a word or a list is the one that has parts. */
function shapeOf(schema, file) {
  const at = resolve(schema, file);
  const parts = (at.schema.anyOf || []).map(s => resolve(s, at.file)).find(s => s.schema.properties);
  return parts || at;
}

/** Every property of every schema file: [{ where, schema }]. */
function properties() {
  const out = [];
  const walk = (schema, where) => {
    if (schema === null || typeof schema !== "object") return;
    for (const [key, sub] of Object.entries(schema)) {
      if (key === "default" || key === "if" || key === "then" || key === "allOf") continue;
      if (key === "properties") {
        for (const [name, s] of Object.entries(sub)) out.push({ where: `${where}.${name}`, schema: s });
      }
      walk(sub, key === "properties" || key === "$defs" ? where : `${where}.${key}`);
    }
  };
  for (const [file, schema] of schemas) walk(schema, file);
  return out;
}

// ─── One answer ──────────────────────────────────────────────────────────────

const accepts = config => ajv.getSchema(WHOLE)(config);

/** The compiled schema of one part ("noteheads", "staff", …). */
export const partSchema = part => ajv.getSchema(WHOLE.replace("config.schema", `${part}.schema`));

/** What the code refuses a config for: its errors, and its unknown keys. */
function refusals(config) {
  const { errors, warnings } = CNBConfig.validate(config);
  return [...errors, ...warnings.filter(w => w.includes("is not a setting this version knows"))];
}

/** The config without what is as its default: what a person would write. */
function withoutDefaults(config, base, where = "") {
  return Object.fromEntries(Object.entries(config).flatMap(([key, value]) => {
    const at = where ? `${where}.${key}` : key;
    if (JSON.stringify(value) === JSON.stringify(base?.[key])) return [];
    const open = value === null || typeof value !== "object" || Array.isArray(value) ||
      !base?.[key] || at === "shapes" || at === "clef.glyphs";
    return [[key, open ? value : withoutDefaults(value, base[key], at)]];
  }));
}

/** Every config in the repository: [name, its JSON]. */
export function everyConfig() {
  const root = path.resolve(CNB, "..");
  const inDir = (dir, match) => readdirSync(path.join(root, dir)).filter(f => match.test(f)).map(f => `${dir}/${f}`);
  return [
    ...inDir("cnb/fixtures", /-config\.json$/),
    ...inDir("cnb/assets/examples/gallery", /\.json$/),
    "cnb/fixtures/hostile/shared-config.json",
    "docs/playbook/tutorial/downloads/tutorial.json",
    "docs/planning/oval-4-48/oval-4-48.cnb.json",
  ].map(f => [f, JSON.parse(readFileSync(path.join(root, f), "utf8"))]);
}

const PATH = "M 0 -10 L 10 10 L -10 10 Z", LY = "'((moveto 0 1) (lineto 1 0) (closepath))";

/** A valid config with every property there is. */
export function fullConfig() {
  const c = CNBConfig.createDefault();
  const points = () => ({ crotchetUp: { x: 1, y: 2 }, crotchetDown: { x: -1, y: -2 }, minimUp: { x: 1, y: 2 }, minimDown: { x: -1, y: -2 } });
  c.$schema = WHOLE;
  c.shapes = { dot: {
    displayName: "Dot", svgPath: PATH, svgHollowPath: PATH, naturalHeight: 20, naturalWidth: 20, semitoneHeight: 2,
    anchors: points(), anchorsPlace: "middle", otherAnchors: points(), lilypondPath: LY, lilypondHollowPath: LY,
    lilypondAnchors: points(), lilypondOtherAnchors: points(), reference: { x: 0, y: 1 }, ledgers: false } };
  c.pitchAxis = { enabled: true, kind: "pitch-class-map-v1", octaveStride: 12, axisUnitsPerStaffSpace: 4,
    pitchClasses: [...Array(12).keys()].map(pc => ({ pc, position: pc })) };
  Object.assign(c.ledgers, { beyondStaff: "octave-pattern", reveal: "line", floating: "wait", gapLedgersHold: false,
    lineStyle: { thickness: 0.1, color: "#000000", length: 2, join: true } });
  c.noteheadRules = [
    { name: "All", priority: 0, match: { pitchClasses: "all", durations: "all", keys: "all" }, apply: { shape: "dot" } },
    { name: "Some", priority: 1, match: { pitchClasses: [0], durations: ["minim"], keys: ["G"] },
      apply: { shape: "dot", hollow: true, color: "#112233", offKeyMark: false, heightSemis: 2, widthSemis: 2, xOffsetStaffSpaces: 1 } }];
  c.durations.breveStyle = "tied";
  const look = { shape: "dot", hollow: true, color: "#112233", offset: { x: 1, y: 1 },
    added: [{ shape: "dot", heightSemis: 1, widthSemis: 1, offset: { x: 0, y: 1 } }] };
  const clone = CNBConfig.clone;
  c.keys.definitions = [{ name: "G", pitchClasses: [7, 9, 11, 0, 2, 4, 6], tonicPc: 7 }];
  Object.assign(c.keys.keySignature, { alternate: clone(look),
    looks: Object.fromEntries(["all", "natural", "flat", "sharp", "line", "space"]
      .map(k => [k, { ...clone(look), heightSemis: 1, widthSemis: 1 }])) });
  c.keys.keySignature.looks.spelled = { "C♯": { sign: "sharp" }, D: clone(look) };
  c.clef = { enabled: true, active: "drawn", gutter: { paddingH: 1 }, glyphs: {
    drawn: { displayName: "Drawn", kind: "glyph", svgPath: PATH, naturalHeight: 20, naturalWidth: 20, semitoneHeight: 9,
      staffSpaceUnits: 5, viewBoxMinX: -10, viewBoxMinY: -10, reference: { x: 0, y: 0 }, lilypondPath: LY, anchorSemi: 7, color: "#112233" },
    automatic: { svgPath: PATH, naturalHeight: 20, naturalWidth: 20, semitoneHeight: null, staffSpaceUnits: 5, anchorSemi: 7 },
    letter: { kind: "text", text: "5", textHeightSemis: 4, fontFamily: "Oswald", color: "#112233", anchorSemi: 12 },
    fifty: { kind: "dozenal", semitoneHeight: null } } };
  Object.assign(c.timeSignature, { sizeSemis: 10, anchorSemi: 4 });
  c.engine.collisionSemis = 3;
  Object.assign(c.meta, { created: "2027-01-01T00:00:00Z", modified: "2027-01-01T00:00:00Z", reproductionStudy: true,
    systemName: "A", systemCreator: "B", systemYear: 1900, sourceUrl: "https://example.org" });
  return c;
}

/** Every place in a config, as the keys that lead there. */
function places(value, at = []) {
  if (value === null || typeof value !== "object") return [];
  return Object.keys(value).flatMap(key => [[...at, key], ...places(value[key], [...at, key])]);
}

/** A copy of the full config with one place set to a value, or removed (undefined). */
export function changed(at, value) {
  const config = fullConfig();
  const parent = at.slice(0, -1).reduce((v, key) => v[key], config);
  if (value !== undefined) parent[at.at(-1)] = value;
  else if (Array.isArray(parent)) parent.splice(at.at(-1), 1);
  else delete parent[at.at(-1)];
  return config;
}

/** For each rule on a value of the right kind, a place in the full config and a value the rule refuses. */
export const BAD_SAMPLES = [
  ["shapes.dot.naturalHeight", 0], ["shapes.dot.naturalWidth", 0], ["shapes.dot.semitoneHeight", 0],
  ["shapes.dot.anchorsPlace", null], ["shapes.dot.anchorsPlace", "top"],
  ["shapes.dot.otherAnchors", { crotchetUp: { x: 0, y: 0 } }], ["shapes.dot.lilypondPath", "(moveto 0)"],
  ["shapes.dot.lilypondHollowPath", "'((moveto 0 1) (arc 1 2))"], ["shapes.4-8", fullConfig().shapes.dot],
  ["noteheadRules.1.match.pitchClasses", [12]], ["noteheadRules.1.apply.color", "#12345"],
  ["noteheadRules.1.apply.heightSemis", 0], ["noteheadRules.1.apply.widthSemis", 0],
  ["durations.representationMode", "repeated"], ["durations.repeatOverlap", 1], ["durations.breveStyle", "quad"],
  ["staff.semitonePattern", [4]], ["ledgers.beyondStaff", "octave-groups"], ["ledgers.reveal", "all"],
  ["ledgers.floating", "hold"], ["ledgers.lineStyle", "dashed"], ["ledgers.lineStyle.thickness", 0],
  ["ledgers.lineStyle.length", 0], ["ledgers.lineStyle.color", "black"], ["ledgers.templates.0.triggerMode", "always"],
  ["pitchAxis.kind", "v2"], ["pitchAxis.octaveStride", 0], ["pitchAxis.axisUnitsPerStaffSpace", 0],
  ["pitchAxis.pitchClasses", []], ["pitchAxis.pitchClasses.3.pc", 12],
  ["keys.definitions.0.pitchClasses", []], ["keys.definitions.0.pitchClasses", [12]], ["keys.definitions.0.tonicPc", 12],
  ["keys.keySignature.notes", "some"], ["keys.keySignature.stacking", "spiral"], ["keys.keySignature.heights", "top"],
  ["keys.keySignature.columns", "left"], ["keys.keySignature.placement.rule", "other"],
  ["keys.keySignature.placement.tonicOctave", 0.5], ["keys.keySignature.placement.position", "top"],
  ["keys.keySignature.separator.color", "gold"], ["keys.keySignature.separator.thicknessPct", -1],
  ["keys.keySignature.separator.extentSemis", 0], ["keys.keySignature.signs.heightSemis", 0],
  ["keys.keySignature.looks.all.sign", "sharp"], ["keys.keySignature.looks.spelled.C♯.sign", "natural"],
  ["keys.keySignature.looks.all.added", [{ shape: "dot" }, { shape: "dot" }, { shape: "dot" }]],
  ["keys.keySignature.looks.spelled.H", {}], ["keys.keySignature.alternate.heightSemis", 2],
  ["clef.active", null], ["clef.gutter.paddingH", -1], ["clef.glyphs.drawn.kind", "picture"],
  ["clef.glyphs.drawn.naturalHeight", 0], ["clef.glyphs.drawn.color", "red"], ["clef.glyphs.drawn.lilypondPath", "nothing"],
  ["clef.glyphs.automatic.staffSpaceUnits", 0], ["clef.glyphs.letter.text", ""], ["clef.glyphs.letter.textHeightSemis", 0],
  ["clef.glyphs.fifty.semitoneHeight", 0],
  ["timeSignature.sizeSemis", 0], ["timeSignature.anchor", "center"],
  ["engine.lilypondVersion", "2.24"], ["engine.falseHollowColor", "white"], ["engine.defaultMagnify", "7/0"],
  ["engine.defaultMagnify", 0], ["engine.collisionSemis", 0], ["meta.fileSuffix", "Mine"],
];

/**
 * What only the code can say, by part, in the words of that part's
 * description: [the words, a sample, the error it draws].
 */
export const ONLY_CODE = {
  noteheads: [
    ["a rule's shape is one of the config's shapes",
      c => { c.noteheadRules[1].apply.shape = "blob"; }, /^Rule .* references unknown shape/],
    ["a rule that sets both a shape and hollow names a shape that has a hollow path",
      c => { c.shapes.dot.svgHollowPath = null; c.keys.keySignature.looks = {}; c.keys.keySignature.alternate = {}; }, /^Rule .* which has no svgHollowPath$/],
    ["the rules together cover all twelve pitch classes",
      c => { c.noteheadRules[0].match.pitchClasses = [0, 1]; }, /is not covered by any notehead rule$/],
    ["no two shapes' names become the same LilyPond name",
      c => { c.shapes.Dot = c.shapes.dot; }, /both export as LilyPond name/],
  ],
  staff: [
    ["the pitch axis names each of the twelve pitch classes once",
      c => { c.pitchAxis.pitchClasses[1].pc = 0; }, /^pitchAxis.pitchClasses has more than one entry for pc/],
    ["the pitch axis's places never go down as the pitch goes up, from B to the next C included",
      c => { c.pitchAxis.octaveStride = 7; }, /^pitchAxis map (is not globally non-decreasing|breaks monotonicity)/],
  ],
  clef: [
    ["a shown clef's \"active\" is one of the clefs in \"glyphs\"",
      c => { c.clef.active = "none"; }, /^clef.active references unknown clef glyph/],
  ],
  "key-signature": [
    ["every shape a look names is one of the config's shapes",
      c => { c.keys.keySignature.looks.all.shape = "blob"; }, /^keys.keySignature\..* references unknown shape/],
    ["a look that sets both a shape and hollow names a shape that has a hollow path",
      c => { c.shapes.dot.svgHollowPath = null; c.noteheadRules.pop(); }, /^keys.keySignature\..* which has no svgHollowPath$/],
  ],
  engine: [],
};

/** Fails unless the schema and the code say the same, but for ONLY_CODE. */
function oneAnswer(config, what) {
  // The schema lets any setting be left out, for its default; the code reads
  // a config with its defaults filled in, and wants its staff's lines there.
  const refused = refusals(config)
    .filter(r => config.staff?.semitonePattern !== undefined || !r.startsWith("Staff pattern must have at least 2"));
  const only = Object.values(ONLY_CODE).flat().map(([, , error]) => error);
  const inSchema = refused.filter(r => !only.some(error => error.test(r)));
  const errors = accepts(config) ? [] : ajv.getSchema(WHOLE).errors.map(e => `${e.instancePath} ${e.message}`);
  if (errors.length ? refused.length === 0 : inSchema.length > 0) {
    return [`${what}: the schema ${errors.length ? `refuses it (${errors[0]}) and the code does not` : `takes it and the code does not (${inSchema[0]})`}`];
  }
  return [];
}

// ─── Tests ───────────────────────────────────────────────────────────────────

export const tests = [

  { name: "schemas: the whole config and its five parts, each $id its address on the site, under the config's version", fn: () => {
    deepEq([...schemas.keys()].sort(), ["clef", "config", "engine", "key-signature", "noteheads", "staff"].map(n => `${n}.schema.json`), "the files");
    for (const [file, schema] of schemas) {
      deepEq(schema.$id, `${SITE}schemas/${CNBConfig.VERSION}/${file}`, file);
      deepEq(schema.$schema, "https://json-schema.org/draft/2020-12/schema", `${file}'s dialect`);
      assert(schema.title && schema.description, `${file} says what it describes`);
      ajv.getSchema(schema.$id);   // throws when it does not compile
    }
  }},

  { name: "schemas: every property has a description that says what leaving it out means; every object refuses a property it does not name", fn: () => {
    const all = properties();
    assert(all.length > 200, `${all.length} properties read`);
    for (const { where, schema } of all) {
      assert(typeof schema.description === "string" && schema.description.length > 2, `${where} has no description`);
      const { schema: target } = resolve(schema, where.split(".schema.json")[0] + ".schema.json");
      if ("default" in schema) {
        assert(schema.description.endsWith(`Default: ${JSON.stringify(schema.default)}.`), `${where}: the description states the default`);
      } else if (!target.properties && !target.anyOf?.some(s => s.$ref)) {
        assert(/Left out|left out|Required|Default:/.test(schema.description) || target.additionalProperties,
          `${where}: what leaving it out means is not said`);
      }
    }
    const walk = (s, where) => {
      if (s === null || typeof s !== "object") return;
      if (s.properties && s.type) assert("additionalProperties" in s, `${where} takes a property it does not name`);
      for (const [k, v] of Object.entries(s)) walk(v, `${where}.${k}`);
    };
    for (const [file, schema] of schemas) walk(schema, file);
  }},

  { name: "schemas: each default is createDefault's, and every plain value createDefault has is stated", fn: () => {
    let stated = 0;
    const walk = (property, file, value, where) => {
      const { schema, file: at } = shapeOf(property, file);
      const plain = value === null || typeof value !== "object" || (Array.isArray(value) && value.every(v => typeof v !== "object"));
      const leaf = property.$ref && !("default" in property) ? schema : property;
      if (plain || Object.keys(value).length === 0) {
        deepEq(leaf.default, value, `${where}'s default`);
        stated++;
      } else if (!Array.isArray(value) && schema.properties) {
        for (const key of Object.keys(value)) {
          assert(schema.properties[key], `${where}.${key} is not in the schema`);
          walk(schema.properties[key], at, value[key], `${where}.${key}`);
        }
      }
    };
    walk(schemas.get("config.schema.json"), "config.schema.json", CNBConfig.createDefault(), "config");
    assert(stated > 60, `${stated} defaults compared`);
  }},

  { name: "schemas: the property names are the validator's (cnb-config-keys.js), at every depth", fn: () => {
    const walk = (node, property, file, where) => {
      if (typeof node === "string") return;
      const { schema, file: at } = shapeOf(property, file);
      if (node.type === "object") {
        deepEq(Object.keys(schema.properties).sort(), Object.keys(node.keys).sort(), `${where}'s properties`);
        for (const key of Object.keys(node.keys)) walk(node.keys[key], schema.properties[key], at, `${where}.${key}`);
      } else if (node.type === "map") {
        walk(node.each, schema.additionalProperties, at, `${where}.*`);
      } else {
        walk(node.item, schema.items, at, `${where}[]`);
      }
    };
    walk(CONFIG_KEYS, schemas.get("config.schema.json"), "config.schema.json", "config");
  }},

  { name: "schemas: the default config, and a config of nothing but $schema, are valid; a part takes its own sections and no other's", fn: () => {
    const whole = ajv.getSchema(WHOLE);
    const config = CNBConfig.createDefault();
    assert(whole(config), JSON.stringify(whole.errors));
    assert(whole({ $schema: WHOLE }), JSON.stringify(whole.errors));
    const staff = ajv.getSchema(WHOLE.replace("config.schema", "staff.schema"));
    assert(staff({ staff: config.staff, ledgers: config.ledgers }), JSON.stringify(staff.errors));
    assert(!staff({ staff: config.staff, clef: config.clef }), "a clef is not the staff's");
  }},

  { name: "one answer: every config here, as saved, with its defaults left out, and as the page loads it", fn: () => {
    const configs = everyConfig();
    assert(configs.length >= 30, `${configs.length} configs`);
    for (const [name, saved] of configs) {
      // Saved by an older version: refused by both until it is loaded.
      const isOlder = path.basename(name) === "sized-config.json";
      // A file from elsewhere, with a key of its own: refused by both, always.
      if (path.basename(name) === "shared-config.json") {
        for (const c of [saved, CNBConfigIO.loadFromText(JSON.stringify(saved)).config]) {
          assert(!accepts(c) && refusals(c).some(r => r.startsWith("_comment is not a setting")), `${name} is refused by both`);
        }
        continue;
      }
      const { config } = CNBConfigIO.loadFromText(JSON.stringify(saved));
      const short = withoutDefaults(config, CNBConfig.createDefault());
      if (!isOlder) assert(accepts(saved), `${name} as saved: ${JSON.stringify(ajv.getSchema(WHOLE).errors?.[0])}`);
      else assert(!accepts(saved) && CNBConfig.validate(saved).warnings.some(w => w.includes("not a setting")), `${name} as saved is refused`);
      deepEq(oneAnswer(saved, name), [], "as saved");
      assert(accepts(short), `${name} without its defaults: ${JSON.stringify(ajv.getSchema(WHOLE).errors?.[0])}`);
      const again = CNBConfigIO.loadFromText(JSON.stringify(short)).config;
      for (const c of [config, again]) {
        deepEq(refusals(c), [], `${name} loaded, by the code`);
        assert(accepts(c), `${name} loaded: ${JSON.stringify(ajv.getSchema(WHOLE).errors?.[0])}`);
      }
    }
  }},

  { name: "one answer: a config with every property, then each of them left out, misspelled and given each wrong kind of value", fn: () => {
    const full = fullConfig();
    deepEq(refusals(full), [], "the full config, by the code");
    assert(accepts(full), JSON.stringify(ajv.getSchema(WHOLE).errors));
    const differ = [];
    let refused = 0, samples = 0;
    for (const at of places(full)) {
      for (const value of [undefined, null, true, "word", "", -1, 2.5, 400, [], ["word"], {}, { word: 1 }]) {
        const config = changed(at, value);
        samples++;
        if (!accepts(config)) refused++;
        differ.push(...oneAnswer(config, `${at.join(".")} ${value === undefined ? "left out" : `= ${JSON.stringify(value)}`}`));
      }
      // A name of the designer's own, or an entry's number, cannot be misspelled.
      if (/^(shapes|clef\.glyphs)\.[^.]+$|\.\d+$/.test(at.join("."))) continue;
      const config = changed(at, undefined);
      at.slice(0, -1).reduce((v, key) => v[key], config)[`${at.at(-1)}x`] = 1;
      if (accepts(config) || refusals(config).length === 0) differ.push(`${at.join(".")}x is taken`);
    }
    assert(samples > 3000 && refused > 2000, `${refused} of ${samples} refused`);
    assert(differ.length === 0, `${differ.length} differ: ${differ.slice(0, 40).join("\n      ")}`);
  }},

  { name: "one answer: a bad sample for each rule on a value of the right kind is refused by both", fn: () => {
    for (const [at, value] of BAD_SAMPLES) {
      const config = changed(at.split("."), value);
      assert(refusals(config).length > 0, `the code takes ${at} = ${JSON.stringify(value)}`);
      assert(!accepts(config), `the schema takes ${at} = ${JSON.stringify(value)}`);
    }
  }},

  { name: "one answer: what only the code can say is what each part's description lists, and a sample of each is refused by the code alone", fn: () => {
    for (const [part, rules] of Object.entries(ONLY_CODE)) {
      const { description } = schemas.get(`${part}.schema.json`);
      const listed = description.match(/Only the Configurator checks, and this schema cannot: (.*)\.$/)?.[1].split("; ") || [];
      deepEq(listed, rules.map(([words]) => words), `${part}'s description`);
      for (const [words, spoil, error] of rules) {
        const config = fullConfig();
        spoil(config);
        assert(accepts(config), `${words}: the schema says it too`);
        const refused = refusals(config);
        assert(refused.length > 0 && refused.every(r => error.test(r)), `${words}: ${JSON.stringify(refused)}`);
      }
    }
  }},

  { name: "the site: assembled as the workflow does, each schema is where its $id says, and the schemas' page lists each with an example its gallery config holds", fn: () => {
    const workflow = readFileSync(path.join(CNB, "..", ".github", "workflows", "pages.yml"), "utf8");
    assert(workflow.includes("node cnb/site/assemble-site.mjs _site"), "the workflow assembles the site with the script");
    const site = mkdtempSync(path.join(os.tmpdir(), "cnb-schema-site-"));
    try {
      const run = spawnSync(process.execPath, [path.join(CNB, "site", "assemble-site.mjs"), site], { timeout: 60000, encoding: "utf8" });
      assert(run.status === 0, run.stderr);
      for (const [file, schema] of schemas) {
        const served = JSON.parse(readFileSync(path.join(site, new URL(schema.$id).pathname), "utf8"));
        deepEq(served, schema, `${file} at its $id`);
      }
      const html = readFileSync(path.join(site, "schemas", "index.html"), "utf8");
      const sections = [...html.matchAll(/<section id="(.*?)">([^]*?)<\/section>/g)].map(([, id, body]) => ({ id, body }));
      deepEq(sections.map(s => `${s.id}.schema.json`).sort(), [...schemas.keys()].sort(), "a section for each schema");
      for (const { id, body } of sections) {
        const schema = schemas.get(`${id}.schema.json`);
        assert(body.includes(`<h2><a href="${CNBConfig.VERSION}/${id}.schema.json">${schema.title}</a></h2>`), `${id}: its title, a link to it`);
        const example = body.match(/<pre>([^]*?)<\/pre>/);
        if (!example) { deepEq(id, "engine", "the one without an example"); continue; }
        const shown = JSON.parse(example[1]);
        const validate = ajv.getSchema(schema.$id);
        assert(validate(shown), `${id}'s example: ${JSON.stringify(validate.errors)}`);
        const [, link] = body.match(/href="\.\.\/(assets\/examples\/gallery\/.*?)"/);
        const config = JSON.parse(readFileSync(path.join(site, link), "utf8"));
        const held = (part, whole, where) => {
          if (part === null || typeof part !== "object" || Array.isArray(part)) return deepEq(part, whole, `${id}'s example, ${where}`);
          for (const key of Object.keys(part)) held(part[key], whole?.[key], `${where}.${key}`);
        };
        held(shown, config, link);
      }
      const gallery = readdirSync(path.join(site, "assets", "examples", "gallery")).filter(f => f.endsWith(".json"));
      assert(gallery.every(f => !JSON.parse(readFileSync(path.join(site, "assets", "examples", "gallery", f), "utf8")).engine),
        "no gallery config has an engine section, as the page says");
    } finally {
      rmSync(site, { recursive: true, force: true });
    }
  }},
];
