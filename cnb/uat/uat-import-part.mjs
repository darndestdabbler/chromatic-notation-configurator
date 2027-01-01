/**
 * uat-import-part.mjs — Playwright UAT driver for Import this part… (session 118).
 *
 * On cnb/index.html:
 *
 *   1. The button is beside Next at steps 1–8, 10 and 11, in Advanced ›
 *      Durations and engine, and nowhere else.
 *   2. Each of the five parts is imported at a step of its own: the dialog
 *      says what changes, nothing changes before Replace, Replace changes
 *      that part's sections alone, the step stays open, its editor shows the
 *      import, and one undo is back where it was. Cancel, and Escape, change
 *      nothing; Ctrl+Z does nothing while the dialog is open.
 *   3. Shapes are added, the ones there already left alone.
 *   4. Each refusal says why, has no Replace, copies its problems, and leaves
 *      the config as it was.
 *   5. Open refuses a file of one part alone, naming the step that takes it.
 *   6. The dialog fits a phone's width.
 *
 * Requirements, as the other drivers (uat-app-layout.mjs): playwright-core
 * plus a Chromium from the ms-playwright cache or CNB_UAT_CHROMIUM
 * (exit 2 = missing dependency, 1 = check failure, 0 = all passed).
 * Optional: CNB_UAT_PORT (default 8168).
 *
 * Usage: node cnb/uat/uat-import-part.mjs
 */
import http from "http";
import os from "os";
import { readFile } from "fs/promises";
import { existsSync, readdirSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import { openAdvanced, openDefault, openSection, selectNotehead } from "./app-page.mjs";
import { CNBConfig } from "../src/cnb-config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const PORT = Number(process.env.CNB_UAT_PORT || 8168);

// ── Dependency resolution (same contract as uat-kite-pipeline.mjs) ──────────
let chromium;
try {
  ({ chromium } = createRequire(import.meta.url)("playwright-core"));
} catch {
  const alt = process.env.CNB_UAT_PLAYWRIGHT;
  if (!alt) {
    console.error(
      "playwright-core not found. Run `npm install` at the repository root, " +
      "or set CNB_UAT_PLAYWRIGHT to a directory whose " +
      "node_modules contains it.");
    process.exit(2);
  }
  try {
    ({ chromium } = createRequire(path.join(alt, "resolve-anchor.js"))("playwright-core"));
  } catch (err) {
    console.error(
      `playwright-core could not be resolved from CNB_UAT_PLAYWRIGHT=${alt} ` +
      `(${err.message}). Point it at a directory whose node_modules contains playwright-core.`);
    process.exit(2);
  }
}

function findCachedChromium() {
  const cacheRoot = process.platform === "win32"
    ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "ms-playwright")
    : process.platform === "darwin"
      ? path.join(os.homedir(), "Library", "Caches", "ms-playwright")
      : path.join(os.homedir(), ".cache", "ms-playwright");
  if (!existsSync(cacheRoot)) return null;
  const revisions = readdirSync(cacheRoot)
    .filter(d => /^chromium-\d+$/.test(d))
    .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
  const exeSubpaths = process.platform === "win32"
    ? ["chrome-win64/chrome.exe", "chrome-win/chrome.exe"]
    : process.platform === "darwin"
      ? ["chrome-mac/Chromium.app/Contents/MacOS/Chromium"]
      : ["chrome-linux/chrome"];
  for (const rev of revisions) {
    for (const sub of exeSubpaths) {
      const exe = path.join(cacheRoot, rev, sub);
      if (existsSync(exe)) return exe;
    }
  }
  return null;
}

let EXE;
if (process.env.CNB_UAT_CHROMIUM) {
  EXE = process.env.CNB_UAT_CHROMIUM;
  if (!existsSync(EXE)) {
    console.error(`CNB_UAT_CHROMIUM is set but does not exist: ${EXE}`);
    process.exit(2);
  }
} else {
  EXE = findCachedChromium();
  if (!EXE) {
    console.error(
      "No Chromium found in the ms-playwright cache. Set CNB_UAT_CHROMIUM to " +
      "a Chromium/Chrome binary, or install one (npx playwright-core install chromium).");
    process.exit(2);
  }
}

