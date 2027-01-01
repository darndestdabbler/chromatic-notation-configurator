/**
 * preview-svg.mjs — the page's preview of a config as one SVG file, without a
 * browser (session 117).
 *
 * The preview's own renderers run on the tests' stub document
 * (cnb/tests/svg-stub.js), and this module does what the browser does with
 * what they build: it lays the rows out (one or two, as the page does in a wide
 * window, each at its narrowest, where no column stretches) and writes the HTML labels as SVG text. The label
 * style is cnb/ui/app.css's, and the label font is inside the file.
 * cnb/uat/uat-cli.mjs holds the drawing to the page's canvas.
 */
import { readFileSync } from "node:fs";
import { CNBCollection } from "../src/cnb-collection.js";
import { CNBPreviewDisplay } from "../ui/preview-display.js";
import { withDomStub } from "../tests/svg-stub.js";

const FONT = new URL("../assets/fonts/oswald-variable.ttf", import.meta.url);

// app.css: the page's colours and font, and the spaces around the rows.
const PAGE = { ink: "#5b5d63", strip: "#f9f8f5", line: "#e2e0da", font: "system-ui, 'Segoe UI', Roboto, sans-serif" };
const CANVAS_WIDTH = 1198;   // the staff canvas in a wide window
const MARGIN = 16;
const ROW_GAP = 24;          // between two durations, and the two rows of one
const CAPTION = { size: 14, height: 24.3 };   // a 20.3 px line and 4 px below it

const escape = text => String(text).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const px = value => parseFloat(value);
const attributes = attrs => Object.entries(attrs).map(([k, v]) => ` ${k}="${escape(v)}"`).join("");
const find = (el, name) => el.children.find(c => (c.className ?? c.attrs.class) === name);

/** An SVG element of the stub document as text, with more attributes. */
function write(el, more = {}) {
  const inside = el.textContent === undefined ? el.children.map(c => write(c)).join("") : escape(el.textContent);
  return `<${el.tag}${attributes({ ...el.attrs, ...more })}>${inside}</${el.tag}>`;
}

/** A card's label, the letter and its smaller sharp, centred on x in a box. */
function label(div, x, top) {
  const [card] = div.children;
  const size = px(card.style.fontSize);
  const [letter, sharp] = card.children;
  // Oswald's letters stand 0.452 em below the middle of their line.
  const y = top + px(div.style.height) / 2 + 0.452 * size;
  const raised = sharp && px(sharp.style.fontSize) * size;
  return `<text class="${div.className}"${attributes({ x, y, "text-anchor": "middle", "font-size": size,
    "font-family": card.style.fontFamily, "font-weight": card.style.fontWeight, fill: card.style.color })}>` +
    escape(letter.textContent) +
    (sharp ? `<tspan${attributes({ "font-size": raised, dy: px(sharp.style.top) * raised })}>${escape(sharp.textContent)}</tspan>` : "") +
    "</text>";
}

/**
 * A gutter's width in a row `width` px wide. The key signature's is the one
 * CSS gives as max(0px, min(calc(P - Q * 100%), M)) (cnb-collection.js); its
 * slice, wider than that, draws on into the first card's column.
 */
function gutterWidth(gutter, width) {
  const numbers = gutter.style.width.match(/[\d.]+(e-?\d+)?/g).map(Number);
  if (numbers.length === 1) return numbers[0];
  const [, p, q, , most] = numbers;
  return Math.max(0, Math.min(p - q * width, most));
}

