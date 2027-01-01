/**
 * uat-app-layout.mjs — Session 25: the one-screen editor, and the
 * screenshots the UI sessions judge.
 *
 * Opens cnb/index.html at 1440 × 900 and 1280 × 800, first with the default
 * config and then with Kite 4-369 (through the top bar's Open), at the
 * Medium Size the canvas starts at, and checks the layout that design
 * docs/planning/notehead-first-editor-design.md §6.1 and §7 promise:
 *
 *   - the row count each width gives: the default config on one row at
 *     both, Kite, with its clef and signatures, on two at both;
 *   - the page never scrolls sideways;
 *   - the section list shows one panel at a time;
 *   - a chosen Size survives a reload (it is the browser's, in localStorage),
 *     and changes nothing in the config;
 *   - no console or page errors.
 *
 * Session 28 opens Twinline in the Pitch section (mock-up 3): pitch mode,
 * a label strip and middle line on every row, no sideways scroll, and it
 * saves app-pitch-1440.png and app-pitch-1280.png.
 *
 * Session 26 adds the Ledger lines section (since session 95 Staff
 * extensions and gap ledgers) to the walk, checks each
 * section's preview (the ledger marks and spots, the Clef and Key
 * signature partial staffs), that the staff editor's three mounts stay in
 * step, and that the Export section edits the name and file suffix.
 *
 * It saves app-default-1440.png, app-default-1280.png, app-kite-1440.png
 * and app-kite-1280.png, and at 1440 with Kite one shot per kept panel
 * (panel-staff, panel-ledger-lines, panel-clef, panel-key-signature,
 * panel-export), to the shots directory. Every UI session (25–29)
 * judges these against the approved mock-ups in design §10 and records the
 * judgement in docs/uat-status.md (design §12, "Screenshot checks").
 *
 * Session 30 adds panel-clef-glyph.png and panel-key-signature-key.png:
 * Kite with a glyph clef on, then with keys and a signature on for a key
 * chosen on the canvas, each shot after checking that the panel's partial
 * staff draws its gutter. Design §10 has no mock-up for these sections.
 *
 * Session 31 opens Kite with keys on and a rule for G only, checks that the
 * checks list says its one warning in a designer's words with a Show the
 * rule link (design §8.5), saves checks-list-1440.png (mock-up 4), and
 * follows the link to the rule in Advanced. Session 32: it then opens the
 * default config with Regular spacing gap ledgers, chooses the 2-4-6-8-10 and
 * 3-5-7-9 presets in turn, and saves panel-staff-<preset>.png for each.
 *
 * Session 39: the page opens on Notehead height and lists the sections in
 * the order a notation is designed (Notehead height, Core staff, Pitch,
 * Staff extensions and gap ledgers, since session 95, Noteheads, Key signature, Clef, then Advanced and Export). Setting
 * the height to 4 semitones puts it on the Default rule and draws every
 * canvas notehead's box 4 semitones tall; The shape's own height clears it.
 *
 * Session 63 (step-by-step design §2): the sidebar lists the twelve steps
 * of the registry (cnb/ui/steps.js) under their group headings, numbered,
 * then Advanced; steps 7–9 and 11 are greyed with their reasons and do not
 * open until a key signature or a clef is shown; Next and Back walk every
 * available step in order, skipping the greyed ones; a step and Next open
 * by keyboard; the step bar stays in the window while the page scrolls; the
 * staff canvas is hidden in steps 6–9. The kept panel shots are named by
 * step (panel-clef-symbol, panel-ks-symbol-type).
 *
 * Session 95 (lines-beyond-the-staff design §5.2): with Kite 4-369 open,
 * step 4 is headed Staff extensions and gap ledgers, its Gap ledgers None
 * and its Staff extensions on; the Show and floating choices draw two
 * pictures each, the default outlined, with no hold row; a click on One
 * line at a time writes ledgers.reveal and redraws the canvas, Enter on a
 * focused card chooses it, Custom… opens its four fields, the strip is
 * drawn, and Ordinary ledger lines removes the five fields and hides the
 * rows and the strip; Oval-3-48 shows the hold row. It saves
 * app-step4-kite-<w>.png and app-step4-oval-3-48-<w>.png.
 *
 * Dependency resolution, env vars and exit codes are the same as
 * uat-kite-pipeline.mjs (playwright-core plus ms-playwright cache Chromium;
 * exit 2 = missing dependency, 1 = check failure, 0 = all passed).
 * Optional: CNB_UAT_PORT (default 8161), CNB_UAT_SHOTS (screenshot dir,
 * default <os tmpdir>/cnb-uat).
 *
 * Usage: node cnb/uat/uat-app-layout.mjs
 */
import http from "http";
import os from "os";
import { readFile, mkdir } from "fs/promises";
import { existsSync, readdirSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";
import { openSection, openAdvanced, selectNotehead, setField, canvasConfig } from "./app-page.mjs";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBSteps } from "../ui/steps.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const KITE = path.join(ROOT, "cnb", "fixtures", "kite-4-369-config.json");
const TWINLINE = path.join(ROOT, "cnb", "assets", "examples", "gallery", "twinline-compact.json");
const OVAL_3_48 = path.join(ROOT, "cnb", "fixtures", "oval-3-48-config.json");
const PORT = Number(process.env.CNB_UAT_PORT || 8161);
// A toolkit-style clef glyph (the uat-clef-editor.mjs sample), 6 semitones tall.
const SAMPLE_CLEF_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="100" height="300" viewBox="0 0 100 300">
  <path id="clef"
        d="M 50 0 L 100 60 L 65 60 L 65 240 L 100 240 L 50 300 L 0 240 L 35 240 L 35 60 L 0 60 Z"
        data-semitone-height="6"
        style="fill:#000000;stroke:none"/>
</svg>`;
const SHOT_DIR = process.env.CNB_UAT_SHOTS || path.join(os.tmpdir(), "cnb-uat");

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
await mkdir(SHOT_DIR, { recursive: true });

const results = [];
let failCount = 0;
function check(label, cond, detail = "") {
  const ok = !!cond;
  if (!ok) failCount++;
  results.push(`${ok ? "PASS" : "FAIL"}  ${label}${!ok && detail ? "  [" + detail + "]" : ""}`);
}

const browser = await chromium.launch({ executablePath: EXE });
const consoleErrors = [];

/** A fresh browser context (empty localStorage) on the app at a window size. */
async function openApp(width, height) {
  const context = await browser.newContext({ viewport: { width, height } });
  const page = await context.newPage();
  page.on("console", m => { if (m.type() === "error") consoleErrors.push(`${width}: ${m.text()}`); });
  page.on("pageerror", e => consoleErrors.push(`${width}: ${e}`));
  await page.goto(`http://localhost:${PORT}/cnb/index.html`);
  await page.waitForSelector(".cnb-pvd-preview .pc-col");
  return { context, page };
}

