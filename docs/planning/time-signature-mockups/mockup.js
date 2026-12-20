/**
 * mockup.js: the time-signature mock-ups (session 100). Step 10 as the app
 * mounts it today (the clef editor's "symbol" part and the clef's preview),
 * then the proposed Time signature card: Size and Placement, and a picture
 * of the staff's opening drawn with the real modules, CNBTimeSignature
 * (cnb/src/cnb-time-signature.js) among them.
 *
 * The picture is composed here as the build would compose it in
 * CNBCollection: the clef column, the key signature's column ending 1.15
 * staff spaces after its ink, a time-signature column holding the signature
 * and the 2 staff spaces after it to the first note's centre (engine
 * spacing, cnb-key-signature.js), then the first note's card, over one
 * staff.
 */
import { CNBConfig } from "../../../cnb/src/cnb-config.js";
import { CNBGrid } from "../../../cnb/src/cnb-grid.js";
import { CNBStaff } from "../../../cnb/src/cnb-staff.js";
import { CNBClef } from "../../../cnb/src/cnb-clef.js";
import { CNBCard } from "../../../cnb/src/cnb-card.js";
import { CNBCollection } from "../../../cnb/src/cnb-collection.js";
import { CNBKeySignature } from "../../../cnb/src/cnb-key-signature.js";
import { CNBTimeSignature } from "../../../cnb/src/cnb-time-signature.js";
import { CNBConfigIO } from "../../../cnb/ui/config-io.js";
import { CNBClefEditor } from "../../../cnb/ui/clef-editor.js";
import { CNBBuiltinClefs } from "../../../cnb/ui/builtin-clefs.js";
import { CNBPreviewDisplay } from "../../../cnb/ui/preview-display.js";

const NS = "http://www.w3.org/2000/svg";
const KEY = { tonic: 7, mode: "major" };          // G major, picked as on the canvas
const FIRST_NOTE = 7;                             // the first note: G
const FOUR_FOUR = 1.7135;                         // the 4/4 width the key signature's spacing assumes (emmentaler-26)
const VARIANTS = [
  { note: "As LilyPond sets it: both fields left as they are.", ts: { sizeSemis: null, centreSemis: null } },
  { note: "The trial's: Size 10 semitones, Placement −3 (its centre 3 semitones below the middle).",
    ts: { sizeSemis: 10, centreSemis: -3 } },
];

const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

/** A gutter column as CNBCollection builds one: label spacers round a grid-high slice. */
function column(grid, width, draw) {
  const col = el("div");
  col.style.width = width + "px";
  col.style.flex = "0 0 auto";
  const top = el("div");
  top.style.height = grid.topLabelHeight + "px";
  const slice = document.createElementNS(NS, "svg");
  slice.setAttribute("width", String(Math.max(width, 1)));
  slice.setAttribute("height", String(grid.svgHeight));
  slice.style.display = "block";
  slice.style.overflow = "visible";
  draw(slice);
  const bottom = el("div");
  bottom.style.height = grid.bottomLabelHeight + "px";
  col.append(top, slice, bottom);
  return col;
}

/** The staff's opening: clef, key signature, the time signature, the first note. */
function opening(config, fraction) {
  const picked = CNBPreviewDisplay.withKey(config, KEY);
  const drawn = CNBPreviewDisplay.displayConfig(picked.config, "medium");
  const grid = CNBGrid.create(drawn, CNBCollection.gridRange([FIRST_NOTE], drawn, ["crotchet"], picked.name));
  const px = grid.pxPerSemi;
  const space = CNBStaff.staffSpacePx(drawn, grid);
  const clefWidth = CNBClef.gutterWidth(drawn, px);
  const head = CNBCard.headCenterX(drawn, grid, { pc: FIRST_NOTE, duration: "crotchet" });
  const keyWidth = CNBKeySignature.gutterWidth(drawn, px, picked.name, head);
  // The key signature's ink ends (3.15 + the 4/4's width) staff spaces before
  // the note's centre; the time signature starts 1.15 after the ink.
  const keyCol = keyWidth > 0 ? keyWidth + head - (2 + FOUR_FOUR) * space : 0;
  const lead = keyWidth > 0 ? 0 : 1.15 * space;
  const m = CNBTimeSignature.measure(drawn, fraction);
  const tsCol = lead + m.width * space + 2 * space - head;
  const cardWidth = CNBCard.columnWidth(drawn, grid, { pc: FIRST_NOTE, duration: "crotchet" });
  const total = clefWidth + keyCol + tsCol + cardWidth;

  const wrap = el("div", "ts-picture");
  const container = el("div");
  container.style.position = "relative";
  container.style.width = total + "px";
  const bg = document.createElementNS(NS, "svg");
  bg.setAttribute("width", String(total));
  bg.setAttribute("height", String(grid.svgHeight));
  bg.style.position = "absolute";
  bg.style.top = grid.topLabelHeight + "px";
  bg.style.left = "0";
  CNBStaff.render(bg, grid, drawn, total);
  const row = el("div");
  row.style.display = "flex";
  row.style.position = "relative";
  if (clefWidth > 0) row.appendChild(column(grid, clefWidth, svg => CNBClef.render(svg, grid, drawn)));
  if (keyCol > 0) row.appendChild(column(grid, keyCol, svg => CNBKeySignature.render(svg, grid, drawn, picked.name)));
  row.appendChild(column(grid, tsCol, svg => {
    const g = CNBTimeSignature.render(svg, grid, drawn, fraction, lead);
    g.dataset.height = String(m.height * space);
    g.dataset.centre = String(grid.semiToY(drawn.staff.midpoint) - m.centre * space);
  }));
  CNBCard.render(row, grid, drawn, { pc: FIRST_NOTE, duration: "crotchet", key: null });
  container.append(bg, row);
  wrap.append(container, el("div", "ts-picture-caption", `${fraction[0]}/${fraction[1]}`));
  return wrap;
}

