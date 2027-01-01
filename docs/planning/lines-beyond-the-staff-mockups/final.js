/**
 * final.js — the editor's steps as the operator decided them (2026-12-12,
 * design §5), each drawn at the page's width so that screenshot.mjs shoots
 * them at 1440 and 1280 px (shots/final-*-<w>.png; ?custom opens Line
 * style's Custom…):
 *
 *   final-core                       step 2, Core staff (§5.1), Kite 4-369
 *   final-extensions-kite-4-369      step 4, Staff extensions and gap ledgers
 *                                    (§5.2), on a notation with no gap ledgers
 *   final-extensions-oval-3-48       the same step on Oval-3-48, its gap
 *                                    ledger at C, so the gap ledgers' rows and
 *                                    the gapLedgersHold choice show
 *
 * Each choice is a row of picture cards drawn from the notation being edited
 * with rule.js's options (§5.3); where a choice changes no note of the
 * notation, its pictures are alike and a line says so. The canvas draws the
 * cards with the defaults.
 */
import { CNBConfigIO } from "../../../cnb/ui/config-io.js";
import { CNBStaffRuleEditor } from "../../../cnb/ui/staff-rule-editor.js";
import { linesFor } from "./rule.js";
import { system, el, segmented, field, shell, canvasCard, stepCard, customControls } from "./mockup.js";

const SIDEBAR = 280;
const notes = semis => semis.map(s => [s, 1]);

/** The sidebar's labels in the decided words. */
function renameSteps(app) {
  for (const s of app.querySelectorAll(".step-label")) {
    if (s.textContent === "Staff") s.textContent = "Core staff";
    if (s.textContent === "Ledger lines") s.textContent = "Staff extensions and gap ledgers";
  }
  return app;
}

/** A choice drawn as small pictures, one under each option, the chosen one outlined. */
function pictureChoice(options, on, draw) {
  const g = el("div", "pic-choice");
  for (const o of options) {
    const card = el("div", o === on ? "pic on" : "pic");
    card.appendChild(el("div", "pic-label", o));
    card.appendChild(draw(o));
    g.appendChild(card);
  }
  return g;
}

/** Whether two rule options give every note the same lines. */
function alike(config, semis, a, b) {
  const key = o => JSON.stringify(semis.map(s => linesFor(config, s, o.reveal || "group", o)));
  return key(a) === key(b);
}

/** Step 2, Core staff (§5.1): the staff's pattern, as now, and nothing beyond it. */
function coreStep(section, config, width) {
  const { card, body } = stepCard("Core staff", "The lines always drawn");
  const host = el("div");
  CNBStaffRuleEditor.render(host, { config, parts: ["staff"] });
  body.appendChild(host);
  section.appendChild(renameSteps(shell(config, "staff", card, canvasCard(config, "group", width - SIDEBAR))));
}

/**
 * Step 4, Staff extensions and gap ledgers (§5.2), for one notation.
 * show, floating, hold: the notes each choice's pictures draw.
 */