/** The canvas as laid out: systems drawn, row count, and the page's scroll width. */
async function layout(page) {
  // The ResizeObserver redraws after the first layout; let it settle.
  await page.waitForTimeout(250);
  return page.evaluate(() => ({
    systems: document.querySelectorAll(".cnb-pvd-preview .preview-container").length,
    cards: document.querySelectorAll(".cnb-pvd-preview .pc-col").length,
    pageScrollWidth: document.documentElement.scrollWidth,
    pageWidth: document.documentElement.clientWidth,
    overflow: document.querySelector(".cnb-pvd-preview").classList.contains("cnb-pvd-overflow"),
    size: document.querySelector(".cnb-pvd-size-option.on")?.getAttribute("data-size"),
  }));
}

/** The steps, in the registry's order (session 63), then Advanced. */
const SECTIONS = [...CNBSteps.map(s => s.id), "advanced"];
/** The steps greyed with the default config: no key signature, no clef. */
const GREYED = ["ks-custom-symbols", "ks-designer", "ks-preview", "clef-placement"];
const OPEN_BY_DEFAULT = SECTIONS.filter(id => !GREYED.includes(id));
/** The steps whose canvas is their own: the whole staff is hidden there. */
const OWN_CANVAS = ["ks-symbol-type", "ks-custom-symbols", "ks-designer", "ks-preview", "clef-symbol", "clef-placement"];
const canvasShown = (page) => page.$eval("#canvas-card", e => !e.hidden && e.getBoundingClientRect().height > 0);

// A step may have more than one card (step 10's clef and time signature,
// session 100): each step's shown panels are listed once.
const visiblePanels = (page) => page.$$eval(".panel", els =>
  [...new Set(els.filter(e => !e.hidden).map(e => e.dataset.panel))]);

// Since session 34 a column is as wide as the engine's ledger, 1.5 notehead
// widths (it was 2), so the default fits one row at both widths; since
// session 108 Kite's clef and key signature take the room of a second.
const EXPECTED_ROWS = { default: { 1440: 1, 1280: 1 }, kite: { 1440: 2, 1280: 2 } };

