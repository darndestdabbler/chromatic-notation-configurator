/**
 * cnb-config-keys.js — the config's known keys and the kind of each value
 * (session 116)
 *
 * CNBConfig.validate reads this table to warn of a key it does not know and
 * to refuse a value of the wrong kind. The published JSON Schemas
 * (cnb/schemas/) say the same and more; the page reads no schema, so the
 * names are here too, and cnb-schema-tests.js holds the two to each other.
 * A setting added to the config is added here and in its schema.
 *
 * A node of the table is one of:
 *   "number", "string|null", …  the kinds a value may have (KINDS below), or
 *                               the words, in their quotes ("any": another
 *                               check in validate reads it, in its own words)
 *   object({ key: node })       an object with these keys and no others
 *   map(node)                   an object whose keys are the designer's names
 *   list(node)                  an array of these
 * object() takes the other kinds the value may have as its second argument,
 * and the keys it must have as its third.
 *
 * Dependencies: none
 */

const object = (keys, or = "", required = []) => ({ type: "object", keys, or, required });
const map = each => ({ type: "map", each, or: "" });
const list = item => ({ type: "list", item, or: "" });

/** The 21 spelled notes: each letter flat, natural and sharp, C♭ to B♯. */
export const SPELLED_NOTES = [..."CDEFGAB"].flatMap(letter => [`${letter}♭`, letter, `${letter}♯`]);

const point = or => object({ x: "any", y: "any" }, or);
const stemPoint = object({ x: "number", y: "number" }, "null", ["x", "y"]);
const anchors = object({
  crotchetUp: stemPoint, crotchetDown: stemPoint, minimUp: stemPoint, minimDown: stemPoint,
}, "null");

const shape = object({
  displayName: "string",
  svgPath: "text",
  svgHollowPath: "string|null",
  naturalHeight: "positive",
  naturalWidth: "positive",
  semitoneHeight: "positive",
  anchors,
  anchorsPlace: "any",
  otherAnchors: anchors,
  lilypondPath: "string|null",
  lilypondHollowPath: "string|null",
  lilypondAnchors: anchors,
  lilypondOtherAnchors: anchors,
  reference: point("any"),
  ledgers: "any",
}, "", ["svgPath", "naturalHeight", "naturalWidth", "semitoneHeight"]);

const clefDefinition = object({
  displayName: "string",
  kind: "any",
  svgPath: "string",
  naturalHeight: "number",
  naturalWidth: "number",
  semitoneHeight: "number|null",
  staffSpaceUnits: "number",
  viewBoxMinX: "number",
  viewBoxMinY: "number",
  reference: point("any"),
  lilypondPath: "string|null",
  anchorSemi: "number",
  color: "hex",
  text: "string",
  textHeightSemis: "number",
  fontFamily: "string",
}, "any");

const placed = { offset: point("any") };
const added = object({ shape: "any", heightSemis: "any", widthSemis: "any", ...placed }, "any");
const everyLook = { shape: "any", sign: "any", hollow: "any", color: "any", ...placed, added: { ...list(added), or: "any" } };
const look = object({ ...everyLook, heightSemis: "any", widthSemis: "any" }, "any");

