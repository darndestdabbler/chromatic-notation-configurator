/**
 * engrave-reference-sheets.mjs — a sheet for each reference notation
 * (session 112), and the pictures of docs/reference-notations/.
 *
 * Writes cnb/fixtures/sheet-<id>.ly for the nine, from one template: the
 * chromatic scale, then minor and major thirds, set in what the notation's
 * checked-in export gives and nothing else. Then engraves each sheet and each
 * joy-to-the-world-<id>.ly at both stem places, as a PDF and a PNG at 300 dpi,
 * into docs/reference-notations/<id>/. The side stems come from the export's
 * one cnb:stem-place line, changed in a copy.
 *
 * It stops, naming what is missing, when a config lacks one of the reference
 * notations' defaults, or without LilyPond or the engine (1.14.0 or later;
 * CNB_ENGINE_DIR says where it is).
 *
 * Usage:
 *   node cnb/fixtures/engrave-reference-sheets.mjs [id …]
 *
 * With ids (oval-3-369, say) it engraves those notations alone.
 */

import { execFile } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBKeySignature } from "../src/cnb-key-signature.js";
import { findEngine } from "../tests/engine-probe.js";

const here = dirname(fileURLToPath(import.meta.url));
const PICTURES = join(here, "..", "..", "docs", "reference-notations");

const FOUR_COLOURS = ["#000000", "#50b4e9", "#cc79a7", "#725def"];
const C_LEDGER = (...pcs) => [[0, pcs]];
const B_AND_C_SHARP = [[11, [0]], [1, [1]]];

/**
 * The nine, in the reference order, with the defaults in which they differ:
 * the gap ledgers as [semitone, the pitch classes that take it], the overlap
 * of repeated heads and the semitones from which heads share a column.
 */
export const NOTATIONS = [
  { id: "oval-4-369", name: "Oval-4-369", ledgers: [], overlap: 1 / 3, column: 3 },
  { id: "oval-3-369", name: "Oval-3-369", ledgers: C_LEDGER(11, 0, 1), overlap: 1 / 3, column: 3 },
  { id: "oval-2-3579", name: "Oval-2-3579", ledgers: C_LEDGER(11, 0, 1), overlap: 1 / 3, column: 2 },
  { id: "oval-3-3579", name: "Oval-3-3579", ledgers: B_AND_C_SHARP, overlap: 1 / 3, column: 3 },
  { id: "oval-3-48", name: "Oval-3-48", ledgers: C_LEDGER(11, 0, 1, 2), overlap: 1 / 3, column: 3 },
  { id: "oval-4-48", name: "Oval-4-48", ledgers: C_LEDGER(11, 0, 1), overlap: 1 / 3, column: 3 },
  { id: "kite-4-369", name: "Kite 4-369", ledgers: [], overlap: 1 / 3, column: 3, colours: FOUR_COLOURS.slice(0, 3), fills: 2 },
  { id: "heart-4-369", name: "Heart-4-369", ledgers: [], overlap: 1 / 3, column: 3 },
  { id: "para-3-3579", name: "Para-3-3579", ledgers: B_AND_C_SHARP, overlap: 0.1, column: 3 },
];