for (const [width, height] of [[1440, 900], [1280, 800]]) {
  const { context, page } = await openApp(width, height);

  // ── The default config at Medium ──
  let l = await layout(page);
  check(`${width}: the canvas starts at Medium`, l.size === "medium", String(l.size));
  check(`${width}: the default config is ${EXPECTED_ROWS.default[width]} row(s) of the 13 pitch columns, C to C′`,
    l.systems === EXPECTED_ROWS.default[width] && l.cards === 13 && !l.overflow, JSON.stringify(l));
  check(`${width}: the page does not scroll sideways (default config)`,
    l.pageScrollWidth <= l.pageWidth, JSON.stringify(l));
  check(`${width}: the page opens on Notehead height, its panel the only one shown`,
    JSON.stringify(await visiblePanels(page)) === '["notehead-height"]', JSON.stringify(await visiblePanels(page)));
  const links = await page.$$eval(".section-link", els => els.map(e => e.dataset.section));
  check(`${width}: the steps are listed in the registry's order, then Advanced (session 63)`,
    JSON.stringify(links) === JSON.stringify(SECTIONS), JSON.stringify(links));
  const sidebar = await page.$$eval("#step-nav .step-nav > *", els => els.map(e =>
    e.classList.contains("step-group") ? "# " + e.textContent
      : e.tagName === "HR" ? "—"
      : [e.querySelector(".step-number")?.textContent ?? "", e.querySelector(".step-label").textContent].join(" ").trim()));
  const wantSidebar = [];
  let group = null;
  for (const s of CNBSteps) {
    if (s.group !== group) { group = s.group; wantSidebar.push("# " + group); }
    wantSidebar.push(`${s.number} ${s.label}`);
  }
  wantSidebar.push("—", "Advanced");
  check(`${width}: the sidebar shows the static group headings, then each step's number and short label`,
    JSON.stringify(sidebar) === JSON.stringify(wantSidebar), JSON.stringify(sidebar));
  check(`${width}: each step's first panel is headed by its step's full title`,
    JSON.stringify(await page.$$eval(".panel", els => els.filter((e, i) => e.dataset.panel !== "advanced" &&
        !(i > 0 && els[i - 1].dataset.panel === e.dataset.panel))
      .map(e => [e.dataset.panel, e.querySelector("h2").textContent]))) ===
    JSON.stringify(CNBSteps.map(s => [s.id, s.title])));
  const greyed = await page.$$eval('.section-link[aria-disabled="true"]', els =>
    els.map(e => [e.dataset.section, e.title, getComputedStyle(e).opacity < 1]));
  check(`${width}: with no key signature and no clef, steps 7, 8, 9 and 11 are greyed with their reasons`,
    JSON.stringify(greyed) === JSON.stringify([
      ["ks-custom-symbols", "Choose Custom marks in step 6 to design your own symbols.", true],
      ["ks-designer", "Show a key signature in step 6 first.", true],
      ["ks-preview", "Show a key signature in step 6 first.", true],
      ["clef-placement", "Choose or import a clef in step 10 first.", true]]), JSON.stringify(greyed));
  let refused = true;
  for (const id of GREYED) {
    // Forced: Playwright waits for an aria-disabled link to be enabled.
    await page.click(`.section-link[data-section="${id}"]`, { force: true });
    if (JSON.stringify(await visiblePanels(page)) !== '["notehead-height"]') refused = false;
  }
  check(`${width}: a greyed step does not open`, refused, JSON.stringify(await visiblePanels(page)));
  await page.screenshot({ path: path.join(SHOT_DIR, `app-default-${width}.png`), fullPage: true });

  // ── The general notehead height (session 39) ──
  // The page opens on conventional noteheads (session 75): the crotchet's
  // height is every notehead's, the semibreve and breve in their proportions.
  await setField(page, ".cnb-nhp-general-height", "4");
  const sized = JSON.parse(await page.textContent("#state-json"));
  const def = sized.noteheadRules.find(r => r.match.pitchClasses === "all" && r.match.durations === "all");
  const crotchet = sized.shapes["conventional-crotchet"];
  const sizedRules = sized.noteheadRules.filter(r => "heightSemis" in r.apply);
  check(`${width}: a height of 4 semitones is carried by the Default rule, the width at the shape's ratio, and by the semibreve and breve rules`,
    def.apply.heightSemis === 4 && def.apply.widthSemis === Math.round(4 * crotchet.naturalWidth / crotchet.naturalHeight * 1e4) / 1e4 &&
    JSON.stringify(sizedRules.map(r => [r.match.durations, r.apply.heightSemis])) === JSON.stringify([["all", 4], [["semibreve"], 4], [["breve"], 4]]),
    JSON.stringify(sizedRules.map(r => r.apply)));
  const want = 4 * canvasConfig(sized, "medium").display.pxPerSemi;
  const boxes = await page.evaluate((naturalHeight) =>
    [...document.querySelectorAll(".cnb-pvd-preview .note-slice > g:not(.cnb-ledger-set) > path:first-child")]
      .map(p => p.getBoundingClientRect().height / p.getBBox().height * naturalHeight), crotchet.naturalHeight);
  check(`${width}: every canvas notehead is drawn 4 semitones tall (${want} px at Medium)`,
    boxes.length === 26 && boxes.every(h => Math.abs(h - want) < 0.5),
    `${boxes.length} heads, ${Math.min(...boxes).toFixed(2)}–${Math.max(...boxes).toFixed(2)} px`);
  await page.click(".cnb-nhp-general-reset");
  const reset = JSON.parse(await page.textContent("#state-json"));
  check(`${width}: The shape's own height writes no size`,
    reset.noteheadRules.every(r => !("heightSemis" in r.apply) && !("widthSemis" in r.apply)) &&
    (await page.inputValue(".cnb-nhp-general-height")) === "2");

  // ── One panel at a time ──
  let onePanel = true;
  let sideways = [];
  for (const name of [...OPEN_BY_DEFAULT.slice(1), OPEN_BY_DEFAULT[0]]) {
    await openSection(page, name);
    const shown = await visiblePanels(page);
    const current = await page.$$eval(".section-link.on", els => els.map(e => e.dataset.section));
    if (JSON.stringify(shown) !== JSON.stringify([name]) || JSON.stringify(current) !== JSON.stringify([name])) {
      onePanel = false;
    }
    const s = await layout(page);
    if (s.pageScrollWidth > s.pageWidth) sideways.push(name);
  }
  check(`${width}: each step shows its own panel and no other, and marks itself current`, onePanel);
  check(`${width}: no step makes the page scroll sideways`, sideways.length === 0, JSON.stringify(sideways));

  // ── Next and Back (session 63, design §2.2) ──
  const walk = async (button) => {
    const seen = [(await visiblePanels(page))[0]];
    while (await page.$(`#step-bar .${button}`)) {
      await page.click(`#step-bar .${button}`);
      seen.push((await visiblePanels(page))[0]);
    }
    return seen;
  };
  await openSection(page, "notehead-height");
  const forward = await walk("step-next");
  const steps = OPEN_BY_DEFAULT.filter(id => id !== "advanced");
  check(`${width}: Next walks every available step in order, skipping the greyed ones, and stops at Export`,
    JSON.stringify(forward) === JSON.stringify(steps), JSON.stringify(forward));
  const backward = await walk("step-back");
  check(`${width}: Back walks them in reverse to Notehead height`,
    JSON.stringify(backward) === JSON.stringify([...steps].reverse()), JSON.stringify(backward));
  await openSection(page, "ks-symbol-type");
  const bar = await page.$$eval("#step-bar button", els => els.map(e => e.textContent));
  check(`${width}: the bar names the steps it opens by number and title: from step 6, Back to 5, Import this part… and Next to 10`,
    JSON.stringify(bar) === JSON.stringify(["← 5. Noteheads", "Import this part…", "10. Clef symbol import and sizing →"]), JSON.stringify(bar));
  await openSection(page, "advanced");
  check(`${width}: Advanced has no step bar`, await page.$eval("#step-bar", e => e.hidden));

  // ── By keyboard ──
  await page.focus('.section-link[data-section="staff"]');
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  const byKey = await visiblePanels(page);
  await page.focus("#step-bar .step-next");
  await page.keyboard.press("Enter");
  const nextByKey = await visiblePanels(page);
  check(`${width}: a step opens by keyboard (Tab to its link, Enter), and so does Next`,
    JSON.stringify(byKey) === '["pitch"]' && JSON.stringify(nextByKey) === '["ledger-lines"]',
    JSON.stringify({ byKey, nextByKey }));

  // ── The step bar stays in the window while the page scrolls ──
  await openSection(page, "noteheads");
  await page.evaluate(() => window.scrollTo(0, 0));
  const sticky = await page.evaluate(() => {
    const r = document.querySelector("#step-bar .step-bar-inner").getBoundingClientRect();
    return { top: r.top, bottom: r.bottom, view: innerHeight, page: document.documentElement.scrollHeight };
  });
  check(`${width}: with the page taller than the window, the step bar is at the bottom of the window`,
    sticky.page > sticky.view && sticky.bottom <= sticky.view + 0.5 && sticky.top > sticky.view / 2, JSON.stringify(sticky));

  // ── The canvas in each step ──
  let canvasRight = true;
  for (const id of OPEN_BY_DEFAULT) {
    await openSection(page, id);
    if ((await canvasShown(page)) === OWN_CANVAS.includes(id)) canvasRight = false;
  }
  check(`${width}: the staff canvas is hidden in steps 6 and 10 and shown in every other open step and Advanced`, canvasRight);
  await openSection(page, "notehead-height");

  // ── Each section's preview (session 26, design §6) ──
  const marks = () => page.evaluate(() => ({
    focus: document.querySelector(".cnb-pvd-preview").classList.contains("cnb-pvd-focus-ledgers"),
    spots: document.querySelectorAll(".cnb-pvd-preview .ledger-spot").length,
    ledgered: [...document.querySelectorAll(".cnb-pvd-preview .pc-col")]
      .filter(c => c.dataset.ledgers !== "0").map(c => c.dataset.pc),
  }));
  await openSection(page, "ledger-lines");
  let m = await marks();
  check(`${width}: Staff extensions and gap ledgers marks the canvas, draws the candidate spots and says which columns draw ledger lines`,
    m.focus && m.spots > 0 && m.ledgered.includes("0") && !m.ledgered.includes("5"), JSON.stringify(m));
  await openSection(page, "clef-symbol");
  m = await marks();
  check(`${width}: leaving Staff extensions and gap ledgers removes the marks and spots`, !m.focus && m.spots === 0, JSON.stringify(m));
  const partial = (id) => page.evaluate((hostId) => {
    const host = document.getElementById(hostId);
    return [...host.querySelectorAll(".cnb-pvd-partial .pc-col")].map(c => c.dataset.pc).join(",");
  }, id);
  check(`${width}: the Clef panel shows a partial staff of C, C♯ and D`,
    (await partial("clef-preview-host")) === "0,1,2", await partial("clef-preview-host"));
  check(`${width}: the Key signature panel shows a partial staff of C, C♯ and D`,
    (await partial("key-signature-preview-host")) === "0,1,2", await partial("key-signature-preview-host"));
  // Step 10's Time signature card (session 100): under the clef's, its two
  // pictures inside the card, and the page not scrolling sideways.
  const timeSig = await page.evaluate(() => {
    const host = document.getElementById("time-signature-host");
    const card = host.closest(".panel");
    const clefCard = document.getElementById("clef-preview-host").closest(".panel");
    const c = card.getBoundingClientRect();
    const pictures = [...host.querySelectorAll(".cnb-tse-picture")].map(p => p.getBoundingClientRect());
    return {
      shown: !card.hidden && card.offsetParent !== null,
      below: clefCard.getBoundingClientRect().bottom <= c.top + 0.5,
      pictures: pictures.length,
      inside: pictures.every(r => r.left >= c.left - 0.5 && r.right <= c.right + 0.5 && r.width > 0),
      signatures: host.querySelectorAll("g.cnb-time-signature").length,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
    };
  });
  check(`${width}: step 10 shows the Time signature card under the clef's, its two pictures inside it, a signature in each, and no sideways scroll`,
    timeSig.shown && timeSig.below && timeSig.pictures === 2 && timeSig.inside && timeSig.signatures === 2 &&
    timeSig.overflow <= 0, JSON.stringify(timeSig));
  await page.locator("#time-signature-host").screenshot({ path: path.join(SHOT_DIR, `panel-time-signature-${width}.png`) });
  // The partial staffs draw the duration the canvas shows (Show, session 75):
  // conventional minims are hollow, drawn with a white cut-out.
  // Since session 79 the canvas is hidden in the Clef steps, so its Show is
  // used from Export, where it shows.
  await openSection(page, "export");
  const hollows = () => page.evaluate(() => ["clef-preview-host", "key-signature-preview-host"]
    .map(id => document.getElementById(id).querySelectorAll("path.cnb-hollow").length));
  await page.click('.cnb-pvd-duration-pill[data-duration="minim"]');
  const minims = await hollows();
  check(`${width}: Show › Minims draws the Clef and Key signature panels' partial staffs in minims`,
    minims.every(n => n > 0), JSON.stringify(minims));
  await page.click('.cnb-pvd-duration-pill[data-duration="crotchet"]');
  check(`${width}: Show › Crotchets draws them in crotchets again`,
    (await hollows()).every(n => n === 0) && (await partial("clef-preview-host")) === "0,1,2" && (await partial("key-signature-preview-host")) === "0,1,2",
    (await partial("clef-preview-host")) + " / " + (await partial("key-signature-preview-host")));

  // ── The staff editor's three mounts stay in step (session 26) ──
  const stateJson = async () => JSON.parse(await page.textContent("#state-json"));
  await openSection(page, "ledger-lines");
  await page.click('#ledger-editor-host [data-ledger-mode="automatic"]');
  let cfg = await stateJson();
  check(`${width}: Gap ledgers › Regular spacing writes the automatic spot (C, by proximity)`,
    JSON.stringify(cfg.ledgers.templates) === JSON.stringify([{ semiWithinOctave: 0, triggerPCs: [], triggerMode: "proximity" }]) &&
    cfg.ledgers.proximityRule === true, JSON.stringify(cfg.ledgers.templates));
  await openSection(page, "staff");
  await page.click('#staff-editor-host [data-pattern-key="custom"]');
  await page.click('#staff-editor-host .cnb-sre-pc-toggle[data-pc="0"]');   // lines on C, E and G♯: spacing 4, no spot left
  cfg = await stateJson();
  check(`${width}: a Core staff edit keeps Regular spacing and its gap ledgers follow the pattern`,
    JSON.stringify(cfg.staff.semitonePattern) === "[0,4,8]" && cfg.ledgers.templates.length === 0 &&
    await page.evaluate(() => document.querySelector('#ledger-editor-host [data-ledger-mode="automatic"]').classList.contains("on")),
    JSON.stringify(cfg.ledgers));
  check(`${width}: Advanced has no Staff line overrides panel (session 34: the lines are the engine's)`,
    (await page.$$("#staff-overrides-host, #staff-line-overrides")).length === 0);

  // ── The Export section edits the notation's name and file suffix ──
  await openSection(page, "export");
  await page.fill('.cnb-cex-meta-field[data-meta="configName"] .cnb-cex-meta-input', "Lines on C");
  await page.fill('.cnb-cex-meta-field[data-meta="fileSuffix"] .cnb-cex-meta-input', "-LinesOnC");
  cfg = await stateJson();
  check(`${width}: Export › Name and File suffix write meta, the top bar and the file name follow`,
    cfg.meta.configName === "Lines on C" && cfg.meta.fileSuffix === "-LinesOnC" &&
    (await page.textContent("#config-name")) === "Lines on C" &&
    (await page.textContent(".cnb-cex-filename")) === "linesonc.ly", JSON.stringify(cfg.meta));
  check(`${width}: the Export section names the preview-only settings once`,
    (await page.$$eval(".cnb-cex-preview-only", els => els.length)) === 1);
  await openSection(page, "staff");

  // ── Kite 4-369 through Open ──
  await page.setInputFiles("#open-file", KITE);
  await page.waitForFunction(() => document.getElementById("topbar-status").textContent.startsWith("Opened"));
  check(`${width}: Open loads Kite 4-369 and the top bar names it`,
    (await page.textContent("#config-name")).includes("Kite 4-369"), await page.textContent("#config-name"));
  l = await layout(page);
  check(`${width}: Kite 4-369 is ${EXPECTED_ROWS.kite[width]} row(s) of the 13 pitch columns at Medium`,
    l.systems === EXPECTED_ROWS.kite[width] && l.cards === 13 && !l.overflow, JSON.stringify(l));
  check(`${width}: the page does not scroll sideways (Kite)`, l.pageScrollWidth <= l.pageWidth, JSON.stringify(l));
  check(`${width}: the checks indicator shows the loaded config's state`,
    /^(No problems|\d+ (warning|error)s?)$/.test((await page.textContent("#checks-indicator")).trim()),
    await page.textContent("#checks-indicator"));
  await page.screenshot({ path: path.join(SHOT_DIR, `app-kite-${width}.png`), fullPage: true });

  // ── Step 4, Staff extensions and gap ledgers (session 95, lines-beyond-the-staff design §5.2) ──
  {
    const live = async () => JSON.parse(await page.textContent("#state-json"));
    const host = "#ledger-editor-host";
    const pics = (name) => page.$$eval(`${host} .cnb-sre-pictures[data-choice="${name}"] .cnb-sre-picture`,
      els => els.map(e => ({ on: e.classList.contains("on"), svg: !!e.querySelector("svg.cnb-passage") })));
    const continued = () => page.$$eval(".cnb-pvd-preview .cnb-continued-line", els => els.length);
    await openSection(page, "ledger-lines");
    const heading = await page.textContent('[data-panel="ledger-lines"] .card-head h2');
    const ext = await page.evaluate((h) => ({
      none: document.querySelector(`${h} [data-ledger-mode="none"]`)?.classList.contains("on"),
      on: document.querySelector(`${h} [data-beyond-staff="octave-pattern"]`)?.classList.contains("on"),
      hold: !!document.querySelector(`${h} .cnb-sre-pictures[data-choice="gapLedgersHold"]`),
      strip: document.querySelectorAll(`${h} .cnb-sre-strip-run svg`).length,
    }), host);
    check(`${width}: step 4 is headed Staff extensions and gap ledgers; Kite 4-369 has Gap ledgers None and Staff extensions on`,
      heading === "Staff extensions and gap ledgers" && ext.none && ext.on, JSON.stringify({ heading, ext }));
    const [show, floating] = [await pics("reveal"), await pics("floating")];
    check(`${width}: Show and floating draw two pictures each, the default outlined, and no hold row (Kite has no gap ledgers)`,
      [show, floating].every(r => r.length === 2 && r.every(c => c.svg) && r[0].on && !r[1].on) && !ext.hold,
      JSON.stringify({ show, floating, hold: ext.hold }));
    check(`${width}: the strip draws a run above and a run below the core staff`, ext.strip === 2, String(ext.strip));
    const before = await continued();
    await page.click(`${host} .cnb-sre-pictures[data-choice="reveal"] .cnb-sre-picture[data-value="line"]`);
    await page.waitForTimeout(150);
    const afterReveal = await live();
    const after = await continued();
    check(`${width}: a click on One line at a time writes ledgers.reveal "line" and the canvas redraws its continued lines`,
      afterReveal.ledgers.reveal === "line" && after !== before && after > 0, JSON.stringify({ before, after, reveal: afterReveal.ledgers.reveal }));
    await page.focus(`${host} .cnb-sre-pictures[data-choice="floating"] .cnb-sre-picture[data-value="wait"]`);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(100);
    check(`${width}: Enter on a focused card chooses it (floating: waits)`,
      (await live()).ledgers.floating === "wait" &&
      await page.evaluate((h) => document.querySelector(`${h} .cnb-sre-pictures[data-choice="floating"] .cnb-sre-picture[data-value="wait"]`).classList.contains("on"), host));
    await page.click(`${host} [data-line-style="custom"]`);
    const fields = await page.$$eval(`${host} .cnb-sre-custom-style input`, els => els.map(e => e.className));
    await setField(page, `${host} .cnb-sre-custom-thickness`, "0.15");
    const styled = (await live()).ledgers.lineStyle;
    check(`${width}: Custom… opens its four fields, and a thickness typed writes lineStyle`,
      fields.length === 4 && styled && styled.thickness === 0.15 && styled.length === 2 && styled.join === true,
      JSON.stringify({ fields, styled }));
    l = await layout(page);
    check(`${width}: the page does not scroll sideways in step 4`, l.pageScrollWidth <= l.pageWidth, JSON.stringify(l));
    await page.screenshot({ path: path.join(SHOT_DIR, `app-step4-kite-${width}.png`), fullPage: true });
    await page.click(`${host} [data-beyond-staff="ledgers"]`);
    const ord = await live();
    const left = await page.evaluate((h) => ({
      rows: document.querySelectorAll(`${h} .cnb-sre-pictures`).length,
      strip: document.querySelectorAll(`${h} .cnb-sre-strip`).length,
      style: document.querySelectorAll(`${h} [data-line-style]`).length,
    }), host);
    check(`${width}: Ordinary ledger lines removes the five fields and hides the rows, the line style and the strip`,
      ["beyondStaff", "reveal", "floating", "gapLedgersHold", "lineStyle"].every(k => !(k in ord.ledgers)) &&
      left.rows === 0 && left.strip === 0 && left.style === 0, JSON.stringify({ ledgers: Object.keys(ord.ledgers), left }));
    await page.setInputFiles("#open-file", OVAL_3_48);
    await page.waitForFunction(() => document.getElementById("config-name").textContent.includes("Oval-3-48"));
    await page.waitForTimeout(150);
    check(`${width}: Oval-3-48, whose gap ledgers can hold a note, shows the hold row`,
      (await pics("gapLedgersHold")).length === 2);
    l = await layout(page);
    check(`${width}: the page does not scroll sideways in step 4 (Oval-3-48)`, l.pageScrollWidth <= l.pageWidth, JSON.stringify(l));
    await page.screenshot({ path: path.join(SHOT_DIR, `app-step4-oval-3-48-${width}.png`), fullPage: true });
    await page.setInputFiles("#open-file", KITE);
    await page.waitForFunction(() => document.getElementById("config-name").textContent.includes("Kite 4-369"));
  }

  // ── A notehead selected (session 27, mock-up 2) ──
  await openSection(page, "noteheads");
  await selectNotehead(page, 1);
  await page.evaluate(() => window.scrollTo(0, 0));
  const geo = await page.evaluate(() => {
    const box = (sel) => document.querySelector(sel).getBoundingClientRect();
    const [canvas, panel, design] = [box(".canvas-card"), box("#notehead-panel-card"), box('[data-panel="noteheads"]')];
    return { canvasBottom: canvas.bottom, panelTop: panel.top, panelBottom: panel.bottom, designTop: design.top,
      sameWidth: Math.abs(canvas.width - panel.width) < 1 && Math.abs(panel.width - design.width) < 1 };
  });
  check(`${width}: the notehead panel docks under the canvas at its width, with the choice of design under it`,
    geo.panelTop >= geo.canvasBottom && geo.designTop >= geo.panelBottom && geo.sameWidth, JSON.stringify(geo));
  check(`${width}: C♯ is outlined`,
    JSON.stringify(await page.$$eval(".cnb-pvd-preview .pc-col.cnb-pvd-selected", els => els.map(e => +e.dataset.pc))) === "[1]");
  l = await layout(page);
  check(`${width}: the notehead panel does not make the page scroll sideways`, l.pageScrollWidth <= l.pageWidth, JSON.stringify(l));
  await page.screenshot({ path: path.join(SHOT_DIR, `app-notehead-${width}.png`), fullPage: true });
  await page.keyboard.press("Escape");
  check(`${width}: Esc closes the notehead panel`, await page.isHidden("#notehead-panel-card"));
  await openSection(page, "staff");

  // ── Twinline in the Pitch section (session 28, mock-up 3) ──
  await page.setInputFiles("#open-file", TWINLINE);
  await page.waitForFunction(() => document.getElementById("topbar-status").textContent === "Opened twinline-compact.json");
  await openSection(page, "pitch");
  l = await layout(page);
  const strips = await page.evaluate(() => ({
    pitchMode: document.querySelector(".cnb-preview-display").classList.contains("cnb-pvd-pitch-mode"),
    strips: document.querySelectorAll(".cnb-pvd-preview .label-col").length,
    middles: document.querySelectorAll(".cnb-pvd-preview .label-col .staff-middle").length,
    nudges: document.querySelectorAll(".cnb-pp-nudge").length,
  }));
  check(`${width}: Pitch shows Twinline in pitch mode, with a label strip and middle line on each of its ${l.systems} row(s)`,
    strips.pitchMode && l.systems >= 1 && strips.strips === l.systems && strips.middles === l.systems && strips.nudges === 12,
    JSON.stringify({ ...strips, systems: l.systems }));
  check(`${width}: the Pitch section does not make the page scroll sideways`, l.pageScrollWidth <= l.pageWidth, JSON.stringify(l));
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.screenshot({ path: path.join(SHOT_DIR, `app-pitch-${width}.png`), fullPage: true });
  await openSection(page, "staff");
  check(`${width}: leaving Pitch turns pitch mode off`,
    !(await page.$eval(".cnb-preview-display", e => e.classList.contains("cnb-pvd-pitch-mode"))));

  // ── The kept panels, for the screenshot check (session 26) ──
  if (width === 1440) {
    for (const name of ["staff", "ledger-lines", "clef-symbol", "ks-symbol-type", "export"]) {
      await openSection(page, name);
      await page.waitForTimeout(100);
      await page.screenshot({ path: path.join(SHOT_DIR, `panel-${name}.png`), fullPage: true });
    }

    // ── The Clef and Key signature previews at work (session 30) ──
    // Here Kite without its clef and key signature gets a glyph clef, then
    // keys and a signature for a key chosen on the canvas, and each panel's
    // partial staff must draw its gutter before it is shot.
    const plainKite = JSON.parse(await readFile(KITE, "utf8"));
    delete plainKite.clef;
    delete plainKite.keys;
    await page.setInputFiles("#open-file", {
      name: "kite-plain.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(plainKite), "utf8"),
    });
    await page.waitForFunction(() => document.getElementById("topbar-status").textContent === "Opened kite-plain.json");
    const gutterWidth = (host, col) => page.evaluate(([h, c]) => {
      const el = document.querySelector(`#${h} .cnb-pvd-partial .${c}`);
      return el ? el.getBoundingClientRect().width : 0;
    }, [host, col]);
    await openSection(page, "clef-symbol");
    await page.setInputFiles(".cnb-cle-file", {
      name: "clef.svg", mimeType: "image/svg+xml", buffer: Buffer.from(SAMPLE_CLEF_SVG, "utf8"),
    });
    await page.waitForFunction(() => document.querySelector(".cnb-cle-import-status").textContent.includes("Imported"));
    await page.waitForTimeout(100);
    const clefGutter = await gutterWidth("clef-preview-host", "clef-col");
    check("1440: with a glyph clef on, the Clef panel's partial staff draws the clef in its gutter",
      clefGutter > 0 && (await page.$$eval("#clef-preview-host .cnb-clef", els => els.length)) === 1, String(clefGutter));
    await page.screenshot({ path: path.join(SHOT_DIR, "panel-clef-glyph.png"), fullPage: true });

    // One button on the canvas turns on the default signature (session 36),
    // drawn for the key picked there (C major), with no key defined; step 6
    // then shows it (session 63). The canvas is hidden in the Clef steps
    // (session 79), so the button is used from Export.
    await openSection(page, "export");
    await page.click(".canvas-card .cnb-pvd-signature-on");
    await openSection(page, "ks-symbol-type");
    await page.waitForTimeout(100);
    const keysigGutter = await gutterWidth("key-signature-preview-host", "keysig-col");
    const keysOn = JSON.parse(await page.textContent("#state-json")).keys;
    check("1440: the canvas button turns keys and the scale-stack signature on, the Key signature panel follows, and its partial staff draws C major's signature in its gutter",
      keysOn.enabled === true && keysOn.keySignature.enabled === true && keysOn.keySignature.style === "notehead-chords" &&
      keysOn.definitions.length === 0 &&
      await page.evaluate(() =>
        document.querySelector(".cnb-kse-keys-enable-check").checked &&
        document.querySelector(".cnb-kse-sig-enable-check").checked &&
        !document.querySelector(".canvas-card .cnb-pvd-signature-on")) &&
      keysigGutter > 0 && (await page.$$eval("#key-signature-preview-host .keysig-col .cnb-key-signature-separator", els => els.length)) === 1 &&
      (await page.$$eval(".canvas-card .cnb-pvd-preview .keysig-col", els => els.length)) >= 1,
      String(keysigGutter));
    await page.screenshot({ path: path.join(SHOT_DIR, "panel-key-signature-key.png"), fullPage: true });

    // ── Steps 8 and 9 open with a signature shown, step 7 with Custom marks,
    // each without the whole staff (sessions 63, 65) ──
    const greyedNow = () => page.$$eval('.section-link[aria-disabled="true"]', els => els.map(e => [e.dataset.section, e.title]));
    const noteheadsGreyed = await greyedNow();
    await openSection(page, "ks-symbol-type");
    page.once("dialog", d => d.accept());
    await page.click('[data-panel="ks-symbol-type"] .cnb-kse-start-card[data-start="custom"]');
    const opened = [];
    for (const id of ["ks-custom-symbols", "ks-designer", "ks-preview"]) {
      await openSection(page, id);
      opened.push([(await visiblePanels(page))[0], await canvasShown(page)]);
      await page.screenshot({ path: path.join(SHOT_DIR, "panel-" + id + ".png"), fullPage: true });
    }
    check("1440: with the signature shown, steps 8 and 9 are no longer greyed; step 7 waits for Custom marks, its reason saying so, and opens once they are chosen; each opens without the staff canvas",
      JSON.stringify(noteheadsGreyed) === JSON.stringify([["ks-custom-symbols", "Choose Custom marks in step 6 to design your own symbols."]]) &&
      JSON.stringify(opened) === JSON.stringify([["ks-custom-symbols", false], ["ks-designer", false], ["ks-preview", false]]) &&
      (await page.$$('.section-link[aria-disabled="true"]')).length === 0, JSON.stringify({ noteheadsGreyed, opened }));
    await page.click("#undo-config");
    await openSection(page, "ks-symbol-type");
    await page.uncheck('[data-panel="ks-symbol-type"] .cnb-kse-sig-enable-check');
    await page.click('.section-link[data-section="ks-designer"]', { force: true });
    check("1440: turning the signature off in step 6 greys steps 7–9 again",
      JSON.stringify(await visiblePanels(page)) === '["ks-symbol-type"]' &&
      JSON.stringify(await page.$$eval('.section-link[aria-disabled="true"]', els => els.map(e => e.dataset.section))) ===
        '["ks-custom-symbols","ks-designer","ks-preview"]');
    await page.check('[data-panel="ks-symbol-type"] .cnb-kse-sig-enable-check');
    await openSection(page, "staff");

    // ── The checks list speaks to a designer (session 31, mock-up 4) ──
    // The same plain Kite with keys on, C and A minor defined (the same notes) and a rule
    // for A minor only: the engraving cannot tell the two keys apart
    // (session 34), so the one warning says so in a designer's words, and
    // its link opens the Key signature section.
    // The signature is off: its stacked kites touch, a warning of their own.
    const kiteInG = structuredClone(plainKite);
    kiteInG.keys = { ...(kiteInG.keys || {}), enabled: true, definitions: [
      { name: "C", pitchClasses: [0, 2, 4, 5, 7, 9, 11] },
      { name: "A minor", pitchClasses: [9, 11, 0, 2, 4, 5, 7] },
    ] };
    kiteInG.noteheadRules.push({ name: "In A minor, A is blue", priority: 99,
      match: { pitchClasses: [9], durations: "all", keys: ["A minor"] }, apply: { color: "#0000FF" } });
    await page.setInputFiles("#open-file", {
      name: "kite-in-g.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(kiteInG), "utf8"),
    });
    await page.waitForFunction(() => document.getElementById("topbar-status").textContent === "Opened kite-in-g.json");
    check("1440: two keys with the same notes, drawn differently, give the checks indicator 1 warning",
      (await page.textContent("#checks-indicator")).trim() === "1 warning", await page.textContent("#checks-indicator"));
    await page.click("#checks-indicator");
    const item = await page.evaluate(() => {
      const el = document.querySelector("#checks-list .checks-item.warn");
      return el && { text: el.querySelector("p").textContent, link: el.querySelector(".checks-link")?.textContent };
    });
    check("1440: the checks list says the warning in a designer's words, with an Open Advanced link (the keys for notehead rules)",
      item && item.text === "The keys “C”, “A minor” have the same notes, so LilyPond cannot tell them apart: " +
        "it engraves them all as “A minor” does." && item.link === "Open Advanced", JSON.stringify(item));
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: path.join(SHOT_DIR, "checks-list-1440.png") });
    await page.click("#checks-list .checks-link");
    const followed = await page.evaluate(() => ({
      listHidden: document.getElementById("checks-list").hidden,
      shown: [...document.querySelectorAll(".panel")].filter(e => !e.hidden).map(e => e.dataset.panel),
      keysOpen: document.getElementById("keys-for-rules").open,
    }));
    check("1440: Open Advanced closes the list and opens Advanced at the keys for notehead rules",
      followed.listHidden && JSON.stringify(followed.shown) === '["advanced"]' && followed.keysOpen, JSON.stringify(followed));

    // ── Two more staves to start from (session 32) ──
    // The default config with Regular spacing gap ledgers, so each preset's canvas
    // draws the ledgers its spacing gives (3-5-7-9: C♯ and B).
    await page.setInputFiles("#open-file", {
      name: "default.json", mimeType: "application/json",
      buffer: Buffer.from(JSON.stringify(CNBConfig.createDefault()), "utf8"),
    });
    await page.waitForFunction(() => document.getElementById("topbar-status").textContent === "Opened default.json");
    await openSection(page, "ledger-lines");
    await page.click('#ledger-editor-host [data-ledger-mode="automatic"]');
    for (const [key, pattern, spots] of [["2-4-6-8-10", [2, 4, 6, 8, 10], [0]], ["3-5-7-9", [3, 5, 7, 9], [1, 11]]]) {
      await openSection(page, "staff");
      await page.click(`#staff-editor-host [data-pattern-key="${key}"]`);
      await page.waitForTimeout(100);
      const chosen = await stateJson();
      check(`1440: choosing the ${key} preset writes its pattern, midpoint 12, spacing 2 and its Regular spacing gap ledgers`,
        JSON.stringify(chosen.staff.semitonePattern) === JSON.stringify(pattern) && chosen.staff.midpoint === 12 &&
        chosen.staff.semitonesPerStaffSpace === 2 &&
        JSON.stringify(chosen.ledgers.templates.map(t => t.semiWithinOctave)) === JSON.stringify(spots),
        JSON.stringify({ staff: chosen.staff.semitonePattern, ledgers: chosen.ledgers.templates }));
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({ path: path.join(SHOT_DIR, `panel-staff-${key}.png`), fullPage: true });
    }
    await page.click('#staff-editor-host [data-pattern-key="4-8"]');
    check("1440: choosing 4-8 again restores the default staff",
      JSON.stringify((await stateJson()).staff.semitonePattern) === "[4,8]");
    await openSection(page, "staff");
  }

  // ── The Size is the browser's: it survives a reload and leaves the file alone ──
  const before = await page.textContent("#state-json");
  await page.click('.cnb-pvd-size-option[data-size="small"]');
  const after = await page.textContent("#state-json");
  check(`${width}: choosing a Size changes nothing in the config`, before === after);
  await page.reload();
  await page.waitForSelector(".cnb-pvd-preview .pc-col");
  l = await layout(page);
  check(`${width}: the chosen Size survives a reload (Small)`, l.size === "small", String(l.size));
  check(`${width}: at Small the default config is one row`, l.systems === 1, JSON.stringify(l));

  // ── The stems' place and the hollow's colour (session 105) ──
  // Advanced › Durations and engine offers Stem, Middle or Side, only where
  // every shape in use has stems for both; a pick moves every stem, and one
  // undo puts them back. Every stem is drawn before its noteheads.
  const drawn = () => page.evaluate(() => {
    const slice = document.querySelector('.canvas-card .cnb-pvd-preview .pc-col[data-pc="0"] .note-slice');
    const kids = [...slice.children];
    const stem = kids.findIndex(k => k.tagName === "line");
    const heads = kids.flatMap((k, i) => (k.tagName === "g" && k.getAttribute("class") !== "cnb-ledger-set" ? [i] : []));
    const head = kids[heads[0]].getBoundingClientRect(), line = kids[stem].getBoundingClientRect();
    return { behind: stem >= 0 && heads.length > 0 && heads.every(i => stem < i),
      off: Math.abs((line.left + line.right) / 2 - (head.left + head.right) / 2) / head.width };
  });
  const stemRow = "#props-editor-host .cnb-cpe-row-stem-place";
  const stemOn = () => page.$$eval(`${stemRow} .cnb-cpe-stem-option`, els => els.map(e => [e.textContent, e.classList.contains("selected")]));
  await openAdvanced(page, "Durations and engine");
  check(`${width}: a shape with one set of stems: Durations and engine has no Stem row, and no Hollow colour while False hollow is off`,
    !(await page.$(stemRow)) && !(await page.$(".cnb-cpe-row-false-hollow-color")) && !(await page.$(".cnb-cpe-stems-behind-heads")));
  const both = CNBConfig.createDefault();
  Object.assign(both.shapes["crotchet-minim"], {
    anchorsPlace: "middle",
    anchors: { crotchetUp: { x: 0, y: 0 }, crotchetDown: { x: 0, y: 0 } },
    otherAnchors: both.shapes["crotchet-minim"].anchors,
  });
  await page.setInputFiles("#open-file", { name: "both.cnb.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(both)) });
  await page.waitForSelector(stemRow, { state: "attached" });
  await openAdvanced(page, "Durations and engine");
  const middle = await drawn();
  check(`${width}: opened with both places, Stem shows Middle on, directly above False hollow, the stem at the notehead's middle and behind it`,
    JSON.stringify(await stemOn()) === '[["Middle",true],["Side",false]]' && middle.behind && middle.off < 0.02 &&
    !!(await page.$(`${stemRow} + .cnb-cpe-row-false-hollow`)) && (await page.isVisible(stemRow)), JSON.stringify([await stemOn(), middle]));
  await page.click(`${stemRow} [data-place="side"]`);
  const side = await drawn();
  const picked = JSON.parse(await page.textContent("#state-json")).shapes["crotchet-minim"];
  check(`${width}: Side swaps the shape's two sets and the canvas's stem moves to the notehead's side, still behind it`,
    JSON.stringify(await stemOn()) === '[["Middle",false],["Side",true]]' && picked.anchorsPlace === "side" &&
    picked.otherAnchors.crotchetUp.x === 0 && side.behind && side.off > 0.3, JSON.stringify([picked.anchorsPlace, side]));
  await page.click("#props-editor-host .cnb-cpe-false-hollow");
  await page.fill("#props-editor-host .cnb-cpe-false-hollow-color", "#f4ecd8");
  check(`${width}: with False hollow on, Hollow colour shows under it and a pick reaches the config`,
    !!(await page.$(".cnb-cpe-row-false-hollow + .cnb-cpe-row-false-hollow-color")) &&
    JSON.parse(await page.textContent("#state-json")).engine.falseHollowColor === "#f4ecd8");
  await page.screenshot({ path: path.join(SHOT_DIR, `app-stem-place-${width}.png`), fullPage: true });
  for (let i = 0; i < 3; i++) await page.click("#undo-config");
  const undone = JSON.parse(await page.textContent("#state-json"));
  check(`${width}: three undos take back the colour, the false hollow and the place, one each, and Stem shows Middle again`,
    undone.engine.falseHollowColor === "#ffffff" && undone.engine.falseHollow === false &&
    undone.shapes["crotchet-minim"].anchorsPlace === "middle" && (await page.isDisabled("#undo-config")) === false &&
    JSON.stringify(await stemOn()) === '[["Middle",true],["Side",false]]' && (await drawn()).off < 0.02);
  // A notehead given a shape with one set takes the choice away.
  await openSection(page, "noteheads");
  page.once("dialog", d => d.accept());   // it asks before replacing the rules
  await page.click('[data-design="conventional"] .cnb-nhd-pick');
  check(`${width}: conventional noteheads, with one set of stems each, take the Stem row away`, !(await page.$(stemRow)));

  await context.close();
}

check("NO console or page errors", consoleErrors.length === 0, consoleErrors.join(" | "));

await browser.close();
server.close();

console.log(results.join("\n"));
console.log(`\n${results.length - failCount}/${results.length} checks passed`);
console.log(`Screenshots: ${SHOT_DIR}`);
process.exit(failCount === 0 ? 0 : 1);
