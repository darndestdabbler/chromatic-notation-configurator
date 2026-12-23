/**
 * notehead-panel.js — the notehead panel (session 27)
 *
 * A click on a notehead selects its pitch class and opens this panel,
 * docked under the canvas (design docs/planning/notehead-first-editor-design.md
 * §2). It edits the look of the selected noteheads, and every change goes
 * through the look table and its inference (notehead-inference.js): the
 * panel changes the rows of the selected pitch classes and hands the host
 * writeBack(config, table), so the rules always follow from the noteheads.
 *
 * The panel has three columns:
 *   - the first selected notehead drawn alone at the Large size, and, with
 *     one notehead selected, "This notehead is: C ▾", which renames it
 *     (session 28, §4.1);
 *   - its look: colour (swatches of the colours in use, None, a colour input,
 *     and the Suggested colours help, session 37),
 *     fill (Solid or Hollow), shape (the config's shapes, then the built-in
 *     ones, the point of the shape that sits on the pitch, then Import from
 *     SVG) and size (height and width in semitones, with an aspect-ratio
 *     lock);
 *   - with one notehead selected, its nudge (the Pitch section's control,
 *     session 28) when the pitch axis can show nudges; and the side step,
 *     shown only when the pitch axis puts the notehead on a neighbour's spot.
 * A marker says when a rule for particular durations or keys also changes
 * the notehead (§5.5); those rules are edited in Advanced.
 *
 * The panel says how to use it on many noteheads (session 38): a hint under
 * the head on adding (Shift+click or Ctrl+click) and clearing the selection.
 * A look is given to many noteheads by selecting them; Give this look to,
 * which copied a look to a choice of noteheads, went in session 42, since
 * beside a selection it read as a contradiction.
 *
 * A new shape keeps the notehead's height, and its width follows the new
 * shape's proportions (session 42), so a Kite 4 semitones tall is 4 wide.
 *
 * The point that sits on the pitch (session 60) is the height of the shape's
 * reference point (shapes[name].reference.y), picked by a click on the shape
 * enlarged, as the key signature's is (CNBKeySignatureEditor.referenceGeometry
 * / referenceAt); its x, which only the key signature reads, is kept.
 * Centre puts it back. pickReference(name) opens the picker, as the host does
 * after an import.
 *
 * Colour inputs apply once (session 36): while the designer drags, `input`
 * only tints the close-up notehead (the field shows its own colour) and
 * writes nothing; `change`, when the picker closes, writes the colour
 * through onChange and redraws.
 *
 * Colour lives on the noteheads (session 37): the config has no palette,
 * and the curated sets (colour-sets.js) are suggestions, applied from the
 * Suggested colours help. A colour-blind version is the config saved under
 * another name with other colours.
 *
 * The rule list in words that session 27 drew under the Noteheads section
 * (renderRuleList) was removed in session 77: the rules are in Advanced ›
 * Notehead rules.
 *
 * Editor contract as the other cnb/ui modules: plain DOM through
 * document.createElement, events wired as element properties, so the panel
 * runs in Node against a stub document. The host owns the config: render()
 * reads it through getConfig and reports each new config through onChange.
 */

import { CNBMusic } from "../src/cnb-music.js";
import { CNBNotehead } from "../src/cnb-notehead.js";
import { CNBPitchAxis } from "../src/cnb-pitch-axis.js";
import { CNBCollection } from "../src/cnb-collection.js";
import { CNBNoteheadInference as I } from "./notehead-inference.js";
import { CNBBuiltinShapes } from "./builtin-shapes.js";
import { CNBColor } from "../src/cnb-color.js";
import { CNBColourSets } from "./colour-sets.js";
import { CNBPreviewDisplay } from "./preview-display.js";
import { CNBPitchModel } from "./pitch-model.js";
import { CNBPitchPanel } from "./pitch-panel.js";
import { CNBKeySignatureEditor } from "./key-signature-editor.js";

const SVG_NS = "http://www.w3.org/2000/svg";
const round4 = (x) => Math.round(x * 1e4) / 1e4;

function pcName(pc) {
  const l = CNBMusic.pcLabel(pc);
  return l.text + (l.sharp ? "♯" : "");
}

function listNames(pcs) {
  const n = pcs.map(pcName);
  return n.length <= 1 ? n.join("") : n.slice(0, -1).join(", ") + " and " + n[n.length - 1];
}

/** The shape's own size in semitones: { height, width }. */
function ownSize(shape) {
  return { height: shape.semitoneHeight, width: round4(shape.naturalWidth * shape.semitoneHeight / shape.naturalHeight) };
}

/** A shape by name, from the config or else the built-in set. */
function shapeOf(config, name) {
  return (config.shapes && config.shapes[name]) || CNBBuiltinShapes.get(name);
}

