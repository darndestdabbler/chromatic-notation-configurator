/**
 * export-config.mjs — fixture pipeline driver (headless half).
 *
 * Generates a .ly config from a Configurator JSON config via
 * the code of `cnb.mjs export` (session 117), the same call the UI export
 * button makes.
 *
 * Usage:
 *   node cnb/fixtures/export-config.mjs <config.json> [outFile]
 *
 * With no outFile the generated .ly is written to stdout. Validation
 * warnings (non-blocking, an unknown key among them) are printed to stderr
 * either way.
 */

import { readFileSync, writeFileSync } from "node:fs";
import { exportConfig } from "../cli/config-file.mjs";

const [configPath, outFile] = process.argv.slice(2);
if (!configPath) {
  console.error("usage: node cnb/fixtures/export-config.mjs <config.json> [outFile]");
  process.exit(2);
}

const { ly, findings } = await exportConfig(readFileSync(configPath, "utf8"), { lenient: true });
for (const f of findings) console.error(`${f.level}: ${f.message}`);
if (ly === null) process.exit(2);

if (outFile) {
  writeFileSync(outFile, ly, "utf8");
  console.error(`wrote ${outFile} (${ly.length} bytes)`);
} else {
  process.stdout.write(ly);
}