function extensionsStep(section, config, { show, floating, hold }, custom, width) {
  const { card, body } = stepCard("Staff extensions and gap ledgers",
    "The lines a note takes where the core staff has none: in its gaps, and beyond it");
  const hasGapLedgers = (config.ledgers.templates || []).length > 0;

  // Gap ledgers: the step's Automatic / My own rules, in the decided words.
  const gaps = el("div", "mock-beyond first");
  gaps.appendChild(el("h3", "mock-h", "Gap ledgers"));
  const gapField = field("Gap ledgers", segmented(["None", "Regular spacing", "Custom…"], hasGapLedgers ? "Custom…" : "None"),
    "Short ledger lines in the gaps between the staff's line groups, in every octave, to help read a note there.");
  if (hasGapLedgers) {
    const host = el("div");
    CNBStaffRuleEditor.render(host, { config, parts: ["ledgers"] });
    const mode = host.querySelector(".cnb-sre-ledger-mode");
    if (mode) mode.replaceWith(gapField); else host.prepend(gapField);
    const t = host.querySelector(".cnb-sre-ledgers > .cnb-sre-title");
    if (t) t.textContent = "Custom gap ledgers";
    const h = host.querySelector(".cnb-sre-ledgers-staff-hint");
    if (h) h.remove();
    gaps.appendChild(host);
  } else {
    gaps.appendChild(gapField);
  }
  body.appendChild(gaps);

  // Staff extensions.
  const ext = el("div", "mock-beyond");
  ext.appendChild(el("h3", "mock-h", "Staff extensions"));
  ext.appendChild(field("Above and below the core staff", segmented(["Ordinary ledger lines", "Staff extensions"],
    "Staff extensions"), "Notes take the staff's own lines, in their line groups, as if the staff went on."));

  const mini = (semis, opts) =>
    system(config, notes(semis), { style: "staff", px: 4, numbers: "names", linesOf: s => linesFor(config, s, opts.reveal || "group", opts) });
  const sameNote = "This notation has no note these choices change here, so the two pictures are alike.";

  const SHOW = ["A whole line group at a time", "One line at a time"];
  ext.appendChild(field("Show", pictureChoice(SHOW, SHOW[0],
    o => mini(show, { reveal: o === SHOW[1] ? "line" : "group" }))));

  const FLOAT = ["brings in the next line group", "waits until it reaches the next group"];
  const floatAlike = alike(config, floating, { floatReveals: true }, { floatReveals: false });
  ext.appendChild(field("A note floating in the gap, its notehead touching no line",
    pictureChoice(FLOAT, FLOAT[0], o => mini(floating, { floatReveals: o === FLOAT[0] })),
    floatAlike ? sameNote : "Inside the staff, C at 12 floats the same way."));

  if (hasGapLedgers) {
    const HOLD = ["holds the note: the next group waits", "does not count"];
    const holdAlike = alike(config, hold, { guidesHoldBack: true }, { guidesHoldBack: false });
    ext.appendChild(field("A gap ledger the notehead touches",
      pictureChoice(HOLD, HOLD[0], o => mini(hold, { guidesHoldBack: o === HOLD[0] })),
      holdAlike ? sameNote : "Shown only when the notation has gap ledgers."));
  }

  const style = custom ? "Custom…" : "Like the staff lines";
  const styleField = field("Line style", segmented(["Like the staff lines", "Like ledger lines", "Custom…"], style),
    custom ? null : "Thin, and joined across neighbouring notes. Follows the staff lines' thickness and colour.");
  if (custom) styleField.appendChild(customControls());
  ext.appendChild(styleField);

  // The strip (§4.2): the engraving's joined lines, which the cards cannot show.
  const strip = el("div", "mock-strip");
  strip.appendChild(el("div", "cnb-sre-hint", "How the engraving draws them, beside each other (the canvas's cards show one note each):"));
  const up = [[21, .5], [22, .5], [24, .5], [26, .5], [27, .5], [29, .5], [30, .5], [33, .5]];
  const down = up.map(([s, d]) => [24 - s, d]);
  const row = el("div", "mock-strip-row");
  const st = custom ? "thin" : "staff";
  row.appendChild(system(config, up, { reveal: "group", style: st, px: 6 }));
  row.appendChild(system(config, down, { reveal: "group", style: st, px: 6 }));
  strip.appendChild(row);
  ext.appendChild(strip);
  body.appendChild(ext);

  section.appendChild(renameSteps(shell(config, "ledger-lines", card, canvasCard(config, "group", width - SIDEBAR))));
}

async function draw() {
  const custom = new URLSearchParams(location.search).has("custom");
  const width = window.innerWidth;
  const configs = {};
  for (const f of ["kite-4-369", "oval-3-48"]) {
    const text = await (await fetch(`../../../cnb/fixtures/${f}-config.json`)).text();
    configs[f] = CNBConfigIO.loadFromText(text).config;
  }
  coreStep(document.getElementById("final-core"), configs["kite-4-369"], width);
  extensionsStep(document.getElementById("final-extensions-kite-4-369"), configs["kite-4-369"],
    { show: [-7, -4, -1], floating: [-2, -1, 0, 1, 2] }, custom, width);
  extensionsStep(document.getElementById("final-extensions-oval-3-48"), configs["oval-3-48"],
    { show: [-6, -4, -2], floating: [-2, -1, 0, 1, 2], hold: [-2, -1, 0, 1, 2] }, custom, width);
  document.body.dataset.ready = "true";
}

draw().catch(e => { document.body.dataset.error = e.message; throw e; });