/** The defaults a notation's config lacks, in words; empty when it has them all. */
export function missingDefaults(notation, config) {
  const { ledgers, overlap, column, colours = FOUR_COLOURS, fills = 3 } = notation;
  const { durations, keys, clef, staff, engine, timeSignature } = config;
  const heads = [...Array(12).keys()].map(pc => CNBConfig.resolveNotehead(config, pc, "crotchet", null));
  // With three fills the head's two hollows are two shapes; Kite has one hollow on two.
  const fill = h => (h.hollow ? (fills === 3 ? h.shape : "hollow") : "solid");
  const cycle = heads.slice(0, fills).map(fill);
  // A head 3 semitones tall sits on its pitch half a semitone above its centre (docs/planning/pitch-point.md).
  const onPitchPoint = ({ semitoneHeight, naturalHeight, reference }) => Math.round(semitoneHeight) !== 3 ||
    Math.abs((reference?.y ?? 0) * semitoneHeight / naturalHeight + 0.5) < 1e-3;
  const checks = {
    "longer notes as repeated heads": durations.representationMode === "repeat",
    [`repeated heads overlapping by ${Math.round(overlap * 100)}%`]: Math.abs(durations.repeatOverlap - overlap) < 1e-3,
    "a key signature of noteheads in seventh chords":
      keys.enabled && keys.keySignature.enabled && CNBKeySignature.isScaleStack(config),
    "the dozenal clef": clef.enabled && clef.glyphs[clef.active]?.kind === "dozenal",
    "the next staff-line group beyond the staff": config.ledgers.beyondStaff === "octave-pattern" &&
      config.ledgers.reveal === "group" && config.ledgers.lineStyle === "staff",
    "its gap ledgers": JSON.stringify(config.ledgers.templates.map(t => [t.semiWithinOctave, t.triggerPCs])) === JSON.stringify(ledgers),
    [`${colours.length} colours`]: heads.every((h, pc) => (h.color || "#000000").toLowerCase() === colours[pc % colours.length]),
    [`${fills} fills`]: new Set(cycle).size === fills && cycle[0] === "solid" && heads.every((h, pc) => fill(h) === cycle[pc % fills]),
    "the pitch point half a semitone above its heads' centre": heads.every(h => onPitchPoint(config.shapes[h.shape])),
    "false hollows in the page's colour": engine.falseHollow && engine.falseHollowColor.toLowerCase() === "#ffffff",
    "stems for both places": !!CNBConfig.stemChoice(config)?.place,
    "a time signature an octave tall on the lowest line": timeSignature.sizeSemis === 12 &&
      timeSignature.anchor === "bottom" && timeSignature.anchorSemi === staff.midpoint - 12 + staff.semitonePattern[0],
    [`heads ${column} semitones apart in one column`]: engine.collisionSemis === column,
  };
  return Object.keys(checks).filter(name => !checks[name]);
}

const NAMES = ["c", "cis", "d", "dis", "e", "f", "fis", "g", "gis", "a", "ais", "b"];
const note = semi => NAMES[semi % 12] + "'".repeat(1 + Math.floor(semi / 12));
const upTo = last => [...Array(last + 1).keys()];
/** Notes or chords, the duration written on the first. */
const row = (items, duration) => items.map((item, i) => item + (i ? "" : duration)).join(" ");
const scale = upTo(24).map(note);
const octave = upTo(12).map(note);
const chords = interval => upTo(12).map(semi => `<${note(semi)} ${note(semi + interval)}>`);
const steps = interval => upTo(11).map(semi => `${note(semi)}8[ ${note(semi + interval)}]`).join(" ");

/** The rows of a sheet, [caption, music]: 0 is middle C, the lowest pitch the cards draw. */
const ROWS = [
  ["Chromatic scale, up two octaves", row(scale, 4)],
  ["Chromatic scale, down two octaves", row([...scale].reverse(), 4)],
  ["Chromatic scale in minims", row(octave, 2)],
  ["Chromatic scale in semibreves", row(octave, 1)],
  ["Minor thirds in crotchets", row(chords(3), 4)],
  ["Minor thirds in minims", row(chords(3), 2)],
  ["Major thirds in crotchets", row(chords(4), 4)],
  ["Major thirds in minims", row(chords(4), 2)],
  ["Minor thirds as melodic steps", steps(3)],
  ["Major thirds as melodic steps", steps(4)],
];

