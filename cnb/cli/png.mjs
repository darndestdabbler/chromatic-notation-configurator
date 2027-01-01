/**
 * png.mjs — an SVG as a PNG, through Chromium (session 117). The one part of
 * the command that needs a browser: playwright-core and its Chromium, which
 * the browser UAT uses too, and CNB_UAT_CHROMIUM for another Chromium binary.
 */
const INSTALL = "Run `npm install`, then `npx playwright-core install chromium`, at the repository root.";

/** Start Chromium, or throw saying what to install. */
export async function launchChromium() {
  let chromium;
  try {
    ({ chromium } = await import("playwright-core"));
  } catch {
    throw new Error(`playwright-core, which draws the PNG, is not installed. ${INSTALL}`);
  }
  try {
    return await chromium.launch({ executablePath: process.env.CNB_UAT_CHROMIUM || undefined });
  } catch (err) {
    throw new Error(`Chromium, which draws the PNG, did not start (${err.message.split("\n")[0]}). ${INSTALL}`);
  }
}

/** An SVG file's text drawn at twice its size: a Buffer holding the PNG. */
export async function svgToPng(svg) {
  const browser = await launchChromium();
  try {
    const page = await browser.newPage({ deviceScaleFactor: 2 });
    await page.setContent(`<body style="margin:0">${svg}`);
    await page.evaluate(() => document.fonts.ready);
    return await page.locator("body > svg").screenshot();
  } finally {
    await browser.close();
  }
}
