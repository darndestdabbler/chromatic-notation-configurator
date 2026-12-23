/**
 * cnb-time-signature-editor-tests.js — the time signature's size and
 * placement editor (session 100, cnb/ui/time-signature-editor.js)
 *
 * The pure builders, each field writing its value or null, a refused size
 * shown and not written, the validation pass-through, and the picture of
 * the staff's opening following the fields. Runs render() through a stub
 * document whose textContent clears children, as the other editors' tests do.
 */

import { CNBTimeSignatureEditor } from "../ui/time-signature-editor.js";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBTimeSignature } from "../src/cnb-time-signature.js";
import { CNBBuiltinClefs } from "../ui/builtin-clefs.js";

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function eq(a, b, msg) {
  if (a !== b) throw new Error(`${msg || "eq"}: expected ${JSON.stringify(b)}, got ${JSON.stringify(a)}`);
}

function deepEq(a, b, msg) {
  const ja = JSON.stringify(a);
  const jb = JSON.stringify(b);
  if (ja !== jb) throw new Error(`${msg || "deepEq"}: expected ${jb}, got ${ja}`);
}

function approx(a, b, msg, tol = 1e-9) {
  if (!(Math.abs(a - b) <= tol)) throw new Error(`${msg || "approx"}: expected ${b}, got ${a}`);
}

// ─── DOM stub: HTML and SVG elements, textContent "" clearing children ─────

function makeElement(tag) {
  const el = {
    tag,
    attrs: {},
    children: [],
    style: {},
    className: "",
    dataset: {},
    setAttribute(k, v) { this.attrs[k] = String(v); },
    getAttribute(k) { return this.attrs[k] ?? null; },
    appendChild(child) { this.children.push(child); return child; },
  };
  let text = "";
  Object.defineProperty(el, "textContent", {
    get: () => text,
    set: (v) => { text = String(v); if (text === "") el.children.length = 0; },
  });
  return el;
}

function withStub(fn) {
  const had = "document" in globalThis;
  const prev = globalThis.document;
  globalThis.document = { createElement: makeElement, createElementNS: (_ns, tag) => makeElement(tag) };
  try {
    return fn(makeElement("div"));
  } finally {
    if (had) globalThis.document = prev;
    else delete globalThis.document;
  }
}

/** Every element below root whose class list has cls, in document order. */
function findAll(root, cls) {
  const out = [];
  const visit = (e) => {
    const c = typeof e.className === "string" && e.className ? e.className : e.getAttribute?.("class") || "";
    if (c.split(/\s+/).includes(cls)) out.push(e);
    for (const child of e.children || []) visit(child);
  };
  visit(root);
  return out;
}

const one = (root, cls) => findAll(root, cls)[0];

/** The drawn signatures' transforms, one per picture. */
const signatures = (root) => findAll(root, "cnb-time-signature").map(g => g.getAttribute("transform"));

/**
 * Mount the editor as the app does: onChange writes the section into the
 * host's config, which getConfig returns. Returns { api, host, changes }.
 */
function mount(root, config, extra = {}) {
  const host = { config: CNBConfig.clone(config), changes: [] };
  const api = CNBTimeSignatureEditor.render(root, {
    config: host.config,
    getConfig: () => host.config,
    onChange: (slices, state) => {
      host.config = { ...host.config, timeSignature: slices.timeSignature };
      host.changes.push({ slices, state });
    },
    view: {},
    ...extra,
  });
  return { api, host };
}

