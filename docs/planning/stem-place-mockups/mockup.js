/**
 * mockup.js: the Stem and Hollow colour rows proposed for the common
 * properties editor (session 105). Each state is the editor itself, drawn by
 * CNBCommonPropsEditor, with the proposed rows put in; the cards are
 * CNBCollection's.
 */
import { CNBConfig } from "../../../cnb/src/cnb-config.js";
import { CNBCollection } from "../../../cnb/src/cnb-collection.js";
import { CNBCommonPropsEditor } from "../../../cnb/ui/common-props-editor.js";

const mock = document.getElementById("mock");

function el(tag, className, text, parent) {
  const e = document.createElement(tag);
  if (className) e.className = className;
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
}

function row(label, control, note) {
  const r = el("div", "cnb-cpe-engine-row");
  el("span", "cnb-cpe-engine-label", label, r);
  r.appendChild(control);
  if (note) el("span", "note", note, r);
  return r;
}

/** The Stem row's control: kind "buttons" or "dropdown"; place null = shapes at different places. */
function stemControl(kind, place) {
  if (kind === "buttons") {
    const box = el("div", "mock-buttons");
    for (const [value, text] of [["middle", "Middle"], ["side", "Side"]]) {
      el("button", "cnb-cpe-mode-option" + (value === place ? " selected" : ""), text, box);
    }
    return box;
  }
  const select = el("select");
  if (!place) el("option", "", "Select…", select);
  for (const text of ["Middle", "Side"]) el("option", "", text, select).selected = text.toLowerCase() === place;
  return select;
}

function drawState(kind, title, { stem = false, place = null, falseHollow = false, colour = "#ffffff" }) {
  const box = el("div", "state", undefined, mock);
  el("h3", "", title, box);
  const config = CNBConfig.createDefault();
  config.engine.falseHollow = falseHollow;
  const { root } = CNBCommonPropsEditor.render(box, { config });
  root.querySelector(".cnb-cpe-durations").remove();
  root.querySelector(".cnb-cpe-row-stems-behind-heads")?.remove();
  root.querySelector(".cnb-cpe-stems-behind-heads-hint")?.remove();
  const hollow = root.querySelector(".cnb-cpe-row-false-hollow");
  if (stem) hollow.before(row("Stem", stemControl(kind, place), place ? "" : "The shapes in use differ"));
  if (falseHollow) {
    const input = el("input");
    input.type = "color";
    input.value = colour;
    hollow.after(row("Hollow colour", input, "The colour of the page the score is printed on"));
  }
}

for (const text of ["A. Two buttons", "B. A dropdown"]) el("h2", "", text, mock);
const STATES = [
  ["Both places in every shape, False hollow off", { stem: true, place: "middle" }],
  ["The side chosen, False hollow on, a cream page", { stem: true, place: "side", falseHollow: true, colour: "#f4ecd8" }],
  ["Shapes in use at different places: a pick puts them all there", { stem: true }],
];
for (const [title, state] of STATES) for (const kind of ["buttons", "dropdown"]) drawState(kind, title, state);

el("h2", "wide", "A shape with one set of stems (every notation today): no Stem row", mock);
drawState("buttons", "False hollow off", {});
drawState("buttons", "False hollow on", { falseHollow: true });

el("h2", "wide", "What the choice draws: every stem behind its notehead", mock);
const pictures = el("div", "state pictures wide", undefined, mock);
for (const [text, up] of [["Middle", { x: 0, y: 0 }], ["Side", null]]) {
  const config = CNBConfig.createDefault();
  config.engine.stemsBehindHeads = true;
  if (up) {
    for (const k of ["crotchetUp", "crotchetDown", "minimUp", "minimDown"]) config.shapes["crotchet-minim"].anchors[k] = up;
  }
  const picture = el("div", "picture", undefined, pictures);
  el("p", "", text, picture);
  CNBCollection.render(picture, CNBConfig.merge(config, { display: { pxPerSemi: 10 } }), { pitchClasses: [0, 1, 6, 7], durations: ["crotchet"] });
}
document.body.dataset.ready = "1";
