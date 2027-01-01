/**
 * config-file.mjs — reading, checking and exporting a config file under Node
 * (session 117), for cnb.mjs and cnb/fixtures/export-config.mjs.
 *
 * A config is loaded as the page's Open loads it (CNBConfigIO), then checked
 * by CNBConfig.validate and by the published schema (cnb/schemas/). A finding
 * is { level: "error" | "warning", path, message }, path the setting it is
 * about ("noteheadRules[1].apply.shape"), or null for the file itself.
 */
import { readFileSync, readdirSync } from "node:fs";
import { CNBConfig } from "../src/cnb-config.js";
import { CONFIG_KEYS, unknownKeys } from "../src/cnb-config-keys.js";
import { CNBLilypond } from "../src/cnb-lilypond.js";
import { CNBConfigExport } from "../ui/config-export.js";
import { CNBConfigIO } from "../ui/config-io.js";

/** The parts of a config that have a schema of their own. */
export const PARTS = ["noteheads", "staff", "clef", "key-signature", "engine"];

const SCHEMAS = new URL(`../schemas/${CNBConfig.VERSION}/`, import.meta.url);
const UNKNOWN = " is not a setting this version knows";

let ajv;
/** The compiled schema of a part, or of the whole config ("config"). */
async function schemaOf(name) {
  if (!ajv) {
    let Ajv;
    try {
      Ajv = (await import("ajv/dist/2020.js")).default;
    } catch {
      throw new Error("ajv, which reads the schemas, is not installed. Run `npm install` at the repository root.");
    }
    const schemas = readdirSync(SCHEMAS).map(f => JSON.parse(readFileSync(new URL(f, SCHEMAS), "utf8")));
    ajv = new Ajv({ strict: false, allErrors: true, schemas });
  }
  const { $id } = JSON.parse(readFileSync(new URL(`${name}.schema.json`, SCHEMAS), "utf8"));
  return ajv.getSchema($id);
}

/** Keys joined as the code's messages write them: noteheadRules[1].apply. */
function dotted(keys) {
  return keys.reduce((path, key) => (/^\d+$/.test(key) ? `${path}[${key}]` : path ? `${path}.${key}` : key), "");
}

/**
 * What a schema says of a value: one finding for each place, its complaints
 * joined. A property the schema does not name has the property's own path,
 * and `extra: true`.
 */
function schemaFindings(validate, value) {
  if (validate(value)) return [];
  const places = new Map();
  for (const e of validate.errors) {
    const at = e.instancePath.split("/").slice(1).map(k => k.replaceAll("~1", "/").replaceAll("~0", "~"));
    const extra = e.keyword === "additionalProperties";
    const path = dotted(extra ? [...at, e.params.additionalProperty] : at) || null;
    const allowed = e.params.allowedValues ?? (e.keyword === "const" ? [e.params.allowedValue] : null);
    const message = allowed ? `must be ${allowed.map(v => JSON.stringify(v)).join(" or ")}` : e.message;
    const place = places.get(path) ?? { path, extra, messages: new Set(), wrappers: new Set() };
    places.set(path, place);
    (["anyOf", "oneOf", "if"].includes(e.keyword) ? place.wrappers : place.messages).add(message);
  }
  const all = [...places.values()];
  // "must match a schema in anyOf" says nothing beside what it wraps.
  return all.filter(p => p.messages.size > 0 || !all.some(q => q !== p && within(q.path, p.path)))
    .map(({ path, extra, messages, wrappers }) => ({
      level: "error", path, extra, message: [...(messages.size ? messages : wrappers)].join("; "),
    }));
}

/** Whether a path is another's, or inside it. */
function within(path, outer) {
  return outer === null || path === outer || (path ?? "").startsWith(`${outer}.`) || (path ?? "").startsWith(`${outer}[`);
}