export const tests = [
  { name: "stateFromConfig / buildTimeSignature / applyToConfig: the section's fields, absent ones their defaults", fn: () => {
      deepEq(CNBTimeSignatureEditor.stateFromConfig(CNBConfig.createDefault()),
        { sizeSemis: null, anchor: "bottom", anchorSemi: null }, "the default config");
      const bare = CNBConfig.createDefault();
      delete bare.timeSignature;
      deepEq(CNBTimeSignatureEditor.stateFromConfig(bare),
        { sizeSemis: null, anchor: "bottom", anchorSemi: null }, "no section: LilyPond's own");
      deepEq(CNBTimeSignatureEditor.stateFromConfig({ timeSignature: { sizeSemis: 10, anchorSemi: 4 } }),
        { sizeSemis: 10, anchor: "bottom", anchorSemi: 4 }, "a missing anchor is the bottom");
      deepEq(CNBTimeSignatureEditor.buildTimeSignature({ sizeSemis: 10, anchor: "top", anchorSemi: 20 }),
        { sizeSemis: 10, anchor: "top", anchorSemi: 20 }, "built");
      let threw = false;
      try { CNBTimeSignatureEditor.buildTimeSignature(null); } catch { threw = true; }
      assert(threw, "a state that is not an object throws");
      const config = CNBConfig.createDefault();
      const out = CNBTimeSignatureEditor.applyToConfig(config, { sizeSemis: 10, anchor: "bottom", anchorSemi: 4 });
      deepEq(out.timeSignature, { sizeSemis: 10, anchor: "bottom", anchorSemi: 4 }, "applied");
      eq(config.timeSignature.sizeSemis, null, "the config is not mutated");
      deepEq(out.staff, config.staff, "the rest untouched");
    }},

  { name: "render: Size, Anchor and Sits on, each as LilyPond sets it by default, and two pictures", fn: () => {
      withStub(root => {
        const { api } = mount(root, CNBConfig.createDefault());
        eq(api.root.className, "cnb-tse-editor", "root");
        eq(one(api.root, "cnb-tse-size-select").value, "lilypond", "Size");
        assert(!one(api.root, "cnb-tse-size-input"), "no size field");
        eq(one(api.root, "cnb-tse-anchor-select").value, "bottom", "Anchor");
        eq(one(api.root, "cnb-tse-sits-select").value, "lilypond", "Sits on");
        const sizeOptions = one(api.root, "cnb-tse-size-select").children.map(o => o.textContent);
        deepEq(sizeOptions, ["As LilyPond sets it", "A height of my own…"], "Size's choices");
        const sits = one(api.root, "cnb-tse-sits-select").children;
        eq(sits[0].textContent, "As LilyPond sets it", "Sits on starts with LilyPond's");
        eq(sits[sits.length - 1].textContent, "A semitone of my own…", "and ends with one of my own");
        assert(sits.some(o => o.value === "4" && o.textContent === "E · semitone 4"), "the canvas's pitches");
        assert(one(api.root, "cnb-tse-hint").textContent.includes("LilyPond's own: 16.1 semitones"), "the size hint");
        const pictures = findAll(api.root, "cnb-tse-picture");
        eq(pictures.length, 2, "two pictures");
        deepEq(findAll(api.root, "cnb-tse-picture-caption").map(c => c.textContent), ["2/4", "6/8"], "captioned");
        eq(signatures(api.root).length, 2, "a signature in each");
        assert(findAll(api.root, "timesig-col").length === 2, "drawn by the collection's column");
        assert(one(api.root, "cnb-tse-valid"), "valid");
      });
    }},

  { name: "render: each field writes its value, or null for As LilyPond sets it, and the pictures follow", fn: () => {
      withStub(root => {
        const { api, host } = mount(root, CNBConfig.createDefault());
        const before = signatures(api.root);
        // Size: a height of my own, then 10.
        one(api.root, "cnb-tse-size-select").onchange({ target: { value: "own" } });
        eq(host.changes.length, 0, "opening the field writes nothing");
        one(api.root, "cnb-tse-size-input").oninput({ target: { value: "10" } });
        deepEq(host.config.timeSignature, { sizeSemis: 10, anchor: "bottom", anchorSemi: null }, "size written");
        const sized = signatures(api.root);
        assert(sized[0] !== before[0], "the picture follows the size");
        // Sits on: E, semitone 4.
        one(api.root, "cnb-tse-sits-select").onchange({ target: { value: "4" } });
        deepEq(host.config.timeSignature, { sizeSemis: 10, anchor: "bottom", anchorSemi: 4 }, "the pitch written");
        assert(signatures(api.root)[0] !== sized[0], "the picture follows the placement");
        approx(CNBTimeSignature.measure(host.config, [2, 4]).y[0], -2, "its bottom on the staff's lowest line");
        // Anchor: top.
        one(api.root, "cnb-tse-anchor-select").onchange({ target: { value: "top" } });
        eq(host.config.timeSignature.anchor, "top", "the anchor written");
        approx(CNBTimeSignature.measure(host.config, [2, 4]).y[1], -2, "now its top on that line");
        // Sits on: a semitone of my own, -2.5.
        one(api.root, "cnb-tse-sits-select").onchange({ target: { value: "own" } });
        one(api.root, "cnb-tse-sits-input").oninput({ target: { value: "-2.5" } });
        eq(host.config.timeSignature.anchorSemi, -2.5, "my own semitone written");
        eq(one(api.root, "cnb-tse-sits-select").value, "own", "the field stays open");
        // Back to LilyPond's.
        one(api.root, "cnb-tse-sits-select").onchange({ target: { value: "lilypond" } });
        eq(host.config.timeSignature.anchorSemi, null, "Sits on As LilyPond sets it writes null");
        one(api.root, "cnb-tse-size-select").onchange({ target: { value: "lilypond" } });
        eq(host.config.timeSignature.sizeSemis, null, "Size As LilyPond sets it writes null");
        deepEq(signatures(api.root), signatures((() => {
          const r = makeElement("div");
          CNBTimeSignatureEditor.render(r, { config: { ...CNBConfig.createDefault(), timeSignature: host.config.timeSignature } });
          return r;
        })()), "the pictures as a fresh editor draws them");
        const last = host.changes[host.changes.length - 1];
        deepEq(last.state, { sizeSemis: null, anchor: "top", anchorSemi: null }, "onChange passes the state");
      });
    }},

  { name: "render: a size not above 0 is refused and shown; a field left empty writes nothing", fn: () => {
      withStub(root => {
        const config = CNBConfig.createDefault();
        config.timeSignature = { sizeSemis: 10, anchor: "bottom", anchorSemi: 4 };
        const { api, host } = mount(root, config);
        eq(one(api.root, "cnb-tse-size-select").value, "own", "a set size opens its field");
        eq(one(api.root, "cnb-tse-size-input").value, "10", "showing it");
        eq(one(api.root, "cnb-tse-sits-select").value, "4", "the pitch picked");
        const field = one(api.root, "cnb-tse-size-input");
        field.oninput({ target: { value: "0" } });
        eq(host.changes.length, 0, "0 is not written");
        eq(host.config.timeSignature.sizeSemis, 10, "the size kept");
        assert(one(api.root, "cnb-tse-refused").textContent.includes("above 0"), "the refusal shown");
        field.oninput({ target: { value: "-3" } });
        eq(host.changes.length, 0, "-3 is not written");
        field.oninput({ target: { value: "" } });
        eq(host.changes.length, 0, "an empty field writes nothing");
        field.oninput({ target: { value: "8" } });
        eq(host.config.timeSignature.sizeSemis, 8, "a size above 0 is written");
        eq(one(api.root, "cnb-tse-refused").textContent, "", "the refusal cleared");
      });
    }},

  { name: "render: the validation pass-through shows a config's wrong value and its warning", fn: () => {
      withStub(root => {
        const config = CNBConfig.createDefault();
        config.timeSignature = { sizeSemis: 4, anchor: "sideways", anchorSemi: 4 };
        const { api } = mount(root, config);
        assert(findAll(api.root, "cnb-tse-error").some(e => e.textContent.includes("timeSignature.anchor")),
          "the anchor's error");
        eq(one(api.root, "cnb-tse-anchor-select").value, "bottom", "the dropdown shows the bottom");
      });
      withStub(root => {
        const config = CNBConfig.createDefault();
        config.timeSignature = { sizeSemis: 4, anchor: "bottom", anchorSemi: 21 };
        const { api } = mount(root, config);
        assert(findAll(api.root, "cnb-tse-warning").some(e => e.textContent.includes("wholly above")),
          "the warning");
      });
    }},

  { name: "render: the picture is the staff's opening: the clef, the key signature in the key picked, the signature and the tonic", fn: () => {
      withStub(root => {
        const config = CNBConfig.createDefault();
        config.clef = { enabled: true, active: "treble", gutter: { paddingH: 12 },
          glyphs: { treble: CNBBuiltinClefs.definition(config, "treble") } };
        config.keys.enabled = true;
        config.keys.keySignature.enabled = true;
        const { api } = mount(root, config, { getKey: () => ({ tonic: 7, mode: "major" }) });
        for (const picture of findAll(api.root, "cnb-tse-picture")) {
          const columns = one(picture, "pc-columns");
          deepEq(columns.children.slice(0, 3).map(c => c.className), ["clef-col", "keysig-col", "timesig-col"],
            "the clef, the key signature, then the time signature");
          eq(columns.children.length, 4, "and one card");
        }
        const labels = findAll(api.root, "pc-col").length;
        assert(labels === 2, `a card in each picture, got ${labels}`);
      });
      withStub(root => {
        const { api } = mount(root, CNBConfig.createDefault());
        const columns = one(one(api.root, "cnb-tse-picture"), "pc-columns");
        eq(columns.children[0].className, "timesig-col", "without a clef or key, the signature first");
        api.redrawPictures();
        eq(findAll(api.root, "cnb-tse-picture").length, 2, "redrawn, still two");
      });
    }},
];
