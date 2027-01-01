/**
 * cnb-passage-tests.js — CNBPassage (session 95): the short passages step 4's
 * pictures and strip draw, held to CNBLedgerSet.lines and the line styles.
 */
import { CNBPassage } from "../ui/passage.js";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBConfigIO } from "../ui/config-io.js";
import { withSvgStub } from "./svg-stub.js";
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}
function eq(a, b, msg) {
  const ja = JSON.stringify(a), jb = JSON.stringify(b);
  if (ja !== jb) throw new Error(`${msg}: expected ${jb}, got ${ja}`);
}

/** A reference fixture, loaded as the app loads it, its ledgers' settings overridden. */
function fixture(name, ledgers = {}) {
  const raw = JSON.parse(readFileSync(path.join(ROOT, "cnb", "fixtures", `${name}-config.json`), "utf8"));
  const config = CNBConfigIO.mergeLoaded(raw).config;
  Object.assign(config.ledgers, ledgers);
  return config;
}

/** Every element under el with the class (the stub keeps attributes). */
function byClass(el, cls) {
  const out = [];
  const walk = (e) => {
    if (e.attrs && String(e.attrs.class || "").split(" ").includes(cls)) out.push(e);
    (e.children || []).forEach(walk);
  };
  walk(el);
  return out;
}

/** Draw a passage on a stub and return its result and the elements of interest. */
function draw(config, notes, opts) {
  return withSvgStub(host => {
    const r = CNBPassage.render(host, config, notes, opts);
    const y = (semi) => r.gridContext.semiToY(semi);
    const lines = byClass(r.svg, "cnb-continued-line").map(e => ({
      y: +e.attrs.y + +e.attrs.height / 2, x: +e.attrs.x, width: +e.attrs.width,
      height: +e.attrs.height, fill: e.attrs.fill, rounded: e.attrs.rx !== undefined,
    }));
    return { r, y, lines,
      ledgers: byClass(r.svg, "cnb-gap-ledger"), names: byClass(r.svg, "cnb-passage-name"),
      beams: byClass(r.svg, "cnb-passage-beam") };
  });
}

