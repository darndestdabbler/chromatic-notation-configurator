/**
 * time-signature-editor.js — the time signature's size and placement
 * (session 100, the operator's pick from docs/planning/time-signature-mockups/)
 *
 * Edits the config's timeSignature section in step 10, under the clef:
 *
 *   - Size: "As LilyPond sets it" (sizeSemis null) or "A height of my own…",
 *     a number of semitones above 0 (axis units under a pitch axis), the
 *     height of the whole signature, both digits.
 *   - Anchor: the point of the signature that sits on its pitch, Bottom (the
 *     default), Middle or Top.
 *   - Sits on: "As LilyPond sets it" (anchorSemi null, the signature centered
 *     on the staff's middle), one of the canvas's pitches, or "A semitone of
 *     my own…", any number.
 *
 * Beside the fields, a picture of the staff's opening: the clef, the key
 * signature where it is shown (in the key picked on the canvas), a 2/4 and
 * a 6/8 signature, and a first note, drawn by CNBCollection with its
 * timeSignature option at the config's size and placement, redrawn when a
 * field changes.
 *
 * The editor contract of the clef editor (Module 21): events wired as
 * element properties, so render() runs in Node tests through a stub
 * document; pure stateFromConfig / buildTimeSignature / applyToConfig; a
 * CNBConfig.validate pass-through (div.cnb-tse-validation, hidden in the
 * app); onChange({ timeSignature }, state). A typed size that is not above
 * 0 is refused: the config keeps its size, and the field says why.
 *
 * DOM:
 *   div.cnb-tse-editor
 *   ├── div.cnb-tse-options
 *   │   ├── div.cnb-tse-section.cnb-tse-size     (Size: select.cnb-tse-size-select,
 *   │   │                                          input.cnb-tse-size-input, div.cnb-tse-refused)
 *   │   ├── div.cnb-tse-section.cnb-tse-anchor   (Anchor: select.cnb-tse-anchor-select)
 *   │   ├── div.cnb-tse-section.cnb-tse-sits-on  (Sits on: select.cnb-tse-sits-select,
 *   │   │                                          input.cnb-tse-sits-input)
 *   │   └── div.cnb-tse-validation
 *   └── div.cnb-tse-pictures                     (div.cnb-tse-picture × 2, each a
 *                                                  CNBCollection row and its caption)
 *
 * Dependencies: Module A, Module 10, Module 25, the clef editor's pitch
 * list, the preview display's key and size.
 */

import { CNBConfig } from "../src/cnb-config.js";
import { CNBCollection } from "../src/cnb-collection.js";
import { CNBTimeSignature } from "../src/cnb-time-signature.js";
import { CNBClefEditor } from "./clef-editor.js";
import { CNBPreviewDisplay } from "./preview-display.js";

/** The signatures the picture shows. */
const PICTURE_FRACTIONS = [[2, 4], [6, 8]];

/** The Anchor dropdown's choices. */
const ANCHOR_CHOICES = [
  { value: "bottom", text: "Bottom" },
  { value: "middle", text: "Middle" },
  { value: "top", text: "Top" },
];

function isPlainObject(v) {
  return v !== null && typeof v === "object" && !Array.isArray(v);
}

function round4(v) {
  return Math.round(v * 10000) / 10000;
}

/** A field's value as the state keeps it: absent is its default. */
function field(ts, key, fallback) {
  return isPlainObject(ts) && ts[key] !== undefined ? ts[key] : fallback;
}

