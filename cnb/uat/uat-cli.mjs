/**
 * uat-cli.mjs — the command's drawing is the page's (session 117):
 * `cnb.mjs render` lays the preview out without a browser
 * (cnb/cli/preview-svg.mjs), and this driver opens the same config on the
 * page and compares, piece by piece, where each is drawn. Then it checks the
 * PNG that `render --png` writes.
 *
 * The page's rows are narrowed to their least width, where render draws them;
 * the canvas otherwise stretches its columns to the window.
 *
 * Exit 2 = missing dependency, 1 = check failure, 0 = all passed.
 * Usage: node cnb/uat/uat-cli.mjs
 */
import http from "http";
import os from "os";
import path from "path";
import { spawnSync } from "child_process";
import { mkdtempSync, readFileSync, rmSync } from "fs";
import { readFile } from "fs/promises";
import { fileURLToPath } from "url";
import { launchChromium } from "../cli/png.mjs";
import { previewSvg } from "../cli/preview-svg.mjs";
import { CNBConfigIO } from "../ui/config-io.js";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const CASES = [
  ["cnb/fixtures/kite-4-369-config.json", "all"],          // two rows, clef, signature, tied breves, continued lines
  ["cnb/fixtures/oval-3-48-config.json", "minim"],
  ["cnb/assets/examples/gallery/clairnote-dn.json", "crotchet"],     // one row, a mark-table signature
  ["cnb/assets/examples/gallery/twinline-compact.json", "crotchet"], // a pitch axis
];

const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".ttf": "font/ttf" };
const server = http.createServer(async (req, res) => {
  try {
    const data = await readFile(path.join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname)));
    res.writeHead(200, { "Content-Type": MIME[path.extname(new URL(req.url, "http://x").pathname)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404); res.end();
  }
});
await new Promise(r => server.listen(Number(process.env.CNB_UAT_PORT || 8151), "127.0.0.1", r));

let browser;
try {
  browser = await launchChromium();
} catch (err) {
  console.error(err.message);
  process.exit(2);
}

let failed = 0;
function check(label, ok, detail = "") {
  if (!ok) failed++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${ok || !detail ? "" : `  [${detail}]`}`);
}

/**
 * Every drawn piece under `root`, in order: its kind, its colour and its box
 * from the first staff's corner. A label is its letter's box.
 */
function pieces(root) {
  const from = root.querySelector(".staff-lines-bg .cnb-staff").getScreenCTM();
  const box = r => [r.left - from.e, r.top - from.f, r.right - from.e, r.bottom - from.f];
  const drawn = [...root.querySelectorAll("svg path, svg line, svg rect, svg .pitch-label text")]
    .filter(e => e.closest(".staff-lines-bg, .label-slice, .clef-slice, .keysig-slice, .note-slice") && !e.closest("mask"))
    .map(e => ({ kind: `${e.closest("svg").getAttribute("class")} ${e.tagName}`, color: getComputedStyle(e).fill, box: box(e.getBoundingClientRect()) }));
  const labels = [...root.querySelectorAll(".label-top, .label-bottom")].map(e => {
    const range = document.createRange();
    const text = document.createTreeWalker(e, NodeFilter.SHOW_TEXT).nextNode();
    range.selectNodeContents(text);
    return { kind: `label ${text.data}`, color: "", box: box(range.getBoundingClientRect()) };
  });
  const key = p => [p.kind, Math.round(p.box[1] / 20), p.box[0]];
  return [...drawn, ...labels.sort((a, b) => (key(a) < key(b) ? -1 : 1))];
}

const dir = mkdtempSync(path.join(os.tmpdir(), "cnb-uat-cli-"));
try {
  await Promise.all(CASES.map(async ([file, sample]) => {
    const what = `${path.basename(file)}, ${sample}`;
    const text = readFileSync(path.join(ROOT, file), "utf8");
    const { config } = CNBConfigIO.loadFromText(text);
    const names = config.durations.definitions.map(d => d.name);

    const app = await browser.newPage({ viewport: { width: 1700, height: 1200 } });
    await app.goto(`http://127.0.0.1:${server.address().port}/cnb/index.html`);
    await app.waitForSelector(".cnb-pvd-preview .pc-col");
    await app.setInputFiles("#open-file", { name: "c.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await app.waitForFunction(name => JSON.parse(document.getElementById("state-json").textContent).meta.configName === name, config.meta.configName);
    await app.locator(".cnb-pvd-durations button").nth(sample === "all" ? names.length : names.indexOf(sample)).click();
    await app.evaluate(() => {
      for (const row of document.querySelectorAll(".cnb-pvd-preview .preview-container")) row.style.width = row.style.minWidth;
      return document.fonts.ready;
    });
    const onPage = await app.locator(".cnb-pvd-preview").evaluate(pieces);

    const own = await browser.newPage();
    await own.setContent(`<body style="margin:0">${previewSvg(config, sample)}`);
    await own.evaluate(() => document.fonts.ready);
    const drawn = await own.locator("body > svg").evaluate(pieces);

    check(`${what}: the same pieces (${drawn.length})`, drawn.length > 100 && drawn.length === onPage.length, `${onPage.length} on the page`);
    const apart = drawn.flatMap((p, i) => {
      const q = onPage[i];
      if (!q) return [];
      const most = Math.max(...p.box.map((v, k) => Math.abs(v - q.box[k])));
      return p.kind !== q.kind || p.color !== q.color || most > 1 ? [`${p.kind} ${p.color} ${p.box} / ${q.kind} ${q.color} ${q.box}`] : [];
    });
    check(`${what}: each of one kind and colour, within a pixel of its place on the page`, apart.length === 0, `${apart.length} apart: ${apart[0]}`);
    await app.close();
    await own.close();
  }));

  const out = path.join(dir, "kite.png");
  const run = spawnSync(process.execPath, ["cnb/cli/cnb.mjs", "render", CASES[0][0], out, "--png"], { cwd: ROOT, encoding: "utf8", timeout: 60000 });
  check("render --png exits 0", run.status === 0, run.stderr);
  const png = readFileSync(out);
  const { config } = CNBConfigIO.loadFromText(readFileSync(path.join(ROOT, CASES[0][0]), "utf8"));
  const [, width, height] = previewSvg(config).match(/ width="([\d.]+)" height="([\d.]+)"/).map(Number);
  check("the PNG is the drawing at twice its size", png.toString("latin1", 1, 4) === "PNG" &&
    Math.abs(png.readUInt32BE(16) - 2 * width) <= 2 && Math.abs(png.readUInt32BE(20) - 2 * height) <= 2,
    `${png.readUInt32BE(16)} × ${png.readUInt32BE(20)} for ${width} × ${height}`);
} finally {
  rmSync(dir, { recursive: true, force: true });
  await browser.close();
  server.close();
}
console.log(failed ? `\n${failed} checks failed.` : "\nAll checks passed.");
process.exitCode = failed ? 1 : 0;
