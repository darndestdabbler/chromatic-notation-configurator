/**
 * assemble-site.mjs — copies the app into a directory for GitHub Pages.
 *
 * Usage: node cnb/site/assemble-site.mjs <outDir>
 *
 * The app is self-contained in cnb/: index.html imports only ./src/ and
 * ./ui/, and those import only each other. This copies index.html, src/,
 * ui/ and assets/ into <outDir>, so the app sits at the site root, and the
 * tutorial (docs/playbook/tutorial/: its page, shots/ and downloads/) into
 * <outDir>/tutorial/, where the app's header links (session 68), and the
 * config's JSON Schemas (cnb/schemas/: their page and a folder for each
 * version) into <outDir>/schemas/, where their $ids say they are. For an AI
 * (session 119): llms.txt at the root, the guide it is given in
 * <outDir>/guide/, and the reference notations' configs beside the gallery's,
 * in <outDir>/assets/examples/reference-notations/. It is a copy, not a
 * build: nothing is transformed. Tests, UAT drivers, test pages, the other
 * fixtures and the other docs are not copied.
 */
import { cpSync, mkdirSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const outDir = process.argv[2];
if (!outDir) {
  console.error("Usage: node cnb/site/assemble-site.mjs <outDir>");
  process.exit(2);
}

/** The nine reference notations: each config is cnb/fixtures/<id>-config.json. */
const REFERENCE_NOTATIONS = ["oval-4-369", "oval-3-369", "oval-2-3579", "oval-3-3579", "oval-3-48", "oval-4-48",
  "kite-4-369", "heart-4-369", "para-3-3579"];

const CNB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
mkdirSync(outDir, { recursive: true });
for (const entry of ["index.html", "src", "ui", "assets", "schemas"]) {
  cpSync(path.join(CNB, entry), path.join(outDir, entry), { recursive: true });
}
cpSync(path.join(CNB, "..", "docs", "playbook", "tutorial"), path.join(outDir, "tutorial"), { recursive: true });
cpSync(path.join(CNB, "site", "llms.txt"), path.join(outDir, "llms.txt"));
cpSync(path.join(CNB, "..", "docs", "playbook", "ai-assisted-workflow.md"), path.join(outDir, "guide", "ai-assisted-workflow.md"));
for (const id of REFERENCE_NOTATIONS) {
  cpSync(path.join(CNB, "fixtures", `${id}-config.json`), path.join(outDir, "assets", "examples", "reference-notations", `${id}.json`));
}
console.log(`Site assembled in ${path.resolve(outDir)}`);