/** A notation's sheet, as cnb/fixtures/sheet-<id>.ly holds it. */
export function sheet({ id, name }) {
  const scores = ROWS.map(([caption, music], i) => `
\\score {
  \\header { piece = \\markup \\abs-fontsize #9 "${caption}" }
  {
    \\key c \\major
    \\time 3/4${i ? "\n    \\omit Staff.TimeSignature" : ""}
    \\cadenzaOn
    ${music}
    \\bar "|."
  }
}
`).join("");
  return `\\version "2.24.2"

%% ${name}: a chromatic scale, then minor and major thirds.
%% Written by engrave-reference-sheets.mjs; change the template there.
%% The include is the checked-in export of ${id}-config.json; write
%% 'side in its cnb:stem-place line to move every stem to the side.
#(set-global-staff-size 10)
\\include "${id}-export-baseline.ly"

\\paper {
  indent = 0
  left-margin = 15\\mm
  right-margin = 15\\mm
  top-margin = 10\\mm
  bottom-margin = 10\\mm
  ragged-right = ##f
  ragged-last = ##f
  ragged-last-bottom = ##f
  tagline = ##f
  markup-markup-spacing = #'((basic-distance . 10) (padding . 2))
  markup-system-spacing =
    #'((basic-distance . 0) (minimum-distance . 0) (padding . 1) (stretchability . 0))
  score-markup-spacing =
    #'((basic-distance . 0) (minimum-distance . 0) (padding . 2) (stretchability . 60))
}

\\markup \\fill-line { \\abs-fontsize #18 \\bold "${name}" }
${scores}`;
}

/** An export with its stems at a place, "middle" or "side". */
export function withStemsAt(ly, place) {
  const line = /#\(set! cnb:stem-place '(middle|side)\)/;
  if (!line.test(ly)) throw new Error("the export has no cnb:stem-place line");
  return ly.replace(line, `#(set! cnb:stem-place '${place})`);
}

/** Engrave one piece at one stem place and put its PDF and PNG into the notation's folder. */
async function engrave(engine, { id }, piece, place) {
  const dir = mkdtempSync(join(os.tmpdir(), "cnb-sheet-"));
  try {
    const out = `${piece}-${place}`;
    const baseline = `${id}-export-baseline.ly`;
    writeFileSync(join(dir, baseline), withStemsAt(readFileSync(join(here, baseline), "utf8"), place));
    copyFileSync(join(here, `${piece}-${id}.ly`), join(dir, `${out}.ly`));
    const log = await new Promise((resolve, reject) => {
      // Without point-and-click, whose links would hold this machine's paths.
      execFile(engine.lilypond, ["--pdf", "--png", "-dresolution=300", "-dno-point-and-click", "-I", engine.dir, `${out}.ly`],
        { cwd: dir, timeout: 120000, windowsHide: true },
        (error, stdout, stderr) => (error ? reject(new Error(`${id} ${out}: ${error.message}`)) : resolve(stdout + stderr)));
    });
    if (/warning:|error:/.test(log)) throw new Error(`${id} ${out}: LilyPond warned\n${log}`);
    const target = join(PICTURES, id);
    mkdirSync(target, { recursive: true });
    const isPicture = file => file.startsWith(out) && /\.(pdf|png)$/.test(file);
    readdirSync(target).filter(isPicture).forEach(file => rmSync(join(target, file)));
    readdirSync(dir).filter(isPicture).forEach(file => copyFileSync(join(dir, file), join(target, file)));
    console.log(`${id}/${out}`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function main(ids) {
  const unknown = ids.filter(id => !NOTATIONS.some(n => n.id === id));
  if (unknown.length) throw new Error(`no such notation: ${unknown.join(", ")}`);
  const lacking = NOTATIONS.flatMap(n => {
    const config = JSON.parse(readFileSync(join(here, `${n.id}-config.json`), "utf8"));
    return missingDefaults(n, config).map(what => `${n.name} lacks ${what}`);
  });
  if (lacking.length) throw new Error(lacking.join("\n"));
  for (const n of NOTATIONS) writeFileSync(join(here, `sheet-${n.id}.ly`), sheet(n));

  const engine = findEngine();
  if (engine.skip) throw new Error(engine.skip);
  const { version } = JSON.parse(readFileSync(join(engine.dir, "version.json"), "utf8"));
  const [major, minor] = version.split(".").map(Number);
  if (major < 1 || (major === 1 && minor < 14)) throw new Error(`the engine at ${engine.dir} is ${version}; 1.14.0 or later is needed`);

  const chosen = NOTATIONS.filter(n => !ids.length || ids.includes(n.id));
  const jobs = chosen.flatMap(n => ["sheet", "joy-to-the-world"].flatMap(piece =>
    ["middle", "side"].map(place => () => engrave(engine, n, piece, place))));
  // Six at a time: Ghostscript now and then fails when many run at once.
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (jobs.length) await jobs.shift()();
  }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exit(1); });
}