// ── Static server over the repo root ────────────────────────────────────────
const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".json": "application/json",
};
const server = http.createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    const file = path.join(ROOT, urlPath);
    if (!path.resolve(file).startsWith(path.resolve(ROOT))) {
      res.writeHead(403); res.end(); return;
    }
    const data = await readFile(file);
    res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404); res.end("not found");
  }
});
await new Promise(r => server.listen(PORT, r));

const results = [];
let failCount = 0;
function check(label, cond, detail = "") {
  const ok = !!cond;
  if (!ok) failCount++;
  results.push(`${ok ? "PASS" : "FAIL"}  ${label}${!ok && detail ? "  [" + detail + "]" : ""}`);
}

// ── Browser ─────────────────────────────────────────────────────────────────
const browser = await chromium.launch({ executablePath: EXE });
const consoleErrors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text()); });
page.on("pageerror", e => consoleErrors.push(String(e)));


const state = () => page.textContent("#state-json");
const shown = () => page.isVisible("#import-dialog");
const dialog = () => page.evaluate(() => document.getElementById("import-dialog").innerText);
const asFile = (name, data) => ({ name, mimeType: "application/json",
  buffer: Buffer.from(typeof data === "string" ? data : JSON.stringify(data)) });
/** Import a file through the open step's button and the file picker it opens. */
async function importFile(name, data, button = ".step-import") {
  const [chooser] = await Promise.all([page.waitForEvent("filechooser"), page.click(button)]);
  await chooser.setFiles(asFile(name, data));
  await page.waitForSelector("#import-dialog[open]");
}
/** The sections of two configs (as JSON text) that differ. */
function differing(a, b) {
  const x = JSON.parse(a), y = JSON.parse(b);
  return [...new Set([...Object.keys(x), ...Object.keys(y)])].filter(k => JSON.stringify(x[k]) !== JSON.stringify(y[k])).join();
}

await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
await page.goto(`http://localhost:${PORT}/cnb/index.html`);
await page.waitForSelector(".cnb-pvd-preview .pc-col");
await openDefault(page);
const d = CNBConfig.createDefault();