/** The setting a message of the code's is about. */
function pathOf(message, config) {
  const unknown = message.indexOf(UNKNOWN);
  if (unknown > 0) return message.slice(0, unknown);
  const field = message.match(/^Config file field "(.+?)"/);
  if (field) return field[1];
  const lead = message.replace(/^Config file does not match the configuration schema: /, "")
    .match(/^[\w$]+(\.[\w$♯♭-]+|\[\d+\])*/)?.[0];
  if (lead && Object.hasOwn(CONFIG_KEYS.keys, lead.split(/[.[]/)[0])) return lead;
  const name = message.match(/^[^"]*"(.*?)"/)?.[1];
  if (message.startsWith("Rule ")) {
    const rules = config.noteheadRules.flatMap((r, i) => ((r.name || "(unnamed)") === name ? [i] : []));
    return rules.length === 1 ? `noteheadRules[${rules[0]}]` : "noteheadRules";
  }
  const named = [[/^Shape/, `shapes.${name}`], [/^Clef/, `clef.glyphs.${name}`], [/^(Pitch class|PC) /, "noteheadRules"],
    [/^Staff pattern/, "staff.semitonePattern"], [/^Key definition/, "keys.definitions"], [/^Key signature/, "keys.keySignature"],
    [/^Shared axis position/, "pitchAxis.pitchClasses"], [/^The time signature/, "timeSignature"]];
  return named.find(([start]) => start.test(message))?.[1] ?? null;
}

/**
 * Check the text of a whole config file. validate is the code's own check,
 * CNBConfig.validate unless the caller has a fuller one.
 * @returns {Promise<{config: object|null, findings: object[]}>} config null
 *          when the file cannot be loaded
 */
export async function checkConfig(text, { lenient = false, validate = CNBConfig.validate } = {}) {
  let config;
  try {
    ({ config } = CNBConfigIO.loadFromText(text));
  } catch (err) {
    return { config: null, findings: [{ level: "error", path: pathOf(err.message), message: err.message }] };
  }
  const { errors, warnings } = validate(config);
  const finding = level => message => ({
    level: !lenient && message.includes(UNKNOWN) ? "error" : level, path: pathOf(message, config), message });
  const code = [...errors.map(finding("error")), ...warnings.map(finding("warning"))];
  // The code and the schema refuse the same configs (cnb-schema-tests.js), so
  // the schema adds a finding only where the code has none.
  const wrong = code.filter(f => f.level === "error" && f.path);
  const schema = schemaFindings(await schemaOf("config"), config)
    .filter(s => !s.extra && !wrong.some(f => within(s.path, f.path) || within(f.path, s.path)));
  return { config, findings: [...schema, ...code].map(({ level, path, message }) => ({ level, path, message })) };
}

/**
 * The LilyPond file the page's Export writes for the text of a config file,
 * checked as checkConfig does and by the page's own checks before an export.
 * @returns {Promise<{ly: string|null, findings: object[]}>} ly null when a
 *          finding is an error
 */
export async function exportConfig(text, { lenient = false } = {}) {
  const { config, findings } = await checkConfig(text, { lenient, validate: CNBConfigExport.validateForExport });
  const refused = findings.some(f => f.level === "error");
  return { ly: refused ? null : CNBLilypond.generate(config), findings };
}

/**
 * Check the text of a file that holds one part's sections alone, against
 * that part's schema. No defaults are filled in, and a rule that needs the
 * rest of the config is not checked.
 */
export async function checkPart(text, part, { lenient = false } = {}) {
  let value;
  try {
    value = CNBConfigIO.parseConfigFile(text);
  } catch (err) {
    return [{ level: "error", path: null, message: err.message }];
  }
  const unknown = new Map(unknownKeys(value).map(k => [k.path, k.nearest]));
  return schemaFindings(await schemaOf(part), value).map(({ level, path, message, extra }) => {
    if (!extra) return { level, path, message };
    if (!unknown.has(path)) return { level, path, message: `${path} is not one of the sections of "${part}"` };
    return { level: lenient ? "warning" : "error", path,
      message: `${path}${UNKNOWN}${unknown.get(path) ? `: the nearest known name is "${unknown.get(path)}"` : ""}` };
  });
}