export const CONFIG_KEYS = object({
  $schema: "string",
  version: "string",

  shapes: map(shape),

  staff: object({
    semitonePattern: "any",
    midpoint: "number",
    semitonesPerStaffSpace: "number",
  }),

  pitchAxis: object({
    enabled: "boolean",
    kind: "any",
    octaveStride: "any",
    axisUnitsPerStaffSpace: "any",
    pitchClasses: { ...list(object({ pc: "any", position: "any" }, "any")), or: "any" },
  }),

  ledgers: object({
    templates: list(object({ semiWithinOctave: "number", triggerPCs: list("number"), triggerMode: '"override"|"proximity"' },
      "", ["semiWithinOctave", "triggerPCs", "triggerMode"])),
    proximityRule: "boolean",
    beyondStaff: "any",
    reveal: "any",
    floating: "any",
    gapLedgersHold: "any",
    lineStyle: object({ thickness: "any", color: "any", length: "any", join: "any" }, "any"),
  }),

  noteheadRules: list(object({
    name: "string",
    priority: "number",
    match: object({
      pitchClasses: { ...list("pc"), or: '"all"' },
      durations: { ...list("string"), or: '"all"' },
      keys: { ...list("string"), or: '"all"' },
    }),
    apply: object({
      shape: "any",
      hollow: "boolean",
      color: "any",
      offKeyMark: "boolean|string",
      heightSemis: "any",
      widthSemis: "any",
      xOffsetStaffSpaces: "number",
    }),
  }, "", ["match"])),

  display: object({
    pxPerSemi: "number",
    label: object({
      fontFamily: "string",
      fontSize: "number",
      fontWeight: "number",
      color: "string",
      marginTop: "number",
      marginBottom: "number",
      padding: "number",
      sharpStyle: object({ fontSize: "number", raise: "number" }),
    }),
    column: object({ paddingH: "number" }),
    card: object({ background: "string", borderRadius: "number", shadow: "string" }),
    debugGrid: "boolean",
  }),

  durations: object({
    definitions: list(object({
      name: "text",
      displayName: "string",
      lilypondDuration: "number",
      defaultShape: "string",
      defaultHollow: "boolean",
      hasStem: "boolean",
    }, "", ["name", "lilypondDuration"])),
    representationMode: '"shape"|"repeat"',
    repeatOverlap: "any",
    breveStyle: "any",
  }),

  keys: object({
    enabled: "boolean",
    definitions: { ...list(object({ name: "any", pitchClasses: "any", tonicPc: "any" }, "any")), or: "any" },
    offKeyMark: object({}),
    keySignature: object({
      enabled: "boolean",
      notes: "any",
      upperTonic: "any",
      looks: object({
        all: look, natural: look, flat: look, sharp: look, line: look, space: look,
        spelled: object(Object.fromEntries(SPELLED_NOTES.map(note => [note, look])), "any"),
      }, "any"),
      columnGap: "any",
      stacking: "any",
      heights: "any",
      window: object({ sharp: "any", flat: "any" }, "any"),
      alternate: object(everyLook, "any"),
      columns: "any",
      placement: object({ rule: "any", tonicOctave: "any", position: "any" }, "any"),
      separator: object({
        enabled: "boolean", color: "any", thicknessPct: "any", extentSemis: "any", shareThickness: "any",
      }, "any"),
      signs: object({ heightSemis: "any" }, "any"),
    }),
  }),

  clef: object({
    enabled: "boolean",
    active: "string|null",
    glyphs: { ...map(clefDefinition), or: "any" },
    gutter: object({ paddingH: "any" }, "any"),
  }),

  timeSignature: object({ sizeSemis: "any", anchor: "any", anchorSemi: "any" }),

  engine: object({
    lilypondVersion: "any",
    falseHollow: "boolean",
    falseHollowColor: "any",
    defaultMagnify: "any",
    indent: "any",
    collisionThreshold: "any",
    collisionSemis: "any",
  }),

  meta: object({
    configName: "string",
    fileSuffix: "string",
    notationLabel: "string",
    notationFootnote: "string",
    author: "string",
    description: "string",
    created: "string|null",
    modified: "string|null",
    // The gallery's reproduction studies name the system they reproduce.
    reproductionStudy: "boolean",
    systemName: "string",
    systemCreator: "string",
    systemYear: "number",
    sourceUrl: "string",
  }),
});

/**
 * The settings earlier versions saved and no longer read, by section: a
 * config that carries them loads without them (CNBConfigIO.mergeLoaded).
 * palette and keys.keySignature.style are converted instead.
 */
export const RETIRED_KEYS = [
  ["staff", ["lineDefaults", "lineOverrides"]],                            // session 34
  ["ledgers", ["lineDefaults", "lineOverrides"]],                          // session 34
  ["display", ["stemThicknessPct", "stemExtension"]],                      // session 34
  ["durations", ["repeatCounts"]],                                         // session 34
  ["keys.keySignature", ["gutter", "dot", "tonicOctave"]],                 // session 34, set 010
  ["engine", ["stemThickness", "useAccessibleColors", "multinotePadding",  // sessions 34, 37, 58
    "stemsBehindHeads"]],                                                  // session 105
];

