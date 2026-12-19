/**
 * tables.mjs — the per-pitch tables of the lines beyond the staff for the
 * four reference notations, under reveal D (the whole group) and B (line by
 * line), from rule.js, as Markdown for the design (session 93).
 *
 *   node docs/planning/lines-beyond-the-staff-mockups/tables.mjs          prints them
 *   node docs/planning/lines-beyond-the-staff-mockups/tables.mjs --check  fails unless
 *        docs/planning/lines-beyond-the-staff-design.md contains them as printed
 *
 * Either way it first holds the rule to the values the second consult
 * stated for Kite 4-369 (docs/planning/ledger-models-consult-2.md).
 */
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { CNBConfigIO } from "../../../cnb/ui/config-io.js";
import { linesFor, nominalHead, engravedLines } from "./rule.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const DESIGN = path.join(ROOT, "docs/planning/lines-beyond-the-staff-design.md");

export const NOTATIONS = [
  { fixture: "kite-4-369", name: "Kite 4-369" },
  { fixture: "oval-4-369", name: "Oval-4-369" },
  { fixture: "oval-3-3579", name: "Oval-3-3579" },
  { fixture: "oval-3-48", name: "Oval-3-48" },
];

export function loadFixture(fixture) {
  const raw = JSON.parse(readFileSync(path.join(ROOT, "cnb/fixtures", `${fixture}-config.json`), "utf8"));
  return CNBConfigIO.mergeLoaded(raw).config;
}

/** The pitches the tables cover: two octaves beyond the cards' 0–24 each way. */
const LOW = -24, HIGH = 48;
const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
const pcName = s => NAMES[((s % 12) + 12) % 12];
const list = a => (a.length ? a.join(" ") : "—");
const num = x => String(Math.round(x * 1000) / 1000).replace("-", "−");
const semis = a => list(a.map(num));

function table(config) {
  const engraved = engravedLines(config);
  const lo = engraved[0], hi = engraved[engraved.length - 1];
  const rows = [];
  for (let s = LOW; s <= HIGH; s++) {
    if (s >= lo && s <= hi) continue;
    const d = linesFor(config, s, "group"), b = linesFor(config, s, "line");
    const key = [semis(d.continued), semis(b.continued), semis(d.guides)].join("|");
    const prev = rows[rows.length - 1];
    if (prev && prev.key === key && prev.to === s - 1) { prev.to = s; continue; }
    rows.push({ from: s, to: s, key, d: semis(d.continued), b: semis(b.continued), g: semis(d.guides) });
  }
  const span = r => (r.from === r.to ? `${num(r.from)} ${pcName(r.from)}` :
    `${num(r.from)}–${num(r.to)} ${pcName(r.from)}–${pcName(r.to)}`);
  const out = ["| Notes (semitones) | D, the whole group | B, line by line | Gap ledgers |", "|---|---|---|---|"];
  // Highest first, as on the staff.
  for (const r of [...rows].reverse()) {
    if (r.to === lo - 1) out.push(`| *the staff, ${num(lo)}–${num(hi)}* | | | |`);
    out.push(`| ${span(r)} | ${r.d} | ${r.b} | ${r.g} |`);
  }
  return out.join("\n");
}

export function tables() {
  const parts = ["<!-- tables.mjs: begin -->"];
  for (const n of NOTATIONS) {
    const config = loadFixture(n.fixture);
    const head = nominalHead(config);
    const engraved = engravedLines(config);
    parts.push("", `#### ${n.name}`, "",
      `Staff lines ${engraved.map(num).join(" ")}; ${num(config.staff.semitonesPerStaffSpace)} semitones a staff space; ` +
      `nominal head ${num(head.bottom)} to ${num(head.top)} semitones about its pitch.`, "", table(config));
  }
  parts.push("", "<!-- tables.mjs: end -->");
  return parts.join("\n");
}

/** The consult's Kite 4-369 values (ledger-models-consult-2.md, "The reveal rules"). */
function selfTest() {
  const kite = loadFixture("kite-4-369");
  const fails = [];
  const expect = (semi, reveal, want) => {
    const got = linesFor(kite, semi, reveal).continued.join(" ");
    if (got !== want.join(" ")) fails.push(`${reveal} ${semi}: got [${got}], want [${want.join(" ")}]`);
  };
  for (const s of [22, 23]) { expect(s, "group", []); expect(s, "line", []); }
  for (let s = 24; s <= 35; s++) expect(s, "group", [27, 30, 33]);
  for (const s of [24, 25, 26]) expect(s, "line", [27]);
  expect(36, "group", [27, 30, 33, 39, 42, 45]);
  for (const s of [1, 2]) expect(s, "group", []);
  for (let s = 0; s >= -11; s--) expect(s, "group", [-9, -6, -3]);
  if (fails.length) { console.error("The rule does not give the consult's values:\n  " + fails.join("\n  ")); process.exit(1); }
}

selfTest();
const text = tables();
if (process.argv.includes("--check")) {
  let design = "";
  try { design = readFileSync(DESIGN, "utf8").replace(/\r\n/g, "\n"); } catch { /* missing */ }
  if (!design.includes(text)) {
    console.error("The design's tables are not what tables.mjs prints: paste its output between the markers.");
    process.exit(1);
  }
  console.log("The design's tables are current.");
} else {
  console.log(text);
}