/** An SVG element with its attributes. */
function svgEl(tag, attrs) {
  const e = globalThis.document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

/**
 * A small solid drawing of a shape, at 7 px per semitone, as an <svg>; with
 * `stem` (and anchors), its up stem too, 0.13 staff spaces wide at 3
 * semitones a staff space, rising from its anchor (More ovals, session 84).
 */
function thumbnail(shape, { stem = false } = {}) {
  const m = CNBNotehead.measure(shape, 7);
  const svg = globalThis.document.createElementNS(SVG_NS, "svg");
  const rise = stem && shape.anchors ? 24 : 0;
  const w = Math.ceil(m.pixelWidth) + 4;
  const h = Math.ceil(m.pixelHeight) + 4 + rise;
  const cy = rise + (h - rise) / 2;
  svg.setAttribute("width", w);
  svg.setAttribute("height", h);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  if (rise) {
    const a = shape.anchors.crotchetUp, sw = 0.39 * 7;
    svg.appendChild(svgEl("rect", { x: w / 2 + a.x * m.scaleX - sw / 2, y: cy + a.y * m.scaleY - rise,
      width: sw, height: rise, fill: "#1c1c1e" }));
  }
  CNBNotehead.render(svg, { shape, x: w / 2, y: cy, scaleFactor: m.scaleFactor, hollow: false, color: "#1c1c1e" });
  return svg;
}

/** Where a shape's stems are, in words, by anchorsPlace (session 104). */
const STEM_PLACE = { middle: "in the middle", side: "at the side" };
const otherPlace = (place) => (place === "middle" ? "side" : "middle");

/**
 * Both sets of a shape's stems on its enlarged drawing (session 104), up and
 * down, each from its point to STEM_RISE px past the drawing's box, as wide
 * as the thumbnail's: the set in use solid, the other outlined beneath it.
 */
const STEM_RISE = 36;
function drawStems(svg, shape, g) {
  const width = 0.39 * shape.naturalHeight / shape.semitoneHeight * g.k;
  for (const [set, place, use] of [[shape.otherAnchors, otherPlace(shape.anchorsPlace), "other"],
                                   [shape.anchors, shape.anchorsPlace, "in-use"]]) {
    for (const [end, a] of [["up", set.crotchetUp], ["down", set.crotchetDown]]) {
      const y = g.oy + a.y * g.k;
      svg.appendChild(svgEl("rect", { class: `cnb-nhp-stem cnb-nhp-stem-${use}`, "data-place": place, "data-end": end,
        x: g.ox + a.x * g.k - width / 2, y: end === "up" ? 2 : y, width, height: end === "up" ? y - 2 : g.height - 2 - y }));
    }
  }
}

/** The colours in use, lower-cased, in pitch-class order. */
function coloursInUse(table) {
  const out = [];
  for (const row of table) {
    const hex = row.color && row.color.toLowerCase();
    if (hex && !out.includes(hex)) out.push(hex);
  }
  return out;
}

export const CNBNoteheadPanel = {

  /**
   * A small solid drawing of a shape, at 7 px per semitone, as an <svg>: the
   * shape buttons' picture, shared with the Key signature panel's looks
   * (session 50).
   * @param {object} shape
   * @returns {SVGSVGElement}
   */
  thumbnail,

  /**
   * A look-table row with a new shape (session 42). A notehead at its
   * shape's own size takes the new shape's own size; otherwise it keeps its
   * height and its width follows the new shape's proportions. A size equal
   * to the new shape's own is written as none. The input is not changed.
   * @param {object} config  a config holding the new shape (or a built-in)
   * @param {object} row     a look-table row
   * @param {string} name    the new shape's name
   * @returns {object}
   */
  withShape(config, row, name) {
    if (row.heightSemis === null || row.heightSemis === undefined) {
      return { ...row, shape: name, heightSemis: null, widthSemis: null };
    }
    const shape = shapeOf(config, name);
    const own = ownSize(shape);
    const h = round4(row.heightSemis);
    const w = round4(h * shape.naturalWidth / shape.naturalHeight);
    return { ...row, shape: name, heightSemis: h === round4(own.height) ? null : h, widthSemis: w === own.width ? null : w };
  },

  /**
   * Whether the pitch axis puts pc on the same spot as the pitch class just
   * below or just above it (then the side step is offered). False with no
   * enabled axis.
   * @param {object} config
   * @param {number} pc 0–11
   * @returns {boolean}
   */
  sharesSpot(config, pc) {
    const axis = CNBPitchAxis.create(config);
    if (!axis.enabled) return false;
    const p = axis.positionOfSemi(pc);
    return axis.positionOfSemi(pc - 1) === p || axis.positionOfSemi(pc + 1) === p;
  },

  /**
   * A look in words, for the panel's head: "kite up · hollow · rose". The
   * colour is its nearest colour name, else "black".
   * @param {object} config
   * @param {object} row  a look-table row
   * @returns {string}
   */
  summary(config, row) {
    const hex = row.color && row.color.toLowerCase();
    const colour = !hex ? "black" : CNBColor.baseColorName(hex).toLowerCase();
    return [row.shape.replace(/-/g, " "), row.hollow ? "hollow" : "solid", colour].join(" · ");
  },

  /**
   * The rules for particular durations or keys (the rules the inference
   * does not own, §5.5) that also change this pitch class.
   * @param {object} config
   * @param {number} pc
   * @returns {object[]}
   */
  keptRulesFor(config, pc) {
    return (config.noteheadRules || []).filter(r => !I.ownsRule(r) &&
      (r.match.pitchClasses === "all" || (r.match.pitchClasses || []).includes(pc)));
  },

  /**
   * The general notehead height (session 39): the most common height the
   * noteheads are drawn at, in semitones (a notehead with no size set is at
   * its shape's own semitoneHeight). Ties go to C's.
   * @param {object} config
   * @returns {number}
   */
  generalHeight(config) {
    const heights = I.lookTable(config).map(r => r.heightSemis ?? shapeOf(config, r.shape).semitoneHeight);
    let best = heights[0];
    const count = (h) => heights.filter(x => x === h).length;
    for (const h of heights) if (count(h) > count(best)) best = h;
    return best;
  },

  /**
   * A new config with every notehead at this height, in semitones, and its
   * width at its shape's own proportions (session 39). A size equal to the
   * shape's own is written as none; null puts every notehead at its
   * shape's own size. Written through the look table, so the Default rule
   * carries the height. The input is not changed.
   * @param {object} config
   * @param {number|null} height
   * @returns {object}
   */
  setGeneralHeight(config, height) {
    // Under conventional noteheads the semibreve and breve follow the
    // crotchet's height in their own proportions (session 75).
    const conventional = I.designOf(config) === "conventional";
    const table = I.lookTable(config).map(row => {
      if (height === null) return { ...row, heightSemis: null, widthSemis: null };
      const shape = shapeOf(config, row.shape);
      const own = ownSize(shape);
      const h = round4(height);
      const w = round4(height * shape.naturalWidth / shape.naturalHeight);
      return { ...row, heightSemis: h === round4(own.height) ? null : h, widthSemis: w === own.width ? null : w };
    });
    const out = I.writeBack(config, table);
    return conventional ? I.withDesign(out, "conventional") : out;
  },

  /**
   * What picking a design would replace, as the question to confirm it
   * (session 75, notehead-duration design §2), or null when it replaces
   * nothing: conventional noteheads replace any shape or fill that is not
   * the conventional crotchet's, hollows any hollow notehead, and either
   * replaces the rules for particular durations of a notation that is no
   * design.
   * @param {object} config
   * @param {"conventional"|"hollows"|"repeated"} design
   * @returns {string|null}
   */
  designChange(config, design) {
    const table = I.lookTable(config);
    if (design === "conventional" && table.some(r => r.shape !== "conventional-crotchet" || r.hollow)) {
      return "Conventional noteheads keep each notehead's colour and replace its shape and fill. Change?";
    }
    if (design === "hollows" && table.some(r => r.hollow)) {
      return "Hollows keep each notehead's shape, colour and size and make every crotchet solid. Change?";
    }
    const durationRules = (config.noteheadRules || []).some(r => (r.match || {}).keys === "all" && !I.ownsRule(r));
    if (I.designOf(config) === null && durationRules) {
      return "The rules for particular durations will be replaced by the design's. Change?";
    }
    return null;
  },

  /**
   * The Noteheads step's choice of design (session 75, notehead-duration
   * design §2): "How should the noteheads show duration?", the cards
   * Conventional noteheads and Your own notehead, each drawing its four
   * durations in the notation's heads, the one the notation is highlighted
   * (CNBNoteheadInference.designOf). Under Your own notehead the way
   * duration shows, Hollows or Repeated heads; under Hollows the breve, Two
   * tied semibreves or Double notehead (drawn and exported as chosen since
   * session 76); under Repeated heads, and a double breve, the
   * Overlap. A notation that is no design says so ("Your own noteheads").
   * A pick writes withDesign through onChange, after confirm(question) when
   * it would replace something (designChange). Appended to container as a
   * div.cnb-nhd.
   * @param {HTMLElement} container
   * @param {{getConfig: () => object, onChange?: (config: object) => void,
   *          confirm?: (question: string) => boolean}} opts
   * @returns {{root: HTMLElement, redraw: () => void}}
   */
  renderDesign(container, opts = {}) {
    if (typeof opts.getConfig !== "function") {
      throw new Error("CNBNoteheadPanel.renderDesign requires opts.getConfig — the host owns config state");
    }
    const { getConfig } = opts;
    const onChange = opts.onChange || (() => {});
    const confirm = opts.confirm || ((q) => globalThis.confirm(q));
    const doc = globalThis.document;
    const el = (tag, className, text) => {
      const e = doc.createElement(tag);
      if (className) e.className = className;
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const button = (className, text, onclick) => {
      const b = el("button", className, text);
      b.type = "button";
      b.onclick = onclick;
      return b;
    };
    const root = el("div", "cnb-nhd");

    function pick(design, breveStyle) {
      const question = CNBNoteheadPanel.designChange(getConfig(), design);
      if (question && !confirm(question)) return;
      onChange(I.withDesign(getConfig(), design, breveStyle));
      draw();
    }

    /** The four durations of a notation, small, on G. */
    function durations(config) {
      const row = el("div", "cnb-nhd-durations");
      const small = JSON.parse(JSON.stringify(config));
      small.display = { ...small.display, pxPerSemi: 4,
        label: { ...small.display.label, fontSize: 9, marginTop: 4, marginBottom: 4 },
        column: { ...small.display.column, paddingH: 6 } };
      if (small.clef) small.clef = { ...small.clef, enabled: false };
      if (small.keys) small.keys = { ...small.keys, keySignature: { ...(small.keys.keySignature || {}), enabled: false } };
      for (const d of CNBPreviewDisplay.durationNames(config)) {
        const cell = el("div", "cnb-nhd-duration");
        cell.setAttribute("data-duration", d);
        CNBCollection.render(cell, small, { pitchClasses: [7], durations: [d] });
        cell.appendChild(el("span", "cnb-nhd-duration-name", d));
        row.appendChild(cell);
      }
      return row;
    }

    /** A segmented choice: [value, label] options, the one on, a pick. */
    function choice(label, data, options, on, onPick) {
      const wrap = el("div", "cnb-nhd-choice");
      wrap.appendChild(el("span", "cnb-nhd-choice-label", label));
      const seg = el("div", "cnb-nhp-segmented");
      for (const [value, text] of options) {
        const b = button("cnb-nhd-option" + (value === on ? " on" : ""), text, () => { if (value !== on) onPick(value); });
        b.setAttribute(data, value);
        b.setAttribute("aria-pressed", String(value === on));
        seg.appendChild(b);
      }
      wrap.appendChild(seg);
      return wrap;
    }

    function overlap(config) {
      const wrap = el("label", "cnb-nhd-choice cnb-nhd-overlap");
      wrap.appendChild(el("span", "cnb-nhd-choice-label", "Overlap"));
      const input = el("input", "cnb-nhd-overlap-input");
      input.type = "number";
      input.min = "0";
      input.max = "99";
      input.step = "1";
      input.value = String(Math.round((config.durations.repeatOverlap ?? 1 / 3) * 1000) / 10);
      input.setAttribute("aria-label", "Overlap, as a percentage of a head's width");
      // Only a percentage from 0 up to (not including) 100 is written.
      input.onchange = (e) => {
        const raw = String(e && e.target ? e.target.value : input.value).trim();
        const pct = raw === "" ? NaN : Number(raw);
        if (!(Number.isFinite(pct) && pct >= 0 && pct < 100)) return;
        const c = getConfig();
        onChange({ ...c, durations: { ...c.durations, repeatOverlap: pct / 100 } });
        draw();
      };
      wrap.appendChild(input);
      wrap.appendChild(el("span", "cnb-nhp-unit", "% of a head's width"));
      return wrap;
    }

    function draw() {
      root.textContent = "";
      const config = getConfig();
      const design = I.designOf(config);
      root.appendChild(el("p", "cnb-nhd-question", "How should the noteheads show duration?"));
      const cards = el("div", "cnb-nhd-designs");

      const a = el("div", "cnb-nhd-design" + (design === "conventional" ? " on" : ""));
      a.setAttribute("data-design", "conventional");
      a.appendChild(button("cnb-nhd-pick", "Conventional noteheads", () => { if (design !== "conventional") pick("conventional"); }));
      a.appendChild(el("p", "cnb-nhd-words", "The crotchet, minim, semibreve and breve every musician reads. Only the colour varies by pitch."));
      a.appendChild(durations(design === "conventional" ? config : I.withDesign(config, "conventional")));
      cards.appendChild(a);

      const own = design === "hollows" || design === "repeated";
      const b = el("div", "cnb-nhd-design" + (own ? " on" : ""));
      b.setAttribute("data-design", "own");
      b.appendChild(button("cnb-nhd-pick", "Your own notehead", () => { if (!own) pick("hollows"); }));
      b.appendChild(el("p", "cnb-nhd-words", "Its shape, colour and size vary by pitch. Choose how duration shows."));
      b.appendChild(durations(design === "conventional" ? I.withDesign(config, "hollows") : config));
      b.appendChild(choice("Duration shows by", "data-way",
        [["hollows", "Hollows: crotchets solid, longer notes hollow"], ["repeated", "Repeated heads: minim ×2, semibreve ×4"]],
        own ? design : null, (way) => pick(way)));
      if (design === "hollows") {
        const style = config.durations.breveStyle;
        b.appendChild(choice("The breve", "data-breve",
          [["tied", "Two tied semibreves"], ["double", "Double notehead"]], style, (s) => pick("hollows", s)));
      }
      if (design === "repeated" || (design === "hollows" && config.durations.breveStyle === "double")) {
        b.appendChild(overlap(config));
      }
      cards.appendChild(b);
      root.appendChild(cards);

      if (design === null) {
        const note = el("p", "cnb-nhd-own");
        note.appendChild(el("strong", "", "Your own noteheads. "));
        note.appendChild(el("span", "", "These noteheads show duration in their own way. Each notehead's look " +
          "below is the same for every duration; rules for particular durations are in Advanced › Notehead rules. " +
          "Pick a design to use one instead."));
        root.appendChild(note);
      }
    }

    container.appendChild(root);
    draw();
    return { root, redraw: draw };
  },

  /**
   * The Notehead height section's control (session 39): one Height field in
   * semitones, which sets every notehead's height (setGeneralHeight), and a
   * button for the shapes' own heights. Each edit reports the new config
   * through onChange. Appended to container as a div.cnb-nhp-general.
   * @param {HTMLElement} container
   * @param {{getConfig: () => object, onChange?: (config: object) => void}} opts
   * @returns {{root: HTMLElement, redraw: () => void}}
   */
  renderGeneralHeight(container, opts = {}) {
    if (typeof opts.getConfig !== "function") {
      throw new Error("CNBNoteheadPanel.renderGeneralHeight requires opts.getConfig — the host owns config state");
    }
    const { getConfig } = opts;
    const onChange = opts.onChange || (() => {});
    const doc = globalThis.document;
    const el = (tag, className, text) => {
      const e = doc.createElement(tag);
      if (className) e.className = className;
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const root = el("div", "cnb-nhp-group cnb-nhp-general");

    function draw() {
      root.textContent = "";
      const wrap = el("label", "cnb-nhp-field");
      wrap.appendChild(el("span", "", "Height"));
      const input = el("input", "cnb-nhp-general-height");
      input.type = "number";
      input.min = "0.25";
      input.max = "4";
      input.step = "0.05";
      input.value = String(round4(CNBNoteheadPanel.generalHeight(getConfig())));
      input.onchange = (e) => {
        const v = Number(e && e.target && e.target.value !== undefined ? e.target.value : input.value);
        if (!(Number.isFinite(v) && v > 0)) return;
        onChange(CNBNoteheadPanel.setGeneralHeight(getConfig(), v));
        draw();
      };
      wrap.appendChild(input);
      wrap.appendChild(el("span", "cnb-nhp-unit", "semitones"));
      root.appendChild(wrap);
      const reset = el("button", "cnb-nhp-general-reset", "The shape's own height");
      reset.type = "button";
      reset.onclick = () => {
        onChange(CNBNoteheadPanel.setGeneralHeight(getConfig(), null));
        draw();
      };
      root.appendChild(reset);
      root.appendChild(el("p", "cnb-nhp-hint",
        "Every notehead's height, in semitones on the staff; each keeps its shape's proportions. " +
        "Set this first: the staff, the ledger lines and each notehead's own size are judged against it."));
    }

    container.appendChild(root);
    draw();
    return { root, redraw: draw };
  },

  /**
   * Render the panel for the selected pitch classes (the first is the one
   * drawn and whose look the controls show; every edit applies to all).
   * @param {HTMLElement} container
   * @param {{getConfig: () => object, selection: number[],
   *          onChange?: (config: object) => void, onClose?: () => void,
   *          onRename?: (toPc: number) => void,
   *          importControl?: (host: HTMLElement) => void,
   *          getDuration?: () => string}} opts
   *        The look offers only what the notation's design lets vary by
   *        pitch (session 75, notehead-duration design §3): under
   *        conventional noteheads the colour and one Height, every
   *        notehead's (setGeneralHeight); under hollows no Fill; otherwise
   *        the colour, fill, shape and size. The marker for rules for
   *        particular durations shows only for a notation that is no
   *        design. getDuration gives the duration the close-up is drawn at,
   *        the one the canvas shows (crotchet without it).
   *        importControl draws the host's SVG importer into the shape row;
   *        the host adds the imported shape and calls chooseShape(name).
   *        onRename (session 28): after a rename has been reported through
   *        onChange, the new name of the selected notehead, so the host can
   *        move the selection to it and draw the panel again.
   * @returns {{root: HTMLElement, redraw: () => void, chooseShape: (name: string) => void}}
   */
  render(container, opts = {}) {
    if (typeof opts.getConfig !== "function") {
      throw new Error("CNBNoteheadPanel.render requires opts.getConfig — the host owns config state");
    }
    const selection = (opts.selection || []).slice();
    if (selection.length === 0) throw new Error("CNBNoteheadPanel.render requires a selection");
    const getConfig = opts.getConfig;
    const onChange = opts.onChange || (() => {});
    const onClose = opts.onClose || (() => {});
    const onRename = opts.onRename || (() => {});
    const importControl = opts.importControl || null;
    const doc = globalThis.document;
    const pc = selection[0];

    let lock = true;                 // Keep aspect ratio (editor state only)
    let picking = null;              // the shape whose reference point is being picked
    let ovalsOpen = false;           // More ovals opened (editor state only)

    const el = (tag, className, text) => {
      const e = doc.createElement(tag);
      if (className) e.className = className;
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const button = (className, text, onclick) => {
      const b = el("button", className, text);
      b.type = "button";
      b.onclick = onclick;
      return b;
    };
    const valueOf = (e, input) => (e && e.target && e.target.value !== undefined ? e.target.value : input.value);

    const root = el("div", "cnb-notehead-panel");

    /** Write a table (and any extra config change) through the inference. */
    function commit(table, { config = getConfig(), redraw = true } = {}) {
      onChange(I.writeBack(config, table));
      if (redraw) draw();
    }

    /** Change the selected rows of the current look table. */
    /** Change the rows of the selected pitch classes (or of pcs, a part of
     *  the selection) in the current look table. */
    function edit(change, { pcs = selection, ...options } = {}) {
      const table = I.lookTable(getConfig()).map(row => (pcs.includes(row.pc) ? { ...row, ...change(row) } : row));
      commit(table, options);
    }

    /** A colour for the selection (null: none, drawn black). */
    function setColour(hex) {
      const color = hex === null ? null : hex.toLowerCase();
      const table = I.lookTable(getConfig()).map(row => (selection.includes(row.pc) ? { ...row, color } : row));
      commit(table);
    }

    /** While a colour field is dragged (session 36): only the close-up's
     *  noteheads take the colour; nothing is written or redrawn. */
    let closeUp = null;
    function tintCloseUp(hex) {
      const visit = (node) => {
        for (const child of node.children || []) {
          const tag = String(child.tagName || child.tag || "").toLowerCase();
          if (tag === "mask") continue;            // a stem's, not drawn
          if (tag === "path" && child.getAttribute("class") !== "cnb-hollow") child.setAttribute("fill", hex);
          visit(child);
        }
      };
      if (closeUp) visit(closeUp);
    }

    function chooseShape(name) {
      const config = CNBBuiltinShapes.withShape(getConfig(), name);
      const table = I.lookTable(getConfig())
        .map(row => (selection.includes(row.pc) ? CNBNoteheadPanel.withShape(config, row, name) : row));
      commit(table, { config });
    }

    // ── The notehead alone, at Large ──────────────────────────────────────
    function drawCloseUp(config) {
      const wrap = el("div", "cnb-nhp-closeup");
      const drawn = CNBPreviewDisplay.displayConfig(config, "large");
      if (drawn.clef) drawn.clef = { ...drawn.clef, enabled: false };
      if (drawn.keys) drawn.keys = { ...drawn.keys, keySignature: { ...(drawn.keys.keySignature || {}), enabled: false } };
      const duration = (opts.getDuration && opts.getDuration()) || "crotchet";
      CNBCollection.render(wrap, drawn, { pitchClasses: [pc], durations: [duration], fluid: true, rows: 1 });
      closeUp = wrap;
      return wrap;
    }

    // ── Colour ────────────────────────────────────────────────────────────
    function drawColour(config, table) {
      const row = table[pc];
      const group = el("div", "cnb-nhp-group cnb-nhp-colour");
      group.appendChild(el("p", "cnb-nhp-label", "Colour"));
      const swatches = el("div", "cnb-nhp-swatches");
      const current = row.color && row.color.toLowerCase();
      const none = button("cnb-nhp-swatch cnb-nhp-none" + (current ? "" : " on"), "", () => setColour(null));
      none.title = "None (black)";
      none.setAttribute("data-color", "none");
      swatches.appendChild(none);
      for (const hex of coloursInUse(table)) {
        const s = button("cnb-nhp-swatch" + (hex === current ? " on" : ""), "", () => setColour(hex));
        s.style.background = hex;
        s.title = CNBColor.baseColorName(hex);
        s.setAttribute("data-color", hex);
        swatches.appendChild(s);
      }
      group.appendChild(swatches);

      const pick = el("label", "cnb-nhp-pick");
      pick.appendChild(el("span", "", "New colour…"));
      const input = el("input", "cnb-nhp-color-input");
      input.type = "color";
      input.value = current || "#000000";
      // A drag only tints the close-up; the colour applies when it ends
      // (session 36), so the canvas redraws once and keeps up.
      input.oninput = (e) => tintCloseUp(valueOf(e, input));
      input.onchange = (e) => setColour(valueOf(e, input));
      pick.appendChild(input);
      group.appendChild(pick);

      group.appendChild(drawSuggestions());
      return group;
    }

    /** The Suggested colours help (session 37): the curated sets, each
     *  with its swatches and an Apply that colours the twelve noteheads. */
    function drawSuggestions() {
      const help = el("details", "cnb-nhp-suggest");
      help.appendChild(el("summary", "", "Suggested colours"));
      help.appendChild(el("p", "cnb-nhp-suggest-note",
        "Sets to start from, cycled over the twelve noteheads. Those marked colour-blind safe stay " +
        "distinct for most colour-blind readers. For a colour-blind version of your notation, save " +
        "it under another name and give that copy other colours."));
      const list = el("ul", "cnb-nhp-suggest-sets");
      for (const set of CNBColourSets.SETS) {
        const item = el("li", "cnb-nhp-suggest-set");
        item.setAttribute("data-set", set.key);
        const strip = el("span", "cnb-nhp-suggest-swatches");
        for (const c of set.colors) {
          const s = el("span", "cnb-nhp-suggest-swatch");
          s.style.background = c.hex;
          s.title = c.name;
          strip.appendChild(s);
        }
        item.appendChild(strip);
        item.appendChild(el("span", "cnb-nhp-suggest-label", set.label));
        item.appendChild(button("cnb-nhp-suggest-apply", "Apply", () => commit(CNBColourSets.apply(I.lookTable(getConfig()), set.key))));
        list.appendChild(item);
      }
      help.appendChild(list);
      return help;
    }

    // ── Fill ──────────────────────────────────────────────────────────────
    function drawFill(table) {
      const group = el("div", "cnb-nhp-group cnb-nhp-fill");
      group.appendChild(el("p", "cnb-nhp-label", "Fill"));
      const seg = el("div", "cnb-nhp-segmented");
      for (const [hollow, text] of [[false, "Solid"], [true, "Hollow"]]) {
        const b = button("cnb-nhp-fill-option" + (table[pc].hollow === hollow ? " on" : ""), text,
          () => edit(() => ({ hollow })));
        b.setAttribute("data-fill", hollow ? "hollow" : "solid");
        seg.appendChild(b);
      }
      group.appendChild(seg);
      return group;
    }

    // ── Shape ─────────────────────────────────────────────────────────────
    function drawShape(config, table) {
      const group = el("div", "cnb-nhp-group cnb-nhp-shape");
      group.appendChild(el("p", "cnb-nhp-label", "Shape"));
      const list = el("div", "cnb-nhp-shapes");
      const names = Object.keys(config.shapes || {});
      for (const name of CNBBuiltinShapes.NAMES) if (!names.includes(name)) names.push(name);
      for (const name of names) {
        const shape = shapeOf(config, name);
        const b = button("cnb-nhp-shape-option" + (table[pc].shape === name ? " on" : ""), "", () => chooseShape(name));
        b.setAttribute("data-shape", name);
        b.title = shape.displayName || name;
        b.appendChild(thumbnail(shape));
        list.appendChild(b);
      }
      group.appendChild(list);
      group.appendChild(drawOvals(table));
      // The selected notehead's shape, or the one being picked (an import).
      const shown = picking && shapeOf(config, picking) ? picking : table[pc].shape;
      const { anchorsPlace, otherAnchors } = shapeOf(config, shown);
      if (STEM_PLACE[anchorsPlace]) {
        group.appendChild(el("p", "cnb-nhp-hint cnb-nhp-stem-place", otherAnchors
          ? `This shape has stems for two places. In use: ${STEM_PLACE[anchorsPlace]}. Also: ${STEM_PLACE[otherPlace(anchorsPlace)]}.`
          : `This shape's stems are ${STEM_PLACE[anchorsPlace]}.`));
      }
      group.appendChild(drawReference(config, shown));
      if (importControl) {
        const slot = el("div", "cnb-nhp-import");
        importControl(slot);
        group.appendChild(slot);
      }
      return group;
    }

    /**
     * More ovals (session 84): the built-in ovals, closed until opened, in
     * two labelled rows by where their stems are, each drawn with its up
     * stem and labelled with its angle, so the Shape row stays short. A
     * chosen oval enters the config and so also shows in the Shape row.
     */
    function drawOvals(table) {
      const wrap = el("div", "cnb-nhp-ovals");
      const toggle = button("cnb-nhp-ovals-toggle", `${ovalsOpen ? "▾" : "▸"} More ovals`, () => { ovalsOpen = !ovalsOpen; draw(); });
      toggle.setAttribute("aria-expanded", String(ovalsOpen));
      wrap.appendChild(toggle);
      if (!ovalsOpen) return wrap;
      for (const [stems, label] of [["middle", "Stems in the middle"], ["sides", "Stems on the sides"]]) {
        const row = el("div", "cnb-nhp-ovals-row");
        row.setAttribute("data-stems", stems);
        row.appendChild(el("span", "cnb-nhp-ovals-label", label));
        for (const { name, angle } of CNBBuiltinShapes.OVALS.filter(o => o.stems === stems)) {
          const shape = CNBBuiltinShapes.get(name);
          const b = button("cnb-nhp-oval-option" + (table[pc].shape === name ? " on" : ""), "", () => chooseShape(name));
          b.setAttribute("data-shape", name);
          b.title = shape.displayName;
          b.appendChild(thumbnail(shape, { stem: true }));
          b.appendChild(el("span", "cnb-nhp-oval-angle", `${angle}°`));
          row.appendChild(b);
        }
        wrap.appendChild(row);
      }
      return wrap;
    }

    // ── Reference point (session 60) ──────────────────────────────────────
    /** Write a shape's reference point (undefined removes it), adding a
     *  built-in shape to the notation with it. */
    function writeReference(name, reference) {
      const config = CNBBuiltinShapes.withShape(getConfig(), name);
      const shape = { ...config.shapes[name] };
      if (reference === undefined) delete shape.reference;
      else shape.reference = reference;
      onChange({ ...config, shapes: { ...config.shapes, [name]: shape } });
      draw();
    }

    /** The height of the shape that sits on the pitch: a button opening the
     *  shape enlarged, where a click sets it (the reference point's y; its x,
     *  which only the key signature reads, is kept), Centre and Done. */
    function drawReference(config, name) {
      const shape = shapeOf(config, name);
      const wrap = el("div", "cnb-nhp-reference");
      const ref = shape && shape.reference;
      if (picking !== name || !shape) {
        wrap.appendChild(button("cnb-nhp-reference-pick", "Pick the point that sits on the pitch",
          () => { picking = name; draw(); }));
        if (ref && ref.y) wrap.appendChild(el("p", "cnb-nhp-hint", "Placed by a point you picked, not its centre."));
        return wrap;
      }
      wrap.className += " cnb-nhp-reference-picker";
      wrap.appendChild(el("p", "cnb-nhp-label", `The point on the pitch: ${shape.displayName || name}`));
      wrap.appendChild(el("p", "cnb-nhp-hint",
        "Click the shape at the height that sits on the pitch, such as its centre of mass. " +
        "The staff lines and ledger lines stay where they are."));
      let g = CNBKeySignatureEditor.referenceGeometry(shape);
      // A shape with two sets of stems shows both, its head paler so that
      // they are seen over it (session 104).
      const stems = !!(shape.anchors && shape.otherAnchors);
      if (stems) {
        g = { ...g, oy: g.oy + STEM_RISE, height: g.height + 2 * STEM_RISE };
        wrap.appendChild(el("p", "cnb-nhp-hint cnb-nhp-stem-key",
          `Stems: solid, ${STEM_PLACE[shape.anchorsPlace]}, in use; outlined, ${STEM_PLACE[otherPlace(shape.anchorsPlace)]}.`));
      }
      const svg = svgEl("svg", { width: Math.ceil(g.width), height: Math.ceil(g.height), class: "cnb-nhp-reference-svg" });
      svg.appendChild(svgEl("path", { d: shape.svgPath, fill: stems ? "#b4b6bd" : "#1c1c1e",
        transform: `translate(${g.ox} ${g.oy}) scale(${g.k})` }));
      if (stems) drawStems(svg, shape, g);
      const y = g.oy + (ref ? ref.y : 0) * g.k;
      svg.appendChild(svgEl("path", { class: "cnb-nhp-reference-line", d: `M 0 ${y} H ${Math.ceil(g.width)}` }));
      svg.onclick = (e) => {
        const rect = svg.getBoundingClientRect ? svg.getBoundingClientRect() : { left: 0, top: 0 };
        const at = CNBKeySignatureEditor.referenceAt(g, e.clientX - rect.left, e.clientY - rect.top);
        writeReference(name, { x: ref ? ref.x : 0, y: at.y });
      };
      wrap.appendChild(svg);
      const row = el("div", "cnb-nhp-reference-buttons");
      // Centre: back to no reference, or, for one the key signature placed
      // across, its height alone cleared.
      row.appendChild(button("cnb-nhp-reference-centre", "Centre",
        () => writeReference(name, !ref || !ref.x ? undefined : { x: ref.x, y: 0 })));
      row.appendChild(button("cnb-nhp-reference-done", "Done", () => { picking = null; draw(); }));
      wrap.appendChild(row);
      return wrap;
    }

    // ── Size ──────────────────────────────────────────────────────────────
    function drawSize(config, table) {
      const row = table[pc];
      const shape = shapeOf(config, row.shape);
      const own = ownSize(shape);
      const height = row.heightSemis ?? own.height;
      const width = row.widthSemis ?? own.width;
      const group = el("div", "cnb-nhp-group cnb-nhp-size");
      group.appendChild(el("p", "cnb-nhp-label", "Size"));

      /** Write a size, clearing each value equal to the shape's own. */
      const setSize = (h, w) => edit(r => {
        const o = ownSize(shapeOf(getConfig(), r.shape));
        return {
          heightSemis: round4(h) === round4(o.height) ? null : round4(h),
          widthSemis: round4(w) === round4(o.width) ? null : round4(w),
        };
      });
      const ratio = shape.naturalWidth / shape.naturalHeight;
      const field = (cls, label, value, onValue) => {
        const wrap = el("label", "cnb-nhp-field");
        wrap.appendChild(el("span", "", label));
        const input = el("input", cls);
        input.type = "number";
        input.min = "0.25";
        input.max = "4";
        input.step = "0.05";
        input.value = String(round4(value));
        input.onchange = (e) => {
          const v = Number(valueOf(e, input));
          if (Number.isFinite(v) && v > 0) onValue(v);
        };
        wrap.appendChild(input);
        wrap.appendChild(el("span", "cnb-nhp-unit", "semitones"));
        return wrap;
      };
      group.appendChild(field("cnb-nhp-height", "Height", height, (h) => setSize(h, lock ? h * ratio : width)));
      group.appendChild(field("cnb-nhp-width", "Width", width, (w) => setSize(lock ? w / ratio : height, w)));

      const lockLabel = el("label", "cnb-nhp-lock");
      const box = el("input", "cnb-nhp-lock-input");
      box.type = "checkbox";
      box.checked = lock;
      box.onchange = (e) => { lock = e && e.target ? !!e.target.checked : !lock; };
      lockLabel.appendChild(box);
      lockLabel.appendChild(el("span", "", "Keep aspect ratio"));
      group.appendChild(lockLabel);
      group.appendChild(button("cnb-nhp-size-reset", "The shape's own size",
        () => edit(() => ({ heightSemis: null, widthSemis: null }))));
      return group;
    }

    // ── Height, under conventional noteheads (session 75) ─────────────────
    /** Every notehead's height, step 1's: the conventional heads keep
     *  their proportions to each other. */
    function drawHeight(config) {
      const group = el("div", "cnb-nhp-group cnb-nhp-size");
      group.appendChild(el("p", "cnb-nhp-label", "Height"));
      const wrap = el("label", "cnb-nhp-field");
      const input = el("input", "cnb-nhp-general-height");
      input.type = "number";
      input.min = "0.25";
      input.step = "0.05";
      input.value = String(round4(CNBNoteheadPanel.generalHeight(config)));
      input.onchange = (e) => {
        const v = Number(valueOf(e, input));
        if (!(Number.isFinite(v) && v > 0)) return;
        onChange(CNBNoteheadPanel.setGeneralHeight(getConfig(), v));
        draw();
      };
      wrap.appendChild(input);
      wrap.appendChild(el("span", "cnb-nhp-unit", "semitones, every notehead (step 1's)"));
      group.appendChild(wrap);
      return group;
    }

    // ── Side step ─────────────────────────────────────────────────────────
    /** Shown when a selected notehead shares a spot; it edits only those
     *  that do, and shows the first one's step. */
    function drawSideStep(config, table) {
      const sharing = selection.filter(p => CNBNoteheadPanel.sharesSpot(config, p));
      if (sharing.length === 0) return null;
      const group = el("div", "cnb-nhp-group cnb-nhp-side");
      group.appendChild(el("p", "cnb-nhp-label", "Side step"));
      const wrap = el("label", "cnb-nhp-field");
      const input = el("input", "cnb-nhp-side-input");
      input.type = "number";
      input.step = "0.05";
      input.value = String(table[sharing[0]].xOffsetStaffSpaces || 0);
      input.onchange = (e) => {
        const v = Number(valueOf(e, input));
        if (Number.isFinite(v)) edit(() => ({ xOffsetStaffSpaces: v }), { pcs: sharing });
      };
      wrap.appendChild(input);
      wrap.appendChild(el("span", "cnb-nhp-unit", "staff spaces"));
      group.appendChild(wrap);
      const names = listNames(sharing.slice().sort((a, b) => a - b));
      group.appendChild(el("p", "cnb-nhp-hint", sharing.length === 1
        ? `${names} shares its spot with a neighbour; a side step keeps the two readable.`
        : `${names} share their spots with neighbours; a side step keeps them readable.`));
      return group;
    }

    // ── Name and nudge (session 28, design §2, §4.1) ──────────────────────
    /** "This notehead is: C ▾": renaming moves the names, not the picture. */
    function drawName() {
      const group = el("div", "cnb-nhp-group cnb-nhp-name");
      const label = el("label", "cnb-nhp-field");
      label.appendChild(el("span", "cnb-nhp-label", "This notehead is:"));
      const select = el("select", "cnb-nhp-name-select");
      for (let p = 0; p < 12; p++) {
        const option = el("option", "", pcName(p));
        option.value = String(p);
        if (p === pc) option.selected = true;
        select.appendChild(option);
      }
      select.value = String(pc);
      select.onchange = (e) => {
        const to = Number(valueOf(e, select));
        if (!Number.isInteger(to) || to === pc) return;
        onChange(CNBPitchModel.renameNotehead(getConfig(), pc, to));
        onRename(to);
      };
      label.appendChild(select);
      group.appendChild(label);
      group.appendChild(el("p", "cnb-nhp-hint",
        "Renaming changes the names only: every notehead keeps its look and its place."));
      return group;
    }

    /** The selected notehead's nudge, when the pitch axis can show nudges. */
    function drawNudge(config) {
      if (!CNBPitchModel.readNudges(config)) return null;
      const group = el("div", "cnb-nhp-group cnb-nhp-nudge");
      group.appendChild(el("p", "cnb-nhp-label", "Nudge"));
      CNBPitchPanel.nudgeControl(group, { config, pc, onChange: (c) => { onChange(c); draw(); } });
      group.appendChild(el("p", "cnb-nhp-hint",
        "Up to a semitone above or below its own place, never past its neighbours."));
      return group;
    }

    function draw() {
      root.textContent = "";
      const config = getConfig();
      const table = I.lookTable(config);

      const head = el("div", "cnb-nhp-head");
      const title = selection.length === 1 ? pcName(pc)
        : `${listNames(selection.slice().sort((a, b) => a - b))} (${selection.length} noteheads)`;
      head.appendChild(el("h2", "cnb-nhp-title", title));
      head.appendChild(el("span", "cnb-nhp-summary", CNBNoteheadPanel.summary(config, table[pc])));
      const close = button("cnb-nhp-close", "Close ✕", () => onClose());
      close.title = "Close and clear the selection (Esc)";
      close.setAttribute("aria-label", "Close");
      head.appendChild(close);
      root.appendChild(head);
      // How to select several (session 38).
      root.appendChild(el("p", "cnb-nhp-hint cnb-nhp-select-hint", selection.length === 1
        ? "Shift+click or Ctrl+click more noteheads on the staff to change them together."
        : "Shift+click or Ctrl+click a selected notehead to drop it. Esc or Close clears the selection."));

      const design = I.designOf(config);
      const kept = design === null ? CNBNoteheadPanel.keptRulesFor(config, pc).length : 0;
      if (kept) {
        root.appendChild(el("p", "cnb-nhp-kept",
          `${kept} ${kept === 1 ? "rule" : "rules"} for particular durations or keys also ${kept === 1 ? "changes" : "change"} this notehead — Advanced`));
      }

      const body = el("div", "cnb-nhp-body");
      const left = el("div", "cnb-nhp-col cnb-nhp-left");
      left.appendChild(drawCloseUp(config));
      if (selection.length === 1) left.appendChild(drawName());
      const middle = el("div", "cnb-nhp-col cnb-nhp-look");
      middle.appendChild(drawColour(config, table));
      if (design === "conventional") {
        middle.appendChild(drawHeight(config));
      } else {
        if (design !== "hollows") middle.appendChild(drawFill(table));
        middle.appendChild(drawShape(config, table));
        middle.appendChild(drawSize(config, table));
      }
      const right = el("div", "cnb-nhp-col cnb-nhp-right");
      const nudge = selection.length === 1 ? drawNudge(config) : null;
      if (nudge) right.appendChild(nudge);
      const side = drawSideStep(config, table);
      if (side) right.appendChild(side);
      body.appendChild(left);
      body.appendChild(middle);
      if (right.children.length) body.appendChild(right);
      root.appendChild(body);
    }

    /** Open the reference picker on a shape (after its import). */
    function pickReference(name) {
      picking = name;
      draw();
    }

    container.appendChild(root);
    draw();
    return { root, redraw: draw, chooseShape, pickReference };
  },
};
