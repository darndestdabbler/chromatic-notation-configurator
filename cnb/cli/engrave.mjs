/**
 * engrave.mjs — a notation's sample sheet, engraved (session 117): runs the
 * Chromatic Notation Base engine's tools/sample_sheet.py, which needs the
 * engine's repository, LilyPond and Python.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const ENGINE = "lilypond-chromatic-notation-base";
const LEAST = "1.15.0";   // the first engine released with tools/sample_sheet.py
const GET_ENGINE = `Get it from https://github.com/darndestdabbler/${ENGINE}, beside this repository or where CNB_ENGINE names.`;

const older = (a, b) => a.localeCompare(b, "en", { numeric: true }) < 0;

/** What engraving needs, { engine, python }; throws naming what is missing. */
export function findEngine(env = process.env) {
  const engine = path.resolve(env.CNB_ENGINE || path.join(ROOT, "..", ENGINE));
  let version;
  try {
    ({ version } = JSON.parse(readFileSync(path.join(engine, "version.json"), "utf8")));
  } catch {
    throw new Error(`no Chromatic Notation Base engine at ${engine}. ${GET_ENGINE}`);
  }
  if (older(String(version), LEAST)) {
    throw new Error(`the engine at ${engine} is ${version}; --engrave needs ${LEAST} or later. ${GET_ENGINE}`);
  }
  const binary = process.platform === "win32" ? "lilypond.exe" : "lilypond";
  if (!(env.PATH ?? "").split(path.delimiter).some(dir => dir && existsSync(path.join(dir, binary)))) {
    throw new Error("lilypond is not on PATH. Get LilyPond from https://lilypond.org/download.html and add its bin folder to PATH.");
  }
  const python = ["python3", "python"].find(name => spawnSync(name, ["--version"], { env, timeout: 20000 }).status === 0);
  if (!python) throw new Error("Python 3, which runs the engine's tools, is not on PATH. Get it from https://www.python.org/downloads/.");
  return { engine, python };
}

/** Engrave a notation's LilyPond file's sample sheet into a folder; the tool prints the files it writes. */
export function engraveSheet({ engine, python }, notation, folder) {
  const { status, error } = spawnSync(python,
    [path.join(engine, "tools", "sample_sheet.py"), path.resolve(notation), "--out", path.resolve(folder)], { stdio: "inherit" });
  if (status !== 0) throw new Error(`the sample sheet was not engraved (${error?.message ?? `sample_sheet.py exit ${status}`})`);
}