export const CNBTimeSignatureEditor = {

  /** The signatures the picture shows, [n, d] each. */
  PICTURE_FRACTIONS,

  /**
   * The editor's state from a config: its timeSignature fields as they
   * are, each absent field its default (sizeSemis null, anchor "bottom",
   * anchorSemi null), so a config without the section opens as LilyPond's
   * size and placement. Values are not judged here: the validation shows a
   * wrong one.
   * @param {object} config
   * @returns {{sizeSemis:*, anchor:*, anchorSemi:*}}
   */
  stateFromConfig(config) {
    const ts = isPlainObject(config) ? config.timeSignature : null;
    return {
      sizeSemis: field(ts, "sizeSemis", null),
      anchor: field(ts, "anchor", "bottom"),
      anchorSemi: field(ts, "anchorSemi", null),
    };
  },

  /**
   * The config's timeSignature section from an editor state. Pure; throws
   * when the state is not an object.
   * @param {object} state
   * @returns {{sizeSemis:*, anchor:*, anchorSemi:*}}
   */
  buildTimeSignature(state) {
    if (!isPlainObject(state)) throw new Error("Time signature editor state must be an object");
    return {
      sizeSemis: state.sizeSemis ?? null,
      anchor: state.anchor ?? "bottom",
      anchorSemi: state.anchorSemi ?? null,
    };
  },

  /**
   * A new config with the timeSignature section from the state, the rest
   * untouched. Neither argument is mutated.
   * @param {object} config
   * @param {object} state
   * @returns {object}
   */
  applyToConfig(config, state) {
    const out = CNBConfig.clone(config);
    out.timeSignature = CNBTimeSignatureEditor.buildTimeSignature(state);
    return out;
  },

  /**
   * Draw the staff's opening with a time signature into host: the clef, the
   * key signature where it is shown in the key picked (key, { tonic, mode },
   * as the canvas gives it), the signature and a first note, the key's tonic
   * (C without a key), at the canvas's medium size. Returns the
   * div.cnb-tse-picture appended.
   * @param {HTMLElement} host
   * @param {object} config
   * @param {number[]} fraction  [n, d]
   * @param {{tonic:number, mode:string}|null} [key]
   */
  renderPicture(host, config, fraction, key = null) {
    const doc = globalThis.document;
    const picked = CNBPreviewDisplay.withKey(config, key);
    const drawn = CNBPreviewDisplay.displayConfig(picked.config, "medium");
    const wrap = doc.createElement("div");
    wrap.className = "cnb-tse-picture";
    CNBCollection.render(wrap, drawn, {
      pitchClasses: [picked.name && key ? key.tonic : 0],
      durations: ["crotchet"],
      keys: picked.name ? [picked.name] : null,
      timeSignature: fraction,
    });
    const caption = doc.createElement("div");
    caption.className = "cnb-tse-picture-caption";
    caption.textContent = `${fraction[0]}/${fraction[1]}`;
    wrap.appendChild(caption);
    host.appendChild(wrap);
    return wrap;
  },

  /**
   * Render the Time signature section into container.
   *
   * @param {HTMLElement} container
   * @param {{config?:object, getConfig?:()=>object,
   *          getKey?:()=>({tonic:number, mode:string}|null),
   *          onChange?:(slices:{timeSignature:object}, state:object)=>void,
   *          view?:object}} [opts]
   *        `config` seeds the state and is the validation's base (the
   *        default config without it); `getConfig`, when given, returns the
   *        current config, which the picture and the pitch list draw from
   *        (otherwise `config` with the editor's section). `getKey` returns
   *        the key the canvas picked. `view`, kept by the host across
   *        re-mounts: view.ownSize and view.ownSemitone are true while A
   *        height of my own and A semitone of my own are open.
   * @returns {{root:HTMLElement, getState:()=>object,
   *            getTimeSignature:()=>object, setState:(partial:object)=>void,
   *            redraw:()=>void, redrawPictures:()=>void}}
   */
  render(container, opts = {}) {
    const doc = globalThis.document;
    const baseConfig = opts.config ? CNBConfig.clone(opts.config) : CNBConfig.createDefault();
    const state = CNBTimeSignatureEditor.stateFromConfig(baseConfig);
    const onChange = opts.onChange || (() => {});
    const view = opts.view || {};
    const currentConfig = () => (opts.getConfig
      ? opts.getConfig()
      : CNBTimeSignatureEditor.applyToConfig(baseConfig, state));
    const currentKey = () => (opts.getKey ? opts.getKey() : null);
    // A typed size refused (not above 0): shown beside the field.
    let refused = "";

    const root = doc.createElement("div");
    root.className = "cnb-tse-editor";
    const options = doc.createElement("div");
    options.className = "cnb-tse-options";
    const pictures = doc.createElement("div");
    pictures.className = "cnb-tse-pictures";
    root.appendChild(options);
    root.appendChild(pictures);

    const el = (tag, className, text) => {
      const e = doc.createElement(tag);
      if (className) e.className = className;
      if (text !== undefined) e.textContent = text;
      return e;
    };
    const valueFrom = (e, input) =>
      String(e && e.target && e.target.value !== undefined ? e.target.value : input.value);
    const numberFrom = (e, input) => {
      const v = parseFloat(valueFrom(e, input));
      return Number.isFinite(v) ? v : null;
    };
    const select = (className, label, choices, value) => {
      const s = el("select", `cnb-tse-select ${className}`);
      s.setAttribute("aria-label", label);
      for (const c of choices) {
        const o = el("option", "", c.text);
        o.value = c.value;
        s.appendChild(o);
      }
      s.value = value;
      return s;
    };
    const numberInput = (className, label, value) => {
      const input = el("input", `cnb-tse-number ${className}`);
      input.type = "number";
      input.step = "0.5";
      input.setAttribute("aria-label", label);
      input.value = typeof value === "number" ? String(value) : "";
      return input;
    };

    const changed = () => {
      redrawOptions();
      onChange({ timeSignature: CNBTimeSignatureEditor.buildTimeSignature(state) },
        { ...state });
      redrawPictures();
    };

    // ── Size ─────────────────────────────────────────────────────────────
    function drawSize() {
      const wrap = el("div", "cnb-tse-section cnb-tse-size");
      const row = el("div", "cnb-tse-fields");
      row.appendChild(el("span", "cnb-tse-field-label", "Size"));
      const own = !!view.ownSize || state.sizeSemis !== null;
      const note = el("div", "cnb-tse-refused", refused);
      const choose = select("cnb-tse-size-select", "Size", [
        { value: "lilypond", text: "As LilyPond sets it" },
        { value: "own", text: "A height of my own…" },
      ], own ? "own" : "lilypond");
      choose.onchange = (e) => {
        refused = "";
        if (valueFrom(e, choose) === "own") {
          view.ownSize = true;
          redrawOptions();
        } else {
          view.ownSize = false;
          state.sizeSemis = null;
          changed();
        }
      };
      row.appendChild(choose);
      if (own) {
        const input = numberInput("cnb-tse-size-input", "Size in semitones", state.sizeSemis);
        input.oninput = (e) => {
          const v = numberFrom(e, input);
          if (v === null) return;
          if (!(v > 0)) {
            refused = `A size must be above 0 semitones (got ${v}); the signature keeps its size.`;
            note.textContent = refused;   // the field keeps its focus
            return;
          }
          refused = "";
          state.sizeSemis = round4(v);
          changed();
        };
        row.appendChild(input);
        row.appendChild(el("span", "cnb-tse-unit", "semitones"));
      }
      wrap.appendChild(row);
      const lilypond = CNBTimeSignature.height({ ...currentConfig(), timeSignature: { sizeSemis: null } });
      wrap.appendChild(el("div", "cnb-tse-hint",
        `The height of the whole signature, both digits. LilyPond's own: ${lilypond.toFixed(1)} semitones.`));
      wrap.appendChild(note);
      return wrap;
    }

    // ── Anchor ───────────────────────────────────────────────────────────
    function drawAnchor() {
      const wrap = el("div", "cnb-tse-section cnb-tse-anchor");
      const row = el("div", "cnb-tse-fields");
      row.appendChild(el("span", "cnb-tse-field-label", "Anchor"));
      const anchor = CNBTimeSignature.ANCHORS.includes(state.anchor) ? state.anchor : "bottom";
      const choose = select("cnb-tse-anchor-select", "Anchor", ANCHOR_CHOICES, anchor);
      choose.onchange = (e) => {
        state.anchor = valueFrom(e, choose);
        changed();
      };
      row.appendChild(choose);
      wrap.appendChild(row);
      wrap.appendChild(el("div", "cnb-tse-hint",
        "The point of the signature that sits on its pitch, when it sits on one."));
      return wrap;
    }

    // ── Sits on ──────────────────────────────────────────────────────────
    function drawSitsOn() {
      const wrap = el("div", "cnb-tse-section cnb-tse-sits-on");
      const row = el("div", "cnb-tse-fields");
      row.appendChild(el("span", "cnb-tse-field-label", "Sits on"));
      const pitches = CNBClefEditor.pitchOptions(currentConfig());
      const semi = state.anchorSemi;
      const onPitch = typeof semi === "number" && pitches.some(p => p.semi === semi);
      const own = !!view.ownSemitone || (semi !== null && !onPitch);
      const choose = select("cnb-tse-sits-select", "Sits on", [
        { value: "lilypond", text: "As LilyPond sets it" },
        ...pitches.map(p => ({ value: String(p.semi), text: p.name })),
        { value: "own", text: "A semitone of my own…" },
      ], own ? "own" : semi === null ? "lilypond" : String(semi));
      choose.onchange = (e) => {
        const value = valueFrom(e, choose);
        view.ownSemitone = value === "own";
        if (value === "own") { redrawOptions(); return; }
        state.anchorSemi = value === "lilypond" ? null : Number(value);
        changed();
      };
      row.appendChild(choose);
      if (own) {
        const input = numberInput("cnb-tse-sits-input", "Semitone", semi);
        input.oninput = (e) => {
          const v = numberFrom(e, input);
          if (v === null) return;
          state.anchorSemi = round4(v);
          changed();
        };
        row.appendChild(input);
      }
      wrap.appendChild(row);
      wrap.appendChild(el("div", "cnb-tse-hint",
        "The pitch the anchor sits on. As LilyPond sets it, the signature is centered on the staff's middle."));
      return wrap;
    }

    function drawValidation() {
      const wrap = el("div", "cnb-tse-validation");
      let result;
      try {
        result = CNBConfig.validate(CNBTimeSignatureEditor.applyToConfig(baseConfig, state));
      } catch (err) {
        wrap.appendChild(el("div", "cnb-tse-error", "Editor state error: " + err.message));
        return wrap;
      }
      if (result.valid) wrap.appendChild(el("div", "cnb-tse-valid", "Config valid ✓"));
      for (const msg of result.errors) wrap.appendChild(el("div", "cnb-tse-error", msg));
      for (const msg of result.warnings) wrap.appendChild(el("div", "cnb-tse-warning", msg));
      return wrap;
    }

    function redrawOptions() {
      options.textContent = "";
      options.appendChild(drawSize());
      options.appendChild(drawAnchor());
      options.appendChild(drawSitsOn());
      options.appendChild(drawValidation());
    }

    function redrawPictures() {
      pictures.textContent = "";
      const config = currentConfig();
      for (const fraction of PICTURE_FRACTIONS) {
        CNBTimeSignatureEditor.renderPicture(pictures, config, fraction, currentKey());
      }
    }

    function redraw() {
      redrawOptions();
      redrawPictures();
    }

    redraw();
    container.appendChild(root);

    return {
      root,
      getState: () => ({ ...state }),
      getTimeSignature: () => CNBTimeSignatureEditor.buildTimeSignature(state),
      setState: (partial) => { Object.assign(state, partial); changed(); },
      redraw,
      redrawPictures,
    };
  },
};
