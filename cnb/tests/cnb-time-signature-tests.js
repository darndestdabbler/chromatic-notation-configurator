/**
 * cnb-time-signature-tests.js — Module 25, the time signature (session 100)
 *
 * The signature's size and center as the engine engraves them (engine
 * 1.12.0, cnb/time-signature.ly), its digits drawn where LilyPond lays them
 * out, and the pinned figures held to LilyPond's own layout by an engine
 * test that measures them again.
 */

import { CNBConfig } from "../src/cnb-config.js";
import { CNBGrid } from "../src/cnb-grid.js";
import { CNBLilypond } from "../src/cnb-lilypond.js";
import { CNBTimeSignature } from "../src/cnb-time-signature.js";
import { withSvgStub } from "./svg-stub.js";
import { findEngine, measureTimeSignatures } from "./engine-probe.js";

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function approx(a, b, msg, tol = 1e-9) {
  if (!(Math.abs(a - b) <= tol)) throw new Error(`${msg || "approx"}: expected ${b}, got ${a}`);
}

/** The default 4-8 staff, 4 semitones a staff space, with a time signature setting. */
function staff48(timeSignature = {}) {
  const config = CNBConfig.createDefault();
  config.timeSignature = { sizeSemis: null, anchor: "bottom", anchorSemi: null, ...timeSignature };
  return config;
}

/** A 3-6-9 staff, 3 semitones a staff space, with a time signature setting. */
function staff369(timeSignature = {}) {
  const config = staff48(timeSignature);
  config.staff = { semitonePattern: [3, 6, 9], midpoint: 12, semitonesPerStaffSpace: 3 };
  return config;
}

/** The optical sizes and the magnifications that pick them. */
const DESIGNS = { 11: 11.22, 13: 12.6, 14: 14.14, 16: 15.87, 18: 17.82, 20: 20, 23: 22.45, 26: 25.2 };