const KINDS = {
  any: [() => true],
  null: [v => v === null, "null"],
  boolean: [v => typeof v === "boolean", "true or false"],
  string: [v => typeof v === "string", "a string"],
  text: [v => typeof v === "string" && v.length > 0, "a string that is not empty"],
  hex: [v => typeof v === "string" && /^#[0-9A-Fa-f]{6}$/.test(v), "a #RRGGBB hex"],
  number: [Number.isFinite, "a finite number"],
  positive: [v => Number.isFinite(v) && v > 0, "a finite number above 0"],
  pc: [v => Number.isInteger(v) && v >= 0 && v <= 11, "an integer 0–11"],
};
const kind = name => KINDS[name] || [v => v === JSON.parse(name), name];

/**
 * The values of a config that are not of the kind the table gives, and the
 * keys it must have and lacks, at any depth: [{ message, breaks }]. breaks
 * when it is an object or an array that is wrong, or wanted: nothing that
 * reads the config can then be relied on to.
 */
export function wrongKinds(value, node = CONFIG_KEYS, path = "") {
  const leaf = typeof node === "string";
  const isList = Array.isArray(value);
  const isObject = value !== null && typeof value === "object" && !isList;
  if (!leaf && node.type === "list" && isList) {
    return value.flatMap((v, i) => wrongKinds(v, node.item, `${path}[${i}]`));
  }
  if (!leaf && node.type !== "list" && isObject) {
    const at = key => (path ? `${path}.${key}` : key);
    return [
      ...(node.required || []).filter(key => value[key] === undefined)
        .map(key => ({ message: `${at(key)} is missing`, breaks: false })),
      ...Object.keys(value).flatMap(key => {
        const sub = node.type === "map" ? node.each : Object.hasOwn(node.keys, key) ? node.keys[key] : "any";
        return value[key] === undefined ? [] : wrongKinds(value[key], sub, at(key));
      }),
    ];
  }
  const kinds = (leaf ? node : node.or).split("|").filter(Boolean).map(kind);
  if (kinds.some(([fits]) => fits(value))) return [];
  const words = [...(leaf ? [] : [node.type === "list" ? "an array" : "an object"]), ...kinds.map(([, word]) => word)];
  return [{
    message: `${path || "The config"} must be ${words.join(" or ")} (got ${String(JSON.stringify(value)).slice(0, 80)})`,
    breaks: leaf ? isList || isObject : !node.or,
  }];
}

/** The edit distance between two names, case aside; C# and Db read as C♯, D♭. */
function distance(a, b) {
  const fold = name => name.replace(/^([A-G])#$/, "$1♯").replace(/^([A-G])b$/, "$1♭").toLowerCase();
  const s = fold(a), t = fold(b);
  let row = Array.from({ length: t.length + 1 }, (_, j) => j);
  for (let i = 1; i <= s.length; i++) {
    const next = [i];
    for (let j = 1; j <= t.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (s[i - 1] === t[j - 1] ? 0 : 1));
    }
    row = next;
  }
  return row[t.length];
}

function nearest(name, known) {
  return known.reduce((best, k) => (distance(name, k) < distance(name, best) ? k : best), known[0]);
}

/**
 * The keys of a config the table does not know, at any depth:
 * [{ path, nearest }], nearest the closest name known beside it (undefined
 * where that object takes none).
 */
export function unknownKeys(value, node = CONFIG_KEYS, path = "") {
  if (value === null || typeof value !== "object" || typeof node === "string") return [];
  if (Array.isArray(value)) {
    return node.type === "list" ? value.flatMap((v, i) => unknownKeys(v, node.item, `${path}[${i}]`)) : [];
  }
  if (node.type === "list") return [];
  return Object.keys(value).flatMap(key => {
    const here = path ? `${path}.${key}` : key;
    if (node.type === "map") return unknownKeys(value[key], node.each, here);
    const known = Object.keys(node.keys);
    return known.includes(key) ? unknownKeys(value[key], node.keys[key], here)
      : [{ path: here, nearest: nearest(key, known) }];
  });
}
