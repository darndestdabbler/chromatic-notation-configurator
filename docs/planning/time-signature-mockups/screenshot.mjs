/**
 * screenshot.mjs: screenshots the time-signature mock-ups (index.html) at
 * 1440 and 1280 px wide, the whole page each time, into
 * shots/step-10-1440.png and shots/step-10-1280.png.
 *
 *   node docs/planning/time-signature-mockups/screenshot.mjs
 *
 * Serves the repository root in-process (the mock-ups import cnb/src and
 * cnb/ui modules) and finds Chromium the way the UAT drivers do:
 * CNB_UAT_CHROMIUM, else the newest chromium-* in the ms-playwright cache.
 * Needs `npm install`. Adapted from the clef-size mock-ups' script. Checks
 * that each drawn signature is as high, and centred as low, as
 * CNBTimeSignature.measure says, and that the page has no sideways scroll.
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
const WIDTHS = [1440, 1280];
const PORT = Number(process.env.CNB_MOCKUP_PORT || 8161);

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
  for (const width of WIDTHS) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(`http://localhost:${PORT}/docs/planning/time-signature-mockups/index.html`);
    await page.waitForSelector("body[data-ready]", { timeout: 20000 });
    await page.evaluate(() => document.fonts.ready);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    // Each signature's drawn digits, against measure: the ink is within the
    // stencil's box, so it is no higher and its middle within a px or two.
    const sigs = await page.evaluate(() => [...document.querySelectorAll("g.cnb-time-signature")].map(g => {
      const box = g.getBoundingClientRect();
      const svg = g.ownerSVGElement.getBoundingClientRect();
      return { ink: box.height, inkMiddle: box.top - svg.top + box.height / 2,
        height: Number(g.dataset.height), centre: Number(g.dataset.centre) };
    }));
    if (sigs.length !== 8) { console.log(`EXPECTED 8 SIGNATURES, GOT ${sigs.length}`); failed++; }
    for (const [i, s] of sigs.entries()) {
      if (!(s.ink <= s.height + 0.5 && s.ink >= s.height * 0.9) || !(Math.abs(s.inkMiddle - s.centre) < 2)) {
        console.log(`SIGNATURE ${i} @ ${width}: ink ${s.ink.toFixed(2)} px, middle ${s.inkMiddle.toFixed(2)}; measure ${s.height.toFixed(2)}, ${s.centre.toFixed(2)}`);
        failed++;
      }
    }
    const out = path.join(HERE, "shots", `step-10-${width}.png`);
    await page.screenshot({ path: out, fullPage: true });
    console.log(`${sigs.length} signatures checked; ${width} px: ${path.relative(ROOT, out)}`);
    if (overflow > 0) console.log(`HORIZONTAL OVERFLOW ${overflow}px at ${width}`);
    if (errors.length) console.log(`ERRORS: ${errors.join("; ")}`);
    if (errors.length || overflow > 0) failed++;
    await page.close();
  }
} finally {
  await browser.close();
  server.close();
}
process.exit(failed ? 1 : 0);
