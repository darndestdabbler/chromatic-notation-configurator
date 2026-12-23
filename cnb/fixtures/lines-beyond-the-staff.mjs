/**
 * lines-beyond-the-staff.mjs — writes cnb/fixtures/lines-beyond-the-staff.json
 * (session 94; docs/planning/lines-beyond-the-staff-design.md §7).
 *
 * The fixture the Chromatic Notation Trainer pins its own drawing to: for each
 * of the nine reference notations, its nominal head, and for every
 * combination of ledgers.reveal, ledgers.floating and ledgers.gapLedgersHold
 * and every semitone from −39 (A0) to 48 (C8), the staff extensions
 * (continued lines) and the gap ledgers CNBLedgerSet.lines gives, in
 * semitones. A change of the rule shows in the fixture's diff;
 * cnb/tests/cnb-ledger-set-tests.js holds the fixture to CNBLedgerSet.
 *
 * Usage:
 *   node cnb/fixtures/lines-beyond-the-staff.mjs [outFile]
 *
 * outFile defaults to cnb/fixtures/lines-beyond-the-staff.json.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const load = (...p) => import(pathToFileURL(join(here, "..", ...p)).href);
const { CNBLedgerSet } = await load("src", "cnb-ledger-set.js");
const { CNBConfigIO } = await load("ui", "config-io.js");

/** The nine reference notations, by name and fixture config. */
export const NOTATIONS = [
  ["Oval-4-369", "oval-4-369-config.json"],
  ["Oval-3-369", "oval-3-369-config.json"],
  ["Oval-2-3579", "oval-2-3579-config.json"],
  ["Oval-3-3579", "oval-3-3579-config.json"],
  ["Oval-3-48", "oval-3-48-config.json"],
  ["Oval-4-48", "oval-4-48-config.json"],
  ["Kite 4-369", "kite-4-369-config.json"],
  ["Heart-4-369", "heart-4-369-config.json"],
  ["Para-3-3579", "para-3-3579-config.json"],
];

/** The settings combined, in the order the fixture lists them. */
export const SETTINGS = [];
for (const reveal of ["group", "line"]) {
  for (const floating of ["next-group", "wait"]) {
    for (const gapLedgersHold of [true, false]) SETTINGS.push({ reveal, floating, gapLedgersHold });
  }
}

export const FROM = -39;
export const TO = 48;

const DESCRIPTION =
  "The lines beyond the staff of the nine reference notations (sessions 94, 101, 107 and 108, " +
  "docs/planning/lines-beyond-the-staff-design.md §1 and §7), written by " +
  "cnb/fixtures/lines-beyond-the-staff.mjs from CNBLedgerSet and held to it by " +
  "cnb/tests/cnb-ledger-set-tests.js. For each notation: its fixture config, " +
  "loaded as the Configurator loads it; its nominal head (CNBLedgerSet.nominalHead: " +
  "the bottom and top, in semitones from the pitch, of the mean of its twelve " +
  "crotchet heads, placed by the shape's reference point); and, for each " +
  "combination of ledgers.reveal, ledgers.floating and ledgers.gapLedgersHold " +
  "(ledgers.beyondStaff \"octave-pattern\", on a linear staff), each semitone " +
  "from -39 (A0) to 48 (C8) with its continued lines (the staff's own lines " +
  "continued beyond it) and its gap ledgers (the notation's own ledgers), in " +
  "semitones (CNBLedgerSet.lines). Every notation's staff.midpoint is 12, so " +
  "these semitones are also the engine's (middle C = 0). The fixtures' own " +
  "settings are the first combination: group, next-group, gap ledgers hold.";

/** The fixture's content, computed from CNBLedgerSet. */
export function linesBeyondTheStaff() {
  const notations = NOTATIONS.map(([name, file]) => {
    const base = CNBConfigIO.loadFromText(readFileSync(join(here, file), "utf8")).config;
    return {
      name,
      config: `cnb/fixtures/${file}`,
      nominalHead: CNBLedgerSet.nominalHead(base),
      settings: SETTINGS.map(s => {
        const config = { ...base, ledgers: { ...base.ledgers, beyondStaff: "octave-pattern", ...s } };
        const pitches = [];
        for (let semi = FROM; semi <= TO; semi++) {
          const { continued, gapLedgers } = CNBLedgerSet.lines(config, semi);
          pitches.push({ semi, continued, gapLedgers });
        }
        return { ...s, pitches };
      }),
    };
  });
  return { description: DESCRIPTION, semitones: { from: FROM, to: TO }, notations };
}

/** JSON with one line a pitch, so a change of the rule reads as one line a pitch. */
export function format(fixture) {
  const j = v => JSON.stringify(v);
  const lines = ["{"];
  lines.push(`  "description": ${j(fixture.description)},`);
  lines.push(`  "semitones": ${j(fixture.semitones)},`);
  lines.push(`  "notations": [`);
  fixture.notations.forEach((n, i) => {
    lines.push("    {");
    lines.push(`      "name": ${j(n.name)},`);
    lines.push(`      "config": ${j(n.config)},`);
    lines.push(`      "nominalHead": ${j(n.nominalHead)},`);
    lines.push(`      "settings": [`);
    n.settings.forEach((s, k) => {
      lines.push("        {");
      lines.push(`          "reveal": ${j(s.reveal)}, "floating": ${j(s.floating)}, "gapLedgersHold": ${j(s.gapLedgersHold)},`);
      lines.push(`          "pitches": [`);
      s.pitches.forEach((p, m) => lines.push(`            ${j(p)}${m < s.pitches.length - 1 ? "," : ""}`));
      lines.push("          ]");
      lines.push(`        }${k < n.settings.length - 1 ? "," : ""}`);
    });
    lines.push("      ]");
    lines.push(`    }${i < fixture.notations.length - 1 ? "," : ""}`);
  });
  lines.push("  ]");
  lines.push("}");
  return lines.join("\n") + "\n";
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const outFile = process.argv[2] || join(here, "lines-beyond-the-staff.json");
  const text = format(linesBeyondTheStaff());
  writeFileSync(outFile, text);
  console.log(`wrote ${outFile} (${text.length} bytes)`);
}
