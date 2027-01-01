#!/usr/bin/env node
/**
 * cnb.mjs — the Configurator from a terminal (session 117): is this config
 * right, give me its LilyPond file, show me what it looks like.
 *
 *   node cnb/cli/cnb.mjs <verb> …      (or: npm run cnb -- <verb> …)
 *
 * Exit codes: 0 done; 1 the config is refused; 2 the command could not be
 * carried out (how it was called, a file, something not installed).
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { PARTS, checkConfig, checkPart, exportConfig } from "./config-file.mjs";
import { engraveSheet, findEngine } from "./engrave.mjs";
import { svgToPng } from "./png.mjs";
import { previewSvg, samples } from "./preview-svg.mjs";

const HELP = `Usage: node cnb/cli/cnb.mjs <verb> [options]     (or: npm run cnb -- <verb> [options])

  validate <config.json>           check a config, or one part of one
  export <config.json> [out.ly]    write its LilyPond file
  render <config.json> [out.svg]   draw it, as the page's preview does, or engrave it

"<verb> --help" says more of each.
Exit codes: 0 done; 1 the config is refused; 2 the command could not be carried out.
`;

/** A problem with the call, not the config: its message, and exit 2. */
class CallError extends Error {}

/** One finding as a line, the path said once. */
function line({ level, path, message }) {
  return `${level}: ${path && !message.startsWith(path) ? `${path}: ` : ""}${message}`;
}

/** Print the findings to a stream; whether the config is accepted. */
function report(findings, stream) {
  for (const f of findings) stream.write(`${line(f)}\n`);
  return !findings.some(f => f.level === "error");
}

function read(file) {
  try {
    return readFileSync(file, "utf8");
  } catch (err) {
    throw new CallError(`${file} cannot be read (${err.code ?? err.message})`);
  }
}

function write(file, data) {
  try {
    writeFileSync(file, data);
  } catch (err) {
    throw new CallError(`${file} cannot be written (${err.code ?? err.message})`);
  }
  console.error(`wrote ${file}`);
}

const LENIENT_HELP = "  --lenient       an unknown key is a warning, not an error\n";

const VERBS = {
  validate: {
    files: [1, 1],
    options: { part: { type: "string" }, lenient: { type: "boolean" }, json: { type: "boolean" } },
    help: `Usage: node cnb/cli/cnb.mjs validate <config.json> [--part <part>] [--lenient] [--json]

Fills the defaults in and converts an older config, as the page's Open does,
then checks it against the schema and the Configurator's own rules. Prints each
error and warning with its path. Exits 1 on an error or an unknown key.

  --part <part>   the file holds only a part's sections: check them against that
                  part's schema (${PARTS.join(", ")})
${LENIENT_HELP}  --json          print { file, valid, findings: [{ level, path, message }] }
`,
    async run([file], { part, lenient, json }) {
      if (part !== undefined && !PARTS.includes(part)) {
        throw new CallError(`--part must be one of ${PARTS.join(", ")} (got "${part}")`);
      }
      const text = read(file);
      const findings = part ? await checkPart(text, part, { lenient }) : (await checkConfig(text, { lenient })).findings;
      const valid = !findings.some(f => f.level === "error");
      if (json) {
        console.log(JSON.stringify({ file, valid, findings }, null, 2));
      } else {
        report(findings, process.stdout);
        console.log(`${file} is ${valid ? "valid" : "not valid"}`);
      }
      return valid ? 0 : 1;
    },
  },

  export: {
    files: [1, 2],
    options: { lenient: { type: "boolean" } },
    help: `Usage: node cnb/cli/cnb.mjs export <config.json> [out.ly] [--lenient]

Checks the config as validate does, its findings on standard error, and writes
the LilyPond file the page's Export writes, to out.ly or to standard output.
Exits 1, writing nothing, when the config is refused.

${LENIENT_HELP}`,
    async run([file, out], { lenient }) {
      const { ly, findings } = await exportConfig(read(file), { lenient });
      report(findings, process.stderr);
      if (ly === null) return 1;
      if (out) write(out, ly);
      else process.stdout.write(ly);
      return 0;
    },
  },

  render: {
    files: [1, 2],
    options: { sample: { type: "string" }, png: { type: "boolean" }, engrave: { type: "boolean" }, lenient: { type: "boolean" } },
    help: `Usage: node cnb/cli/cnb.mjs render <config.json> [out.svg] [--sample <sample>] [--lenient]
       node cnb/cli/cnb.mjs render <config.json> <out.png> --png [--sample <sample>] [--lenient]
       node cnb/cli/cnb.mjs render <config.json> <folder> --engrave [--lenient]

Checks the config as validate does, its findings on standard error, and draws
the page's preview of it as one SVG file, to out.svg or to standard output.
Exits 1, writing nothing, when the config is refused.

  --sample <s>    a duration of the config's (crotchet, minim, semibreve, breve)
                  or all; the first, as the page opens, when left out
  --png           a PNG, twice the size, through Chromium
  --engrave       export it into the folder and engrave its sample sheet there, with
                  the Chromatic Notation Base engine (CNB_ENGINE, or the folder beside
                  this repository), LilyPond and Python
${LENIENT_HELP}`,
    async run([file, out], { sample, png, engrave, lenient }) {
      if (engrave) {
        if (png || sample !== undefined) throw new CallError("--engrave takes neither --png nor --sample");
        if (!out) throw new CallError("--engrave needs the folder to write to");
        const { ly, findings } = await exportConfig(read(file), { lenient });
        report(findings, process.stderr);
        if (ly === null) return 1;
        const needed = findEngine();
        try {
          mkdirSync(out, { recursive: true });
        } catch (err) {
          throw new CallError(`${out} cannot be made (${err.code ?? err.message})`);
        }
        const notation = path.join(out, `${path.parse(file).name}.ly`);
        write(notation, ly);
        engraveSheet(needed, notation, out);
        return 0;
      }
      if (png && !out) throw new CallError("--png needs the file to write");
      const { config, findings } = await checkConfig(read(file), { lenient });
      if (!report(findings, process.stderr)) return 1;
      if (sample !== undefined && !samples(config).includes(sample)) {
        throw new CallError(`--sample must be one of ${samples(config).join(", ")} (got "${sample}")`);
      }
      const svg = previewSvg(config, sample);
      if (out) write(out, png ? await svgToPng(svg) : svg);
      else process.stdout.write(svg);
      return 0;
    },
  },
};

async function main([name, ...args]) {
  if (name === undefined || name === "--help" || name === "-h" || name === "help") {
    process.stdout.write(HELP);
    return name === undefined ? 2 : 0;
  }
  if (!Object.hasOwn(VERBS, name)) throw new CallError(`"${name}" is not a verb: ${Object.keys(VERBS).join(", ")}`);
  const verb = VERBS[name];
  let call;
  try {
    call = parseArgs({ args, allowPositionals: true, options: { ...verb.options, help: { type: "boolean", short: "h" } } });
  } catch (err) {
    throw new CallError(err.message);
  }
  if (call.values.help) {
    process.stdout.write(verb.help);
    return 0;
  }
  const [least, most] = verb.files;
  if (call.positionals.length < least || call.positionals.length > most) throw new CallError(verb.help.split("\n")[0]);
  return verb.run(call.positionals, call.values);
}

try {
  process.exitCode = await main(process.argv.slice(2));
} catch (err) {
  console.error(err instanceof CallError ? err.message : `cnb: ${err.message}`);
  process.exitCode = 2;
}