// ── 2. Each part, at a step of its own ──────────────────────────────────────
const signature = { keys: { enabled: true, keySignature: { enabled: true } } };
const clef = { clef: { enabled: true, active: "fifty", glyphs: { fifty: { displayName: "Dozenal", kind: "dozenal", semitoneHeight: null } } } };
const parts = [
  { step: "ledger-lines", title: "Import the staff", sections: "staff,ledgers",
    file: { staff: { semitonePattern: [3, 6, 9], semitonesPerStaffSpace: 3 }, ledgers: { templates: [], beyondStaff: "octave-pattern" } },
    says: ["E, G♯", "D♯, F♯, A", "No gap ledgers; staff extensions beyond the staff", "Not in the file, so unchanged: the pitch axis."],
    editor: () => page.$eval('[data-panel="ledger-lines"] .cnb-sre-extensions', e => e.querySelectorAll(".cnb-sre-picture").length > 0) },
  { step: "noteheads", title: "Import the noteheads", sections: "noteheadRules",
    file: { noteheadRules: [{ name: "Everyone", priority: 0, match: { pitchClasses: "all", durations: "all", keys: "all" }, apply: { shape: "crotchet-minim", color: "#cc0000" } }] },
    says: ["2: Default; Sharps are hollow", "1: Everyone", "unchanged: duration settings."],
    editor: () => page.$eval(".canvas-card .cnb-pvd-preview", e => /#cc0000|rgb\(204, 0, 0\)/i.test(e.innerHTML)) },
  { step: "ks-symbol-type", title: "Import the key signature", sections: "keys", file: signature,
    says: ["No key signature", "A key signature of noteheads"],
    editor: () => page.$eval("#ks-symbol-type-host input[type=checkbox]", e => e.checked) },
  { step: "clef-symbol", title: "Import the clef", sections: "clef", file: clef,
    says: ["No clef", "Dozenal", "unchanged: the time signature."],
    editor: () => page.$eval("#clef-symbol-host select", e => e.selectedOptions[0].textContent.includes("Dozenal")) },
  { step: "advanced", title: "Import the engine settings", sections: "engine", button: "#import-engine",
    file: { engine: { falseHollow: true } }, says: ["falseHollow false", "falseHollow true"],
    editor: () => page.$eval("#props-editor-host .cnb-cpe-false-hollow", e => e.checked ?? e.querySelector("input").checked) },
];
for (const { step, title, sections, file, says, editor, button } of parts) {
  if (step === "advanced") await openAdvanced(page, "Durations and engine"); else await openSection(page, step);
  const before = await state();
  await importFile(step + ".json", file, button);
  const text = await dialog();
  check(`${step}: the dialog names the part and the file, and says what changes`,
    [title, step + ".json", ...says].every(t => text.includes(t)), text);
  await page.keyboard.press("Control+z");
  check(`${step}: nothing changes before Replace, nor by Ctrl+Z under the dialog`, (await state()) === before);
  await page.click(".import-cancel");
  check(`${step}: Cancel closes the dialog and changes nothing`, !(await shown()) && (await state()) === before);
  await importFile(step + ".json", file, button);
  await page.click(".import-replace");
  const after = await state();
  check(`${step}: Replace changes ${sections} alone`, differing(before, after) === sections, differing(before, after));
  check(`${step}: the step stays open, its editor shows the import, and the top bar says so`,
    !(await shown()) && page.url().endsWith("#" + step) && await editor() &&
    (await page.textContent("#topbar-status")).startsWith("Imported the"), page.url() + " " + await page.textContent("#topbar-status"));
  check(`${step}: the notation is unsaved`, await page.evaluate(() => {
    const e = new Event("beforeunload", { cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  }));
  await page.click("#undo-config");
  check(`${step}: one undo is back where it was`, (await state()) === before, differing(before, await state()));
}

// ── 1. Which steps have the button (with a signature of its own and a clef, so that all open) ──
const own = { ...signature, keys: { ...signature.keys, keySignature: { enabled: true, looks: { all: { color: "#cc0000" } } } } };
await openSection(page, "ks-symbol-type");
await importFile("own.json", own);
await page.click(".import-replace");
await openSection(page, "clef-symbol");
await importFile("clef.json", clef);
await page.click(".import-replace");
const having = [];
for (const link of await page.$$eval(".section-link", ls => ls.map(l => l.dataset.section))) {
  await openSection(page, link);
  const visible = await page.$$eval("button", bs => bs.filter(b => b.textContent === "Import this part…" && b.offsetParent).length);
  if (visible) having.push(link);
}
check("BUTTON: at steps 1–8, 10 and 11, not at 9 and 12", having.filter(s => s !== "advanced").join() ===
  "notehead-height,staff,pitch,ledger-lines,noteheads,ks-symbol-type,ks-custom-symbols,ks-designer,clef-symbol,clef-placement", having.join());
await openSection(page, "staff");
const order = await page.$$eval(".step-bar button", bs => bs.map(b => b.textContent));
check("BUTTON: beside Next", order.join("|") === "← 1. Notehead height|Import this part…|3. Pitch →", order.join("|"));

// ── 3. Shapes ───────────────────────────────────────────────────────────────
await openDefault(page);
const oval = d.shapes["crotchet-minim"];
await openSection(page, "noteheads");
await selectNotehead(page, 0);
await importFile("shapes.json", { shapes: { mine: oval, "crotchet-minim": oval } });
let text = await dialog();
check("SHAPES: the new one is said to be added, the other left alone", text.includes("This adds the shape mine.") &&
  text.includes("left alone: the shape crotchet-minim.") && (await page.textContent(".import-replace")) === "Add", text);
await page.keyboard.press("Escape");
check("SHAPES: Escape closes the dialog alone", !(await shown()) && await page.isVisible(".cnb-notehead-panel") &&
  !("mine" in JSON.parse(await state()).shapes));
await importFile("shapes.json", { shapes: { mine: oval, "crotchet-minim": oval } });
await page.click(".import-replace");
check("SHAPES: both are in the notation", Object.keys(JSON.parse(await state()).shapes).join() === "crotchet-minim,mine");
await importFile("shapes.json", { shapes: { mine: oval } });
check("SHAPES: a file with nothing new says so and has no Replace",
  (await dialog()).includes("Everything in this file is already in your notation.") && !(await page.$(".import-replace")));
await page.click(".import-close");

// ── 4. Refusals ─────────────────────────────────────────────────────────────
const rule = (shape) => [{ name: "Diamonds", priority: 0, match: { pitchClasses: "all" }, apply: { shape } }];
const refusals = [
  ["another part's sections", "staff", clef, ["The staff was not imported", "holds a clef, which is not part of the staff", "Import it at step 10"]],
  ["a misspelled and a wrong setting, together", "staff", { staff: { semitonePatern: [3], midpoint: "12" } },
    ["staff.semitonePatern is not a setting", '"semitonePattern"', "staff.midpoint must be a finite number"]],
  ["a shape nobody has", "noteheads", { noteheadRules: rule("diamond") },
    ["The noteheads were not imported", 'uses the shape "diamond", which is neither in the file nor in your notation']],
  ["a shape's name already used", "noteheads", { shapes: { mine: { ...oval, naturalWidth: 300 } } },
    ['already has a shape named "mine"', "another name"]],
  ["a file that is not JSON", "noteheads", "<img src=x onerror=alert(1)>", ["The file is not valid JSON"]],
];
for (const [what, step, file, says] of refusals) {
  await openSection(page, step);
  const before = await state();
  await importFile("part.json", file);
  const words = await dialog();
  check(`REFUSED, ${what}: says why, with no Replace`, says.every(t => words.includes(t)) && !(await page.$(".import-replace")), words);
  await page.click(".import-copy");
  await page.waitForFunction(() => document.querySelector(".import-buttons span").textContent === "Copied.");
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  check(`REFUSED, ${what}: the problems are copied`, copied.length > 20 && copied.split(/\r?\n/).every(l => words.replace(/\n/g, " ").includes(l)), copied);
  await page.click(".import-close");
  check(`REFUSED, ${what}: the notation has not changed`, (await state()) === before);
}

// ── 5. Open ─────────────────────────────────────────────────────────────────
const before = await state();
for (const [file, says] of [
  [{ staff: d.staff }, "holds only the staff. Use Import this part… at step 2, Core staff."],
  [{ engine: d.engine }, "holds only the engine settings. Use Import this part… in Advanced, Durations and engine."],
]) {
  await page.setInputFiles("#open-file", asFile("part.json", file));
  await page.waitForFunction((t) => document.getElementById("topbar-status").textContent === "part.json " + t, says);
  check("OPEN: " + says, (await state()) === before);
}
await page.setInputFiles("#open-file", asFile("short.json",
  { $schema: "https://configurator.darndestdabbler.org/schemas/1.0/config.schema.json", staff: { semitonePattern: [3, 9] } }));
await page.waitForFunction(() => document.getElementById("topbar-status").textContent === "Opened short.json");
check("OPEN: a short whole config, by its $schema, opens", JSON.parse(await state()).staff.semitonePattern.join() === "3,9");

// ── 6. A phone's width ──────────────────────────────────────────────────────
await openSection(page, "staff");
await importFile("staff.json", parts[0].file);
if (process.env.CNB_UAT_SHOT) await page.screenshot({ path: process.env.CNB_UAT_SHOT });
await page.setViewportSize({ width: 375, height: 700 });
const box = await page.$eval("#import-dialog", e => ({ left: e.getBoundingClientRect().left, right: e.getBoundingClientRect().right, over: e.scrollWidth - e.clientWidth }));
check("PHONE: the dialog fits a 375 px window", box.left >= 0 && box.right <= 375 && box.over <= 0, JSON.stringify(box));
await page.click(".import-cancel");

check("No console or page errors", consoleErrors.length === 0, consoleErrors.join(" | "));

await browser.close();
server.close();
for (const line of results) console.log(line);
console.log(`\n${results.length - failCount}/${results.length} checks passed`);
process.exit(failCount ? 1 : 0);
