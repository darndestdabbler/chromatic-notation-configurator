/**
 * cnb-cli-tests.js — the command, cnb/cli/cnb.mjs (session 117): each verb on
 * the configs here, and what it prints and exits with.
 */
import { spawnSync } from "child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";
import { PARTS, checkConfig, checkPart, exportConfig } from "../cli/config-file.mjs";
import { previewSvg, samples } from "../cli/preview-svg.mjs";
import { CNBCard } from "../src/cnb-card.js";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBMusic } from "../src/cnb-music.js";
import { CNBConfigExport } from "../ui/config-export.js";
import { CNBConfigIO } from "../ui/config-io.js";
import { BAD_SAMPLES, ONLY_CODE, changed, everyConfig, fullConfig } from "./cnb-schema-tests.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const KITE = "cnb/fixtures/kite-4-369-config.json";

function assert(cond, msg) {
  if (!cond) throw new Error(msg || "Assertion failed");
}

/** Run the command from the repository's root: { status, stdout, stderr }. */
function cnb(args, env = {}) {
  return spawnSync(process.execPath, ["cnb/cli/cnb.mjs", ...args],
    { cwd: ROOT, encoding: "utf8", timeout: 60000, env: { ...process.env, ...env } });
}

/** Run fn with a temporary folder, removed afterwards. */
async function inTemp(fn) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "cnb-cli-"));
  try {
    return await fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const errorsOf = findings => findings.filter(f => f.level === "error");

/** Whether a finding's path is the place, holds it or is inside it. */
function near(found, at) {
  const plain = p => `${p.replaceAll("[", ".").replaceAll("]", "")}.`;
  return found !== null && (plain(at).startsWith(plain(found)) || plain(found).startsWith(plain(at)));
}

/**
 * A well-formed XML text's elements, in order: { tag, attrs, parent, text }.
 * Throws where a tag is not closed in its turn or anything stands between
 * tags that XML does not take there.
 */
function parseXml(xml) {
  const elements = [], open = [];
  const decode = v => v.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
  const plain = (v, where) => assert(!/[<]|&(?!#\d+;)/.test(v), `${where}: ${v.slice(0, 60)}`);
  let at = 0;
  for (const m of xml.matchAll(/<(\/?)([A-Za-z]+)((?: [\w:-]+="[^"<]*")*)(\/?)>/g)) {
    const text = xml.slice(at, m.index);
    plain(text, "text");
    if (open.length) open.at(-1).text += decode(text);
    else assert(text.trim() === "" && (elements.length === 0 || m.index >= xml.length), "one root element");
    at = m.index + m[0].length;
    if (m[1]) {
      assert(open.pop()?.tag === m[2], `</${m[2]}> closes another tag`);
      continue;
    }
    const pairs = [...m[3].matchAll(/ ([\w:-]+)="([^"]*)"/g)];
    const attrs = Object.fromEntries(pairs.map(([, k, v]) => { plain(v, k); return [k, decode(v)]; }));
    assert(Object.keys(attrs).length === pairs.length, `an attribute twice in ${m[0].slice(0, 80)}`);
    const el = { tag: m[2], attrs, parent: open.at(-1) ?? null, text: "" };
    elements.push(el);
    if (!m[4]) open.push(el);
  }
  assert(open.length === 0 && xml.slice(at).trim() === "", "every tag is closed");
  return elements;
}

/** The config's sections that a part's file holds. */
const SECTIONS = { noteheads: ["shapes", "noteheadRules", "durations"], staff: ["staff", "ledgers", "pitchAxis"],
  clef: ["clef", "timeSignature"], "key-signature": ["keys"], engine: ["engine"] };
const partOf = (config, part) => Object.fromEntries(SECTIONS[part].map(s => [s, config[s]]));

export const tests = [

  { name: "cnb: --help for the command and each verb; a wrong call says what is wrong and exits 2", fn: () => {
    const help = cnb(["--help"]);
    assert(help.status === 0 && help.stdout.includes("Usage:"), help.stderr);
    for (const [, verb] of help.stdout.matchAll(/^ {2}(\w+) </gm)) {
      const r = cnb([verb, "--help"]);
      assert(r.status === 0 && r.stdout.startsWith(`Usage: node cnb/cli/cnb.mjs ${verb} `), `${verb} --help: ${r.stdout}${r.stderr}`);
    }
    for (const [args, said] of [[["draw"], '"draw" is not a verb'], [["validate"], "Usage:"], [["validate", KITE, "--partt"], "--partt"],
      [["validate", "nowhere.json"], "nowhere.json cannot be read"], [["validate", KITE, "--part", "stems"], "--part must be one of"]]) {
      const r = cnb(args);
      assert(r.status === 2 && r.stderr.includes(said), `${args.join(" ")}: exit ${r.status}, ${r.stderr}`);
    }
  }},

  { name: "validate: every fixture and gallery config is valid, an older one converted; the one with a key of its own is not, and is with --lenient", fn: async () => {
    for (const [name, saved] of everyConfig()) {
      const text = JSON.stringify(saved);
      const { findings } = await checkConfig(text);
      if (name.endsWith("shared-config.json")) {
        assert(errorsOf(findings).length === 1 && errorsOf(findings)[0].path === "_comment", JSON.stringify(findings));
        assert(errorsOf((await checkConfig(text, { lenient: true })).findings).length === 0, "--lenient");
      } else {
        assert(errorsOf(findings).length === 0, `${name}: ${JSON.stringify(errorsOf(findings))}`);
      }
    }
  }},

  { name: "validate: each bad sample is refused, one of its errors naming the place", fn: async () => {
    const samples = [...BAD_SAMPLES.map(([at, value]) => [at, changed(at.split("."), value)]),
      ["staff.midpoint", changed(["staff", "midpoint"], "twelve")], ["staff", changed(["staff"], [])]];
    for (const [at, config] of samples) {
      const { findings } = await checkConfig(JSON.stringify(config));
      assert(errorsOf(findings).some(f => near(f.path, at)), `${at}: ${JSON.stringify(errorsOf(findings))}`);
    }
    for (const [words, spoil] of Object.values(ONLY_CODE).flat()) {
      const config = fullConfig();
      spoil(config);
      const errors = errorsOf((await checkConfig(JSON.stringify(config))).findings);
      assert(errors.length > 0 && errors.every(f => f.path), `${words}: ${JSON.stringify(errors)}`);
    }
  }},

  { name: "validate: the command exits 1 on an error and on an unknown key, prints the path, and prints JSON with --json", fn: () => inTemp(dir => {
    const file = path.join(dir, "mine.json");
    const config = JSON.parse(readFileSync(path.join(ROOT, KITE), "utf8"));
    config.staff.midpiont = 12;
    writeFileSync(file, JSON.stringify(config));
    const strict = cnb(["validate", file]);
    assert(strict.status === 1 && strict.stdout.includes('error: staff.midpiont is not a setting') && strict.stdout.includes('"midpoint"'), strict.stdout);
    const lenient = cnb(["validate", file, "--lenient"]);
    assert(lenient.status === 0 && lenient.stdout.includes("warning: staff.midpiont"), lenient.stdout);
    config.noteheadRules[0].apply.shape = "blob";
    writeFileSync(file, JSON.stringify(config));
    const json = cnb(["validate", file, "--lenient", "--json"]);
    const said = JSON.parse(json.stdout);
    assert(json.status === 1 && said.valid === false && said.file === file, json.stdout);
    assert(said.findings.some(f => f.level === "error" && f.path === "noteheadRules[0]"), json.stdout);
    writeFileSync(file, "{");
    const broken = cnb(["validate", file]);
    assert(broken.status === 1 && broken.stdout.includes("not valid JSON"), broken.stdout);
  })},

  { name: "validate --part: each part's sections alone are valid; a wrong value, an unknown key and another part's section are refused by path", fn: async () => {
    assert(JSON.stringify(Object.keys(SECTIONS)) === JSON.stringify(PARTS), "a sample for each part");
    for (const part of PARTS) {
      const sections = partOf(fullConfig(), part);
      const said = async (value, options) => checkPart(JSON.stringify(value), part, options);
      assert((await said(sections)).length === 0, `${part}: ${JSON.stringify(await said(sections))}`);
      const [first] = SECTIONS[part];
      const wrong = await said({ ...sections, [first]: 5 });
      assert(wrong.length === 1 && wrong[0].path === first, `${part}: ${JSON.stringify(wrong)}`);
      const last = SECTIONS[part].at(-1);
      const unknown = { ...sections, [last]: { ...sections[last], blob: 1 } };
      const strict = await said(unknown);
      assert(strict.length === 1 && strict[0].level === "error" && strict[0].path === `${last}.blob`, `${part}: ${JSON.stringify(strict)}`);
      assert((await said(unknown, { lenient: true }))[0].level === "warning", `${part} --lenient`);
      const foreign = await said({ ...sections, meta: {} }, { lenient: true });
      assert(foreign.length === 1 && foreign[0].level === "error" && foreign[0].path === "meta", `${part}: ${JSON.stringify(foreign)}`);
    }
    for (const [at, value] of BAD_SAMPLES) {
      const part = PARTS.find(p => SECTIONS[p].includes(at.split(".")[0]));
      if (!part) continue;
      const findings = await checkPart(JSON.stringify(partOf(changed(at.split("."), value), part)), part);
      assert(errorsOf(findings).some(f => near(f.path, at)), `${at}: ${JSON.stringify(findings)}`);
    }
  }},

  { name: "export: the file for each fixture is its committed baseline, but for the date, by the command and by export-config.mjs", fn: () => inTemp(dir => {
    const fixtures = path.join(ROOT, "cnb", "fixtures");
    const undated = ly => ly.replace(/^%% Date: .*$/m, "%% Date:");
    const standard = path.join(dir, "default.json");
    writeFileSync(standard, JSON.stringify(CNBConfig.createDefault()));
    const baselines = readdirSync(fixtures).filter(f => f.endsWith("-export-baseline.ly"));
    assert(baselines.length >= 12, `${baselines.length} baselines`);
    for (const baseline of baselines) {
      const id = baseline.replace("-export-baseline.ly", "");
      const config = id === "default" ? standard
        : id === "twinline-compact" ? "cnb/assets/examples/gallery/twinline-compact.json" : `cnb/fixtures/${id}-config.json`;
      const out = path.join(dir, `${id}.ly`);
      const r = cnb(["export", config, out]);
      const expected = undated(readFileSync(path.join(fixtures, baseline), "utf8").replaceAll("\r\n", "\n"));
      assert(r.status === 0 && undated(readFileSync(out, "utf8")) === expected, `${id}: ${r.stderr}`);
      const old = spawnSync(process.execPath, ["cnb/fixtures/export-config.mjs", config], { cwd: ROOT, encoding: "utf8", timeout: 60000 });
      assert(old.status === 0 && undated(old.stdout) === expected, `export-config.mjs, ${id}: ${old.stderr}`);
    }
  })},

  { name: "export: every config here exports what the page's Export does; standard output without a file", fn: async () => {
    for (const [name, saved] of everyConfig()) {
      const text = JSON.stringify(saved);
      const { ly } = await exportConfig(text, { lenient: true });
      assert(ly !== null && ly === CNBConfigExport.buildExport(CNBConfigIO.loadFromText(text).config).ly, name);
    }
    const r = cnb(["export", KITE]);
    assert(r.status === 0 && r.stdout.startsWith("\\version") && r.stdout.includes("cnb:get-notehead-config"), r.stderr);
  }},

  { name: "export: a refused config writes nothing and exits 1, its errors on standard error; an unknown key passes with --lenient", fn: () => inTemp(dir => {
    const shared = "cnb/fixtures/hostile/shared-config.json";
    const out = path.join(dir, "out.ly");
    const strict = cnb(["export", shared, out]);
    assert(strict.status === 1 && strict.stderr.includes("error: _comment") && !existsSync(out), strict.stderr);
    const lenient = cnb(["export", shared, out, "--lenient"]);
    assert(lenient.status === 0 && lenient.stderr.includes("warning: _comment") && existsSync(out), lenient.stderr);
  })},

  { name: "render: every config's SVG is well formed, with the noteheads and the staff lines it asks for, in each sample", fn: () => {
    for (const [name, saved] of everyConfig()) {
      const { config } = CNBConfigIO.loadFromText(JSON.stringify(saved));
      const durations = samples(config).slice(0, -1);
      for (const sample of [undefined, ...samples(config)]) {
        const what = `${name}, ${sample}`;
        const elements = parseXml(previewSvg(config, sample));
        const inside = (el, test) => { while (el && !test(el)) el = el.parent; return el; };
        const ofClass = c => elements.filter(e => e.attrs.class === c);
        const shown = sample === "all" ? durations : [sample ?? durations[0]];

        // Thirteen cards a duration, C to C, each an octave of its noteheads.
        const cards = ofClass("note-slice");
        assert(cards.length === 13 * shown.length, `${what}: ${cards.length} cards`);
        cards.forEach((card, i) => {
          const duration = shown[Math.floor(i / 13)];
          const head = CNBCard.resolveNotehead(config, i % 13, duration, null);
          const shape = config.shapes[head.shape];
          const drawn = elements.filter(e => e.tag === "path" && e.attrs.fill === head.color && e.attrs.d === shape.svgPath &&
            inside(e, p => p === card) && !inside(e, p => p.tag === "mask"));
          const count = 2 * CNBCard.repeatCount(config, duration) * CNBCard.tiedGroups(config, duration);
          assert(drawn.length === count, `${what}, card ${i}: ${drawn.length} noteheads, not ${count}`);
          const hollows = ofClass("cnb-hollow").filter(e => inside(e, p => p === card)).length;
          assert(hollows === (head.hollow ? count : 0), `${what}, card ${i}: ${hollows} hollows`);
        });

        // In each row a line at every pitch of the pattern, by the label strip's names.
        const pattern = config.staff.semitonePattern.map(s => CNBMusic.pcLabel(s % 12)).map(l => l.text + (l.sharp ? "♯" : ""));
        const staffs = ofClass("cnb-staff"), strips = ofClass("label-slice");
        assert(staffs.length === strips.length && staffs.length >= shown.length, `${what}: ${staffs.length} staffs`);
        staffs.forEach((staff, i) => {
          const lines = new Set(elements.filter(e => e.tag === "line" && e.parent === staff).map(e => Number(e.attrs.y1)));
          const named = new Set(elements.filter(e => e.tag === "text" && inside(e, p => p === strips[i]) &&
            e.text.split("·").some(n => pattern.includes(n))).map(e => Number(e.attrs.y)));
          const list = set => [...set].sort((a, b) => a - b).join(" ");
          assert(lines.size >= 2 && list(lines) === list(named), `${what}, row ${i}: lines at ${list(lines)}, not ${list(named)}`);
        });
      }
    }
  }},

  { name: "render: the command writes the SVG to a file or standard output; a refused config and an unknown sample write nothing", fn: () => inTemp(dir => {
    const out = path.join(dir, "kite.svg");
    const r = cnb(["render", KITE, out, "--sample", "minim"]);
    const { config } = CNBConfigIO.loadFromText(readFileSync(path.join(ROOT, KITE), "utf8"));
    assert(r.status === 0 && readFileSync(out, "utf8") === previewSvg(config, "minim"), r.stderr);
    assert(cnb(["render", KITE]).stdout === previewSvg(config), "standard output");
    const none = path.join(dir, "none.svg");
    const sample = cnb(["render", KITE, none, "--sample", "quaver"]);
    assert(sample.status === 2 && sample.stderr.includes("crotchet, minim, semibreve, breve, all"), sample.stderr);
    // Chromium itself draws in cnb/uat/uat-cli.mjs; here it is missing.
    const noBrowser = cnb(["render", KITE, none, "--png"], { PLAYWRIGHT_BROWSERS_PATH: dir, CNB_UAT_CHROMIUM: "" });
    assert(noBrowser.status === 2 && noBrowser.stderr.includes("playwright-core install chromium") && !existsSync(none), noBrowser.stderr);
    assert(cnb(["render", KITE, "--png"]).stderr.includes("needs the file"), "--png without a file");
    const refused = cnb(["render", "cnb/fixtures/hostile/shared-config.json", none]);
    assert(refused.status === 1 && refused.stderr.includes("_comment") && !existsSync(none), refused.stderr);
  })},

  { name: "render --engrave: says which of the engine, its version, LilyPond and Python is missing, and writes nothing; else runs the engine's sample_sheet.py on the export", fn: () => inTemp(dir => {
    // A stand-in engine, whose tool prints its arguments, and an empty file for LilyPond.
    const engine = path.join(dir, "engine"), bin = path.join(dir, "bin"), out = path.join(dir, "sheets");
    mkdirSync(path.join(engine, "tools"), { recursive: true });
    mkdirSync(bin);
    writeFileSync(path.join(engine, "tools", "sample_sheet.py"),
      "import json, os, sys\nprint(json.dumps(sys.argv[1:]))\nsys.exit(int(os.environ.get('CNB_TEST_EXIT', '0')))\n");
    const engrave = (env = {}) => cnb(["render", KITE, out, "--engrave"], { CNB_ENGINE: engine, PATH: bin, ...env });
    const missing = (...words) => {
      const r = engrave();
      assert(r.status === 2 && words.every(w => r.stderr.includes(w)) && !existsSync(out), `${words[0]}: ${r.stderr}`);
    };
    missing("no Chromatic Notation Base engine", engine, "https://github.com/");
    writeFileSync(path.join(engine, "version.json"), '{ "version": "1.9.0" }');
    missing("is 1.9.0", "1.15.0 or later", "https://github.com/");
    writeFileSync(path.join(engine, "version.json"), '{ "version": "1.15.0" }');
    missing("lilypond is not on PATH", "https://lilypond.org/");
    writeFileSync(path.join(bin, process.platform === "win32" ? "lilypond.exe" : "lilypond"), "");
    missing("Python 3", "https://www.python.org/");

    assert(cnb(["render", KITE, "--engrave"]).stderr.includes("needs the folder"), "no folder");
    assert(cnb(["render", KITE, out, "--engrave", "--png"]).status === 2, "--engrave --png");

    const PATH = bin + path.delimiter + process.env.PATH;
    if (!["python3", "python"].some(p => spawnSync(p, ["--version"], { timeout: 20000 }).status === 0)) {
      console.log("  (the call to sample_sheet.py not tested: Python is not on PATH)");
      return;
    }
    const r = engrave({ PATH });
    const notation = path.join(out, "kite-4-369-config.ly");
    assert(r.status === 0 && readFileSync(notation, "utf8").includes("cnb:get-notehead-config"), r.stderr);
    assert(JSON.stringify(JSON.parse(r.stdout)) === JSON.stringify([notation, "--out", out]), r.stdout);
    const failed = engrave({ PATH, CNB_TEST_EXIT: "1" });
    assert(failed.status === 2 && failed.stderr.includes("sample_sheet.py exit 1"), failed.stderr);
  })},
];
