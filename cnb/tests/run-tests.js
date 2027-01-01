/**
 * run-tests.js — CNB Test Runner
 *
 * Dynamically imports all test modules, runs their tests, and reports results.
 * Exits with code 1 if any test fails.
 *
 * Usage: node cnb/tests/run-tests.js
 *
 * Test files must export:
 *   export const tests = [{ name: string, fn: () => void }]
 *
 * Test functions use assert() imported from this runner, or define their own.
 */

import { createRequire } from "module";
import { fileURLToPath } from "url";
import path from "path";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// ─── Test files to run ───────────────────────────────────────────────────────

const TEST_FILES = [
  "./cnb-music-tests.js",
  "./cnb-color-tests.js",
  "./cnb-config-tests.js",
  "./cnb-schema-tests.js",
  "./cnb-cli-tests.js",
  "./ai-assisted-workflow-tests.js",
  "./contributing-tests.js",
  "./cnb-pitch-axis-tests.js",
  "./cnb-grid-tests.js",
  "./cnb-staff-tests.js",
  "./cnb-notehead-tests.js",
  "./cnb-stem-tests.js",
  "./cnb-ledger-set-tests.js",
  "./cnb-double-notehead-tests.js",
  "./cnb-card-tests.js",
  "./cnb-collection-tests.js",
  "./cnb-clef-tests.js",
  "./cnb-accidental-glyphs-tests.js",
  "./cnb-key-signature-tests.js",
  "./cnb-time-signature-tests.js",
  "./cnb-scheme-tests.js",
  "./cnb-lilypond-tests.js",
  "./cnb-svg-importer-tests.js",
  "./cnb-staff-rule-editor-tests.js",
  "./cnb-notehead-rule-editor-tests.js",
  "./cnb-common-props-editor-tests.js",
  "./cnb-clef-editor-tests.js",
  "./cnb-key-signature-editor-tests.js",
  "./cnb-time-signature-editor-tests.js",
  "./cnb-pitch-axis-editor-tests.js",
  "./cnb-notehead-inference-tests.js",
  "./cnb-colour-sets-tests.js",
  "./cnb-builtin-shapes-tests.js",
  "./cnb-builtin-clefs-tests.js",
  "./cnb-notehead-panel-tests.js",
  "./cnb-pitch-model-tests.js",
  "./cnb-pitch-panel-tests.js",
  "./cnb-config-io-tests.js",
  "./cnb-config-export-tests.js",
  "./cnb-save-file-tests.js",
  "./cnb-history-tests.js",
  "./cnb-kept-work-tests.js",
  "./cnb-checks-wording-tests.js",
  "./cnb-preview-display-tests.js",
  "./cnb-steps-tests.js",
  "./cnb-passage-tests.js",
  "./check-gallery-examples.js",
  "./oval-4-3579-mockup-tests.js",
  "./oval-angles-mockup-tests.js",
];

// ─── Runner ──────────────────────────────────────────────────────────────────

let totalPass = 0;
let totalFail = 0;
const failures = [];

for (const file of TEST_FILES) {
  const modulePath = new URL(file, import.meta.url).href;
  let mod;
  try {
    mod = await import(modulePath);
  } catch (err) {
    console.error(`\nFailed to load ${file}:\n  ${err.message}`);
    totalFail++;
    failures.push({ file, name: "(load error)", error: err.message });
    continue;
  }

  const tests = mod.tests;
  if (!Array.isArray(tests)) {
    // A failure, not a skip: a file whose export was renamed or broken must
    // not drop out of the run while the suite reports success (audit
    // 2026-11-02, L5).
    console.error(`\n${file}: no exported 'tests' array found`);
    totalFail++;
    failures.push({ file, name: "(no tests export)", error: "no exported 'tests' array" });
    continue;
  }

  const suiteName = path.basename(file, ".js");
  console.log(`\n${suiteName} (${tests.length} tests)`);

  for (const test of tests) {
    try {
      await test.fn();
      console.log(`  ✓ ${test.name}`);
      totalPass++;
    } catch (err) {
      console.log(`  ✗ ${test.name}`);
      console.log(`      ${err.message}`);
      totalFail++;
      failures.push({ file: suiteName, name: test.name, error: err.message });
    }
  }
}

// ─── Summary ─────────────────────────────────────────────────────────────────

console.log(`\n${"─".repeat(50)}`);
console.log(`Results: ${totalPass} passed, ${totalFail} failed`);

if (failures.length > 0) {
  console.log(`\nFailed tests:`);
  for (const f of failures) {
    console.log(`  [${f.file}] ${f.name}`);
    console.log(`    ${f.error}`);
  }
  process.exit(1);
} else {
  console.log("All tests passed.");
}