/** One row of cards at its narrowest: { svg, width, height }. */
function row(container) {
  const grid = find(container, "pc-columns");
  const columns = grid.children;
  const staff = columns.find(c => c.attrs.class === "staff-lines-bg");
  const cards = columns.filter(c => c.className === "pc-col");
  const gutters = columns.filter(c => c !== staff && !cards.includes(c));
  const width = px(container.style.minWidth);
  const top = px(staff.style.marginTop);
  const sliceOf = column => column.children.find(c => c.tag === "svg");
  const height = top + px(staff.attrs.height) + px(cards[0].children.at(-1).style.height);

  const out = [`<rect${attributes({ width, height, fill: container.style.background })}/>`];
  let x = 0;
  const placed = gutters.map(gutter => {
    const slice = sliceOf(gutter);
    const at = x;
    x += gutterWidth(gutter, width);
    const strip = gutter.className === "label-col";
    return (strip ? `<rect${attributes({ x: at, width: x - at, height, fill: PAGE.strip })}/>` +
      `<rect${attributes({ x: x - 1, width: 1, height, fill: PAGE.line })}/>` : "") +
      write(slice, { x: at, y: top, ...(strip ? { overflow: "visible" } : {}) });
  });
  // The cards' tracks: repeat(slots, minmax(least, most)), most px or 1fr.
  const [, slots, least, most] = grid.style.gridTemplateColumns.match(/repeat\((\d+), minmax\(([\d.]+)px, (.+)\)\)$/);
  const columnWidth = Math.min((width - x) / slots, most === "1fr" ? Infinity : Math.max(px(least), px(most)));
  const strip = gutters.find(g => g.className === "label-col");
  const staffX = strip ? px(sliceOf(strip).attrs.width) : 0;
  out.push(write(staff, { x: staffX, y: top, width: x + cards.length * columnWidth - staffX }), ...placed);
  for (const card of cards) {
    const slice = sliceOf(card);
    const middle = x + columnWidth / 2;
    out.push(label(card.children[0], middle, 0),
      write(slice, { x: middle - px(slice.attrs.width) / 2, y: top }),
      label(card.children.at(-1), middle, height - px(card.children.at(-1).style.height)));
    x += columnWidth;
  }
  return { svg: out.join("\n"), width, height };
}

/** The samples the preview can show: each duration, and all of them. */
export function samples(config) {
  return [...CNBPreviewDisplay.durationNames(config), "all"];
}

/**
 * The preview of a loaded config, at the page's default size and key.
 * @param {object} config
 * @param {string} [sample]  one of samples(config); the first, which the page
 *        shows, when left out
 * @returns {string} an SVG file
 */
export function previewSvg(config, sample) {
  const names = CNBPreviewDisplay.durationNames(config);
  const state = CNBPreviewDisplay.defaultState(config);
  if (sample) state.durations = sample === "all" ? names : [sample];
  const options = CNBPreviewDisplay.buildOptions(config, state);
  const drawn = CNBPreviewDisplay.displayConfig(CNBPreviewDisplay.withKey(config, state.key).config, CNBPreviewDisplay.DEFAULT_SIZE);
  const rows = CNBPreviewDisplay.rowsFor(drawn, options, CANVAS_WIDTH);
  const preview = withDomStub(host => CNBCollection.render(host, drawn, { ...options, fluid: true, rows, labelStrip: true }));

  let y = MARGIN;
  let widest = 0;
  const body = [];
  for (const duration of preview.children) {
    const caption = find(duration, "cnb-duration-caption");
    const containers = duration.children.filter(c => c !== caption);
    if (body.length > 0) y += ROW_GAP;
    if (caption) {
      body.push(`<text${attributes({ x: MARGIN, y: y + 10.15 + 0.452 * CAPTION.size, "font-size": CAPTION.size,
        "font-family": caption.style.fontFamily, fill: caption.style.color })}>${escape(caption.textContent)}</text>`);
      y += CAPTION.height;
    }
    containers.forEach((container, i) => {
      if (i > 0) y += ROW_GAP;
      const { svg, width, height } = row(container);
      body.push(`<g transform="translate(${MARGIN},${y})">\n${svg}\n</g>`);
      y += height;
      widest = Math.max(widest, width);
    });
  }
  const size = { width: widest + 2 * MARGIN, height: y + MARGIN };
  return `<svg xmlns="http://www.w3.org/2000/svg"${attributes({ ...size, viewBox: `0 0 ${size.width} ${size.height}` })}>
<title>${escape(config.meta?.configName || "Notation preview")}</title>
<style>@font-face { font-family: "Oswald"; font-weight: 200 700; src: url("data:font/ttf;base64,${readFileSync(FONT, "base64")}") format("truetype"); }
.pitch-label text { fill: ${PAGE.ink}; font-family: ${PAGE.font}; }</style>
<rect width="100%" height="100%" fill="#ffffff"/>
${body.join("\n")}
</svg>
`;
}