export const tests = [
  {
    name: "render: on Kite 4-369 C at 0 draws the continued lines −3 −6 −9, a note inside the staff none",
    fn: () => {
      const d = draw(fixture("kite-4-369"), [0], {});
      eq(d.r.notes[0].continued, [-9, -6, -3], "CNBLedgerSet.lines");
      eq([...new Set(d.lines.map(l => Math.round(l.y * 1000) / 1000))].sort((a, b) => a - b),
        [-3, -6, -9].map(s => Math.round(d.y(s) * 1000) / 1000).sort((a, b) => a - b), "drawn at −3 −6 −9");
      const inside = draw(fixture("kite-4-369"), [12], {});
      eq(inside.lines.length, 0, "C at 12 takes no continued line");
      assert(String(d.r.svg.attrs.class).includes("cnb-passage"), "the svg is classed");
    },
  },
  {
    name: "render: joined under \"staff\", one line for each note under \"ledgers\" and a custom style with join false",
    fn: () => {
      // B −1 and C 0 both take −3 on Kite 4-369 (group reveal).
      const staffStyle = draw(fixture("kite-4-369", { lineStyle: "staff" }), [-1, 0], {});
      const at3 = (d) => d.lines.filter(l => Math.abs(l.y - d.y(-3)) < 1e-6);
      eq(at3(staffStyle).length, 1, "joined into one run");
      const [run] = at3(staffStyle);
      const [a, b] = staffStyle.r.notes;
      assert(run.x < a.x && run.x + run.width > b.x, "the run spans both notes");
      const ledgers = draw(fixture("kite-4-369", { lineStyle: "ledgers" }), [-1, 0], {});
      eq(at3(ledgers).length, 2, "each note its own, as ledgers");
      assert(at3(ledgers).every(l => l.rounded), "rounded, as ledgers");
      const custom = draw(fixture("kite-4-369", { lineStyle: { thickness: 0.15, color: "#1a1a1a", length: 2, join: false } }), [-1, 0], {});
      eq(at3(custom).length, 2, "custom, join false: each note its own");
      const joined = draw(fixture("kite-4-369", { lineStyle: { thickness: 0.15, color: "#1a1a1a", length: 2, join: true } }), [-1, 0], {});
      eq(at3(joined).length, 1, "custom, join true: one run");
    },
  },
  {
    name: "render: a custom style's thickness, colour and length are applied",
    fn: () => {
      const style = { thickness: 0.3, color: "#cc0000", length: 3, join: false };
      const d = draw(fixture("kite-4-369", { lineStyle: style }), [0], { pxPerSemi: 6 });
      const plain = draw(fixture("kite-4-369", { lineStyle: "staff" }), [0], { pxPerSemi: 6 });
      assert(d.lines.length === 3 && d.lines.every(l => l.fill === "#cc0000"), "the colour");
      const ratio = d.lines[0].height / plain.lines[0].height;
      assert(Math.abs(ratio - 3) < 1e-6, `three times the staff line's 0.1 thickness (${ratio})`);
      const lengths = d.lines[0].width / plain.lines[0].width;
      assert(Math.abs(lengths - 1.5) < 1e-6, `3 notehead widths against 2 (${lengths})`);
    },
  },
  {
    name: "render: not joined, neighbours' lines that would touch are cut back as engine 1.11.0 cuts them (session 96)",
    fn: () => {
      const style = { thickness: 0.15, color: "#1a1a1a", length: 2.5, join: false };
      for (const magnify of ["7/4", "1"]) {
        const config = fixture("kite-4-369", { lineStyle: style });
        config.engine.defaultMagnify = magnify;
        const d = draw(config, [-1, 0], { pxPerSemi: 6 });
        const ss = 3 * 6, hw = 4 / 3 * ss;               // Kite: 3 semitones a staff space, heads 4/3 wide
        const [a, b] = d.r.notes.map(n => n.x);
        const gap = 0.1 / (magnify === "1" ? 1 : 7 / 4) * ss;
        const mid = (a + hw / 2 + b - hw / 2) / 2;
        const at = d.lines.filter(l => Math.abs(l.y - d.y(-3)) < 1e-6).sort((p, q) => p.x - q.x);
        eq(at.length, 2, `magnify ${magnify}: each note its own line`);
        assert(Math.abs(at[0].x + at[0].width - Math.max(mid - gap / 2, a + hw / 2 + hw / 4)) < 1e-6, `magnify ${magnify}: the first cut back to the gap`);
        assert(Math.abs(at[1].x - Math.min(mid + gap / 2, b - hw / 2 - hw / 4)) < 1e-6, `magnify ${magnify}: the second likewise`);
        assert(Math.abs(at[0].x - (a - hw / 2 - 0.75 * hw)) < 1e-6, `magnify ${magnify}: the far end keeps its 2.5 widths`);
      }
      const joined = draw(fixture("kite-4-369", { lineStyle: { ...style, join: true } }), [-1, 0], { pxPerSemi: 6 });
      eq(joined.lines.filter(l => Math.abs(l.y - joined.y(-3)) < 1e-6).length, 1, "joined: one run, nothing cut");
    },
  },
  {
    name: "render: a config without beyondStaff draws its notes' ordinary ledgers and no continued line",
    fn: () => {
      const config = CNBConfig.createDefault();
      const d = draw(config, [0, 2, 5], {});
      eq(d.lines.length, 0, "no continued lines");
      eq(d.r.notes.map(n => n.gapLedgers), [[0], [0, 2], []], "the default's ledger rules");
      eq(d.ledgers.length, 3, "drawn as ledgers");
    },
  },
  {
    name: "render: names only with opts.names, beams only with opts.beamPairs",
    fn: () => {
      const config = fixture("kite-4-369");
      const plain = draw(config, [-1, 0, 1, 2], {});
      eq(plain.names.length, 0, "no names");
      eq(plain.beams.length, 0, "no beams");
      const named = draw(config, [-1, 0, 1], { names: true });
      eq(named.names.map(n => n.textContent), ["B −1", "C 0", "C♯ 1"], "names and semitones");
      const beamed = draw(config, [-1, 0, 1, 2], { beamPairs: true });
      eq(beamed.beams.length, 2, "two pairs, two beams");
    },
  },
  {
    name: "render: stems and beams are drawn before the noteheads, each stem clipped to the outside of its own notehead (session 105)",
    fn: () => {
      for (const beamPairs of [false, true]) {
        const { r } = draw(fixture("kite-4-369"), [-1, 0, 1, 2], { beamPairs });
        const kids = r.svg.children;
        const at = (pred) => kids.map((k, i) => (pred(k) ? i : -1)).filter(i => i >= 0);
        const stems = at(k => k.tag === "line" && k.attrs.mask);
        const heads = at(k => k.tag === "g");
        const beams = at(k => String(k.attrs.class || "") === "cnb-passage-beam");
        const label = `beamPairs ${beamPairs}`;
        eq(stems.length, 4, `${label}: four stems`);
        eq(heads.length, 4, `${label}: four noteheads`);
        assert([...stems, ...beams].every(i => i < Math.min(...heads)), `${label}: stems and beams before the noteheads`);
        stems.forEach((i, n) => {
          const mask = kids[i - 1];
          eq(kids[i].attrs.mask, `url(#${mask.attrs.id})`, `${label}: stem ${n}'s mask`);
          eq(mask.children.length, 2, `${label}: stem ${n} on one notehead`);
          const head = kids[heads[n]];
          eq(mask.children[1].attrs.d, head.children[0].attrs.d, `${label}: its outline`);
          assert(mask.children[1].attrs.transform.startsWith(head.attrs.transform + " "), `${label}: where it is drawn`);
        });
      }
    },
  },
  {
    name: "render: the passage is on the cards' background, and its hollows are filled with it (session 105)",
    fn: () => {
      const config = CNBConfig.createDefault();
      config.display.card.background = "#f4ecd8";
      const { r } = draw(config, [0, 1], {});
      eq(r.svg.style.background, "#f4ecd8", "the drawing's background");
      eq(byClass(r.svg, "cnb-hollow").map(h => h.attrs.fill), ["#f4ecd8"], "C sharp's hollow");
    },
  },
];