export const tests = [
  { name: "figures: 2/4, 3/4 and 6/8 in the optical size the staff is drawn with, LilyPond's layout pinned", fn: () => {
      const config = staff48();   // magnification 7/4: emmentaler-26
      const f24 = CNBTimeSignature.figures(config, [2, 4]);
      assert(f24.size === 26, `optical size 26 at 7/4, got ${f24.size}`);
      assert(JSON.stringify(f24.x) === "[0,1.5717]" && JSON.stringify(f24.y) === "[-2.0159,1.9999]",
        `2/4's extents, got ${JSON.stringify([f24.x, f24.y])}`);
      assert(f24.digits.map(d => d.digit).join("") === "24", "numerator then denominator");
      assert(JSON.stringify(f24.digits.map(d => [d.x, d.y])) === "[[0.0677,0],[0,-2.0159]]",
        `2/4's digits, got ${JSON.stringify(f24.digits)}`);
      assert(f24.digits.every(d => /^M [-\d. LCZM]+$/.test(d.path)), "each digit an absolute path");
      config.engine.defaultMagnify = "1";
      const f68 = CNBTimeSignature.figures(config, [6, 8]);
      assert(f68.size === 20, `optical size 20 at 1, got ${f68.size}`);
      assert(JSON.stringify(f68.y) === "[-2.0001,2.0001]", `6/8's extents, got ${JSON.stringify(f68.y)}`);
      assert(CNBTimeSignature.FRACTIONS.join(" ") === "2/4 3/4 6/8", "the fractions drawn");
      assert(CNBTimeSignature.figures(config, [5, 4]) === null, "a fraction the preview does not draw");
      assert(CNBTimeSignature.measure(config, [5, 4]) === null, "nor measures");
    }},

  { name: "measure: LilyPond's own size and placement at the defaults", fn: () => {
      const m = CNBTimeSignature.measure(staff48(), [2, 4]);
      approx(m.scale, 1, "scale");
      approx(m.height, 4.0158, "height", 1e-9);
      approx(m.center, -0.008, "center, the digits' own asymmetry", 1e-9);
      approx(m.width, 1.5717, "width");
      approx(m.shift, 0, "the origin on the middle line");
      const six = CNBTimeSignature.measure(staff48(), [6, 8]);
      approx(six.center, 0, "6/8 centered");
      assert(CNBTimeSignature.center(staff48()) === null, "no center without an anchor's semitone");
      approx(CNBTimeSignature.height(staff48()), 4.0158 * 4, "LilyPond's own height in semitones, its 2/4's");
      approx(CNBTimeSignature.height(staff48({ sizeSemis: 10 })), 10, "a size set");
      assert(CNBTimeSignature.ANCHORS.join(" ") === "bottom middle top", "the anchors");
    }},

  { name: "center: the anchor's semitone above the middle, less the anchor's distance from the center", fn: () => {
      // The 4-8 staff's middle is semitone 12; its lowest line is 4, 8 below.
      approx(CNBTimeSignature.center(staff48({ sizeSemis: 10, anchor: "bottom", anchorSemi: 4 })), -3,
        "the trial: its bottom on the lowest line, 10 high");
      approx(CNBTimeSignature.center(staff48({ sizeSemis: 10, anchorSemi: 4 })), -3, "bottom by default");
      approx(CNBTimeSignature.center(staff48({ sizeSemis: 10, anchor: "middle", anchorSemi: 9 })), -3, "middle");
      approx(CNBTimeSignature.center(staff48({ sizeSemis: 10, anchor: "top", anchorSemi: 20 })), 3,
        "its top on the highest line");
      approx(CNBTimeSignature.center(staff48({ anchor: "bottom", anchorSemi: 4 })), -8 + 4.0158 * 2,
        "LilyPond's own height places the anchor");
      approx(CNBTimeSignature.center(staff48({ anchor: "middle", anchorSemi: 12 })), 0, "a center of 0 is real");
    }},

  { name: "measure: a size, an anchor and both on the 4-8 staff, as engine 1.12.0 engraves them", fn: () => {
      for (const fraction of [[2, 4], [3, 4], [6, 8]]) {
        const own = CNBTimeSignature.measure(staff48(), fraction);
        const size = CNBTimeSignature.measure(staff48({ sizeSemis: 10 }), fraction);
        approx(size.height, 2.5, `${fraction}: 10 semitones is 2.5 staff spaces`);
        approx(size.scale, 2.5 / own.height, `${fraction}: scale`);
        approx(size.center, own.center * size.scale, `${fraction}: scaled about its origin`);
        approx(size.width, own.width * size.scale, `${fraction}: width scaled`);
        const placed = CNBTimeSignature.measure(staff48({ anchor: "middle", anchorSemi: 9 }), fraction);
        approx(placed.height, own.height, `${fraction}: LilyPond's own height`);
        approx(placed.center, -0.75, `${fraction}: its middle on semitone 9, 0.75 staff spaces below`);
        const both = CNBTimeSignature.measure(staff48({ sizeSemis: 10, anchor: "bottom", anchorSemi: 4 }), fraction);
        approx(both.height, 2.5, `${fraction}: both, height`);
        approx(both.center, -0.75, `${fraction}: both, center`);
        approx(both.y[0], -2, `${fraction}: both, its bottom on the lowest line`);
        const top = CNBTimeSignature.measure(staff48({ sizeSemis: 10, anchor: "top", anchorSemi: 20 }), fraction);
        approx(top.y[1], 2, `${fraction}: its top on the highest line`);
        const zero = CNBTimeSignature.measure(staff48({ anchor: "middle", anchorSemi: 12 }), fraction);
        approx(zero.center, 0, `${fraction}: a center of 0 is on the middle`);
      }
      approx(CNBTimeSignature.measure(staff48({ anchorSemi: 4 }), [2, 4]).y[0], -2,
        "LilyPond's own 2/4, its bottom on the lowest line");
    }},

  { name: "measure: on the 3-6-9 staff and under a pitch axis the semitones are its staff's units", fn: () => {
      const both = CNBTimeSignature.measure(staff369({ sizeSemis: 10, anchor: "middle", anchorSemi: 9 }), [6, 8]);
      approx(both.height, 10 / 3, "3-6-9: height");
      approx(both.center, -1, "3-6-9: center");
      const axis = staff48({ sizeSemis: 4, anchor: "middle", anchorSemi: 3 });
      axis.staff = { semitonePattern: [2, 5, 8], midpoint: 7, semitonesPerStaffSpace: 3 };
      axis.pitchAxis = { enabled: true, kind: "pitch-class-map-v1", octaveStride: 7, axisUnitsPerStaffSpace: 2,
        pitchClasses: [0, 0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 6].map((position, pc) => ({ pc, position })) };
      const m = CNBTimeSignature.measure(axis, [2, 4]);
      approx(m.height, 2, "axis: 4 axis units is 2 staff spaces");
      approx(m.center, -1, "axis: D♯ at axis 2, 2 below G's 4");
      axis.timeSignature = { sizeSemis: 4, anchor: "bottom", anchorSemi: 2 };
      approx(CNBTimeSignature.center(axis), -1, "axis: its bottom on D, axis 1, 3 below the middle");
    }},

  { name: "render: the two digits' outlines, scaled and placed as measure says", fn: () => {
      const config = staff48({ sizeSemis: 10, anchor: "bottom", anchorSemi: 4 });
      const grid = CNBGrid.create(config, { minSemi: 0, maxSemi: 24 });
      withSvgStub(svg => {
        const g = CNBTimeSignature.render(svg, grid, config, [6, 8], 50);
        assert(svg.children[0] === g && g.getAttribute("class") === "cnb-time-signature", "a g appended");
        const m = CNBTimeSignature.measure(config, [6, 8]);
        const fig = CNBTimeSignature.figures(config, [6, 8]);
        const space = 4 * config.display.pxPerSemi;
        const middle = grid.semiToY(12);
        const t = g.getAttribute("transform").match(/^translate\(([^,]+),([^)]+)\) scale\(([^)]+)\)$/);
        approx(Number(t[1]), 50, "left edge at x");
        approx(Number(t[2]), middle - m.shift * space, "origin at its height above the middle");
        approx(Number(t[3]), m.scale * space, "staff spaces to px, scaled");
        assert(g.children.length === 2, "two digits");
        g.children.forEach((p, i) => {
          assert(p.getAttribute("class") === "cnb-time-signature-digit", "digit class");
          assert(p.getAttribute("d") === fig.digits[i].path, "the digit's outline");
          assert(p.getAttribute("fill") === "#000000", "black");
          assert(p.getAttribute("transform") === `translate(${fig.digits[i].x},${-fig.digits[i].y}) scale(0.004)`,
            `digit ${i} placed, got ${p.getAttribute("transform")}`);
        });
        // The ink's top and bottom in px: the origin's y less the extents.
        const top = Number(t[2]) - fig.y[1] * Number(t[3]);
        const bottom = Number(t[2]) - fig.y[0] * Number(t[3]);
        approx(bottom - top, 2.5 * space, "drawn 2.5 staff spaces high", 1e-9);
        approx((top + bottom) / 2, middle + 0.75 * space, "centered 0.75 staff spaces below the middle", 1e-9);
        assert(CNBTimeSignature.render(svg, grid, config, [5, 4], 0) === null, "nothing for another fraction");
      });
    }},

  // Engine-backed: the pinned figures are LilyPond's own layout, in every
  // optical size. Skips with the reason logged without LilyPond or the engine.
  { name: "time signature digits (engine): the pinned figures are LilyPond's layout of 2/4, 3/4 and 6/8 in every optical size", fn: async () => {
      const engine = findEngine();
      if (engine.skip) { console.log(`      (skipped: ${engine.skip})`); return; }
      const failures = [];
      await Promise.all(Object.entries(DESIGNS).map(async ([size, design]) => {
        const config = staff48();
        config.engine.defaultMagnify = String(design / 20);
        const r = await measureTimeSignatures(engine, CNBLilypond.generate(config), "\\time 2/4 c'4 \\time 3/4 c'4 \\time 6/8 c'4");
        if (r.error) { failures.push(`${size}: ${r.error.slice(0, 300)}`); return; }
        for (const sig of r.signatures) {
          const label = `emmentaler-${size} ${sig.fraction.join("/")}`;
          const fig = CNBTimeSignature.figures(config, sig.fraction);
          if (!fig) { failures.push(`${label}: not drawn`); continue; }
          const near = (a, b, what) => { if (!(Math.abs(a - b) <= 0.001)) failures.push(`${label} ${what}: engraved ${a}, pinned ${b}`); };
          if (sig.font !== `Emmentaler-${fig.size}`) failures.push(`${label}: engraved in ${sig.font}, drawn in ${fig.size}`);
          near(sig.origin, 0, "origin above the middle");
          near(sig.x[0], fig.x[0], "left"); near(sig.x[1], fig.x[1], "right");
          near(sig.y[0], fig.y[0], "bottom"); near(sig.y[1], fig.y[1], "top");
          const names = { 2: "two", 3: "three", 4: "four", 6: "six", 8: "eight" };
          if (sig.digits.map(d => d.glyph).join(" ") !== fig.digits.map(d => names[d.digit]).join(" ")) {
            failures.push(`${label}: glyphs ${sig.digits.map(d => d.glyph)}`);
            continue;
          }
          sig.digits.forEach((d, i) => { near(d.x, fig.digits[i].x, `digit ${i} x`); near(d.y, fig.digits[i].y, `digit ${i} y`); });
        }
        if (r.signatures.length !== 3) failures.push(`${size}: ${r.signatures.length} signatures engraved`);
      }));
      assert(failures.length === 0, failures.join("\n"));
    }},
];