/** A Size or Placement row: the dropdown, and the number when one is set. */
function field(label, value, numberLabel, unit) {
  const row = el("div", "ts-row");
  row.appendChild(el("span", "cnb-cle-field-label", label));
  const select = el("select", "cnb-kse-choose");
  for (const [v, text] of [["lilypond", "As LilyPond sets it"], ["semitones", numberLabel]]) {
    const o = el("option", null, text);
    o.value = v;
    select.appendChild(o);
  }
  select.value = value === null ? "lilypond" : "semitones";
  row.appendChild(select);
  if (value !== null) {
    const input = el("input");
    input.type = "number";
    input.step = "0.5";
    input.value = String(value);
    row.append(input, el("span", "ts-unit", unit));
  }
  return row;
}

/** The proposed Time signature card. */
function timeSignatureCard(config) {
  const sps = config.staff.semitonesPerStaffSpace;
  const own = CNBTimeSignature.measure({ ...config, timeSignature: { sizeSemis: null, centreSemis: null } }, [2, 4]);
  const card = el("section", "card panel");
  const headEl = el("div", "card-head");
  headEl.append(el("h2", null, "Time signature"), el("span", "sub", "Its size and its place on the staff"));
  const body = el("div", "card-body clef-step");
  const fields = el("div", "ts-fields");
  fields.append(
    field("Size", config.timeSignature.sizeSemis, "A height of my own…", "semitones"),
    el("div", "ts-hint", `Both digits together. LilyPond's own: ${(own.height * sps).toFixed(1)} semitones, the staff's height.`),
    field("Placement", config.timeSignature.centreSemis, "A height of my own…", "semitones"),
    el("div", "ts-hint", "Its centre, above the staff's middle; negative below. LilyPond's own: on the middle."),
  );
  const pictures = el("div", "ts-pictures");
  pictures.append(opening(config, [2, 4]), opening(config, [6, 8]));
  body.append(fields, pictures);
  card.append(headEl, body);
  return card;
}

/** Step 10's card as the app mounts it today. */
function clefCard(config) {
  const card = el("section", "card panel");
  const headEl = el("div", "card-head");
  headEl.append(el("h2", null, "Clef symbol import and sizing"), el("span", "sub", "A clef at the start of the staff, and its size"));
  const body = el("div", "card-body clef-step");
  const editorHost = el("div");
  const previewHost = el("div");
  body.append(editorHost, previewHost);
  card.append(headEl, body);
  CNBClefEditor.render(editorHost, { config, getConfig: () => config, parts: ["symbol"], view: {} });
  CNBPreviewDisplay.renderPartial(previewHost, config, { part: "clef", duration: "crotchet", key: KEY });
  return card;
}

async function notations() {
  const plain = CNBConfig.createDefault();
  plain.clef = { enabled: true, active: "treble",
    glyphs: { treble: CNBBuiltinClefs.definition(plain, "treble") }, gutter: { paddingH: 12 } };
  plain.keys.enabled = true;
  plain.keys.keySignature.enabled = true;
  const text = await (await fetch("../oval-4-48/oval-4-48.cnb.json")).text();
  const oval = CNBConfigIO.loadFromText(text).config;
  return [
    { title: "The default 4-8 staff, with a treble clef, in G major", config: plain },
    { title: "Oval-4-48 (docs/planning/oval-4-48/oval-4-48.cnb.json), its dozenal clef, in G major", config: oval },
  ];
}

const host = document.getElementById("mock");
for (const { title, config } of await notations()) {
  host.appendChild(el("h3", "notation-title", title));
  host.appendChild(clefCard(config));
  for (const variant of VARIANTS) {
    const c = CNBConfig.clone(config);
    c.timeSignature = { ...variant.ts };
    host.appendChild(el("p", "variant-note", variant.note));
    host.appendChild(timeSignatureCard(c));
  }
}
document.body.dataset.ready = "1";
