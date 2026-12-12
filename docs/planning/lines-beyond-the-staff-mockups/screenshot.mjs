/**
 * screenshot.mjs: screenshots the lines-beyond-the-staff mock-ups
 * (index.html, session 93) into shots/:
 *
 *   editor-staff-<w>.png, editor-ledgers-<w>.png  the steps at 1440 and 1280 px
 *                                                 (1280 with Line style's Custom… open)
 *   cards-<fixture>.png, music-<fixture>.png      at 3200 px wide
 *   decision-<name>.png                           decisions.html, the figures
 *                                                 for the operator's decisions
 *   final-<step>-<w>.png                          final.html, the steps as decided
 *                                                 (design §5), at 1440 and 1280 px
 *                                                 (1280 with Line style's Custom… open)
 *
 *   node docs/planning/lines-beyond-the-staff-mockups/screenshot.mjs [page]
 *
 * With a page (index.html, decisions.html or final.html), only its shots.
 *
 * Serves the repository root in-process (the mock-ups import cnb/src and
 * cnb/ui modules and read cnb/fixtures) and finds Chromium the way the UAT
 * drivers do: CNB_UAT_CHROMIUM, else the newest chromium-* in the
 * ms-playwright cache. Needs `npm install`. Fails on a page error or a
 * section wider than its page. Adapted from the ledger-models mock-ups'
 * script (session 91).
 */
import http from "http";
import os from "os";
import path from "path";
import { readFile, mkdir } from "fs/promises";
import { existsSync, readdirSync } from "fs";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "..", "..");
const FIXTURES = ["kite-4-369", "oval-4-369", "oval-3-3579", "oval-3-48"];
const RUNS = [
  { width: 1440, query: "", shots: [["editor-staff", "editor-staff-1440"], ["editor-ledgers", "editor-ledgers-1440"]] },
  { width: 1280, query: "?custom", shots: [["editor-staff", "editor-staff-1280"], ["editor-ledgers", "editor-ledgers-1280"]] },
  { width: 3200, query: "", shots: FIXTURES.flatMap(f => [[`cards-${f}`, `cards-${f}`], [`music-${f}`, `music-${f}`]]) },
  { width: 2300, page: "decisions.html", query: "", fitContent: true,
    shots: ["guides", "head", "float", "strip", "references", "keysig", "trigger", "steps"].map(d => [`decision-${d}`, `decision-${d}`]) },
  ...[[1440, ""], [1280, "?custom"]].map(([width, query]) => ({ width, page: "final.html", query,
    shots: ["core", "extensions-kite-4-369", "extensions-oval-3-48"].map(s => [`final-${s}`, `final-${s}-${width}`]) })),
];
const ONLY = process.argv[2];
const PORT = Number(process.env.CNB_MOCKUP_PORT || 8163);

const { chromium } = createRequire(import.meta.url)("playwright-core");

function findChromium() {
  if (process.env.CNB_UAT_CHROMIUM) return process.env.CNB_UAT_CHROMIUM;
  const cache = process.platform === "win32"
    ? path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "ms-playwright")
    : process.platform === "darwin"
      ? path.join(os.homedir(), "Library", "Caches", "ms-playwright")
      : path.join(os.homedir(), ".cache", "ms-playwright");
  if (!existsSync(cache)) return null;
  const subs = ["chrome-win64/chrome.exe", "chrome-win/chrome.exe",
    "chrome-mac/Chromium.app/Contents/MacOS/Chromium", "chrome-linux/chrome"];
  const revs = readdirSync(cache).filter(d => /^chromium-\d+$/.test(d))
    .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
  for (const rev of revs) for (const sub of subs) {
    const exe = path.join(cache, rev, sub);
    if (existsSync(exe)) return exe;
  }
  return null;
}

const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript",
  ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml",
  ".woff2": "font/woff2", ".ttf": "font/ttf" };

const server = http.createServer(async (req, res) => {
  const file = path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!file.startsWith(ROOT)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }).end(body);
  } catch { res.writeHead(404).end(); }
});

const exe = findChromium();
if (!exe) { console.error("No Chromium: set CNB_UAT_CHROMIUM or run `npx playwright install chromium`."); process.exit(2); }

await new Promise(r => server.listen(PORT, r));
const browser = await chromium.launch({ executablePath: exe });
let failed = 0;
try {
  await mkdir(path.join(HERE, "shots"), { recursive: true });
  for (const run of RUNS) {
    if (ONLY && (run.page || "index.html") !== ONLY) continue;
    const page = await browser.newPage({ viewport: { width: run.width, height: 900 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    const consoleErrors = [];   // reported only if the page never finishes (a 404 favicon is not a failure)
    page.on("console", m => { if (m.type() === "error") consoleErrors.push(m.text()); });
    await page.goto(`http://localhost:${PORT}/docs/planning/lines-beyond-the-staff-mockups/${run.page || "index.html"}${run.query}`);
    try {
      await page.waitForSelector("body[data-ready], body[data-error]", { timeout: 60000 });
    } catch (e) {
      throw new Error(`${run.page || "index.html"} never finished drawing: ${[...errors, ...consoleErrors].join("; ") || e.message}`);
    }
    const pageError = await page.evaluate(() => document.body.dataset.error);
    if (pageError) errors.push(pageError);
    for (const [id, name] of run.shots) {
      const over = await page.evaluate(i => {
        const s = document.getElementById(i);
        return Math.max(s.scrollWidth - s.clientWidth, s.getBoundingClientRect().right - window.innerWidth);
      }, id);
      if (run.fitContent) {
        // A figure is shot to its content's width, not the page's.
        await page.evaluate(i => { const s = document.getElementById(i); s.style.width = "max-content"; }, id);
      }
      if (over > 1) { console.log(`#${id} @ ${run.width}: OVERFLOW ${over}px`); failed++; }
      const out = path.join(HERE, "shots", `${name}.png`);
      await page.locator(`#${id}`).screenshot({ path: out });
      console.log(`#${id} @ ${run.width}: ${path.relative(ROOT, out)}`);
    }
    if (errors.length) { console.log(`ERRORS @ ${run.width}: ${errors.join("; ")}`); failed++; }
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
