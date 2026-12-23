/**
 * oval-4-3579-mockup-tests.js — tests for docs/planning/oval-4-3579-mockups/mockup.js
 * (session 83): the oval geometry and trial notations the investigation's
 * tables and pictures, and the operator's decisions, rest on.
 */

import { CNBConfig } from "../src/cnb-config.js";
import { CNBNotehead } from "../src/cnb-notehead.js";
import { ovalGeometry, ovalShape, trialConfig, MOCKUP_RATIO, describe, VARIANTS }
  from "../../docs/planning/oval-4-3579-mockups/mockup.js";

function assert(condition, message) {
  if (!condition) throw new Error(message || "Assertion failed");
}

function approx(a, b, msg, tol = 0.005) {
  if (!(Math.abs(a - b) <= tol)) throw new Error(`${msg || "approx"}: expected ${b}, got ${a}`);
}

function deepEq(a, b, msg) {
  const x = JSON.stringify(a), y = JSON.stringify(b);
  if (x !== y) throw new Error(`${msg || "deepEq"}: expected ${y}, got ${x}`);
}

export const tests = [
  { name: "ovalGeometry: the investigation's table, the mockup's oval 4 semitones tall at 34°, 45°, 60° and 90°", fn: () => {
      for (const [angle, width, step] of [[34, 4.54, 3.80], [45, 4.00, 3.77], [60, 3.37, 3.82], [90, 2.82, 4.00]]) {
        const g = ovalGeometry({ angle, ratio: MOCKUP_RATIO, height: 4 });
        approx(g.height, 4, `${angle}°: height`, 1e-12);
        approx(g.width, width, `${angle}°: width`);
        approx(g.step, step, `${angle}°: stacking step`);
      }
    }},

  { name: "ovalGeometry: the formulas, height 2√(a²sin²θ + b²cos²θ) and width 2√(a²cos²θ + b²sin²θ), and the step smallest at 45°", fn: () => {
      for (const ratio of [1.2, MOCKUP_RATIO, 1.667, 2.3]) {
        for (let angle = 0; angle <= 90; angle += 5) {
          const g = ovalGeometry({ angle, ratio, height: 3 });
          const t = angle * Math.PI / 180, s = Math.sin(t), c = Math.cos(t);
          approx(2 * Math.sqrt(g.a ** 2 * s * s + g.b ** 2 * c * c), 3, `r ${ratio} ${angle}°: height`, 1e-12);
          approx(g.a / g.b, ratio, `r ${ratio} ${angle}°: axes`, 1e-12);
          assert(g.step >= 2 * ratio / (ratio * ratio + 1) * 3 - 1e-12, `r ${ratio} ${angle}°: no step below 45°'s`);
        }
        const at45 = ovalGeometry({ angle: 45, ratio, height: 3 });
        approx(at45.width, 3, `r ${ratio}: as wide as tall at 45°`, 1e-12);
        approx(at45.step, 2 * ratio / (ratio * ratio + 1) * 3, `r ${ratio}: 45°'s step`, 1e-12);
      }
    }},

  { name: "ovalGeometry: a minor third stacks at 3 semitones tall and at 2.3 : 1, not at 4 with the mockup's oval", fn: () => {
      assert(ovalGeometry({ angle: 45, height: 3 }).step < 3, "3 semitones tall, 45°");
      assert(ovalGeometry({ angle: 45, ratio: 2.3, height: 4 }).step < 3, "2.3 : 1, 4 tall, 45°");
      for (const angle of [34, 45, 60, 90]) {
        assert(ovalGeometry({ angle, height: 4 }).step > 3, `${angle}°, 4 tall: across the stem`);
      }
    }},

  { name: "ovalShape: the drawn path's box is the geometry's, in 100 units a semitone, its stems on the outline", fn: () => {
      for (const angle of [34, 45, 60, 90]) {
        const shape = ovalShape({ angle, height: 4 });
        const g = ovalGeometry({ angle, height: 4 });
        const box = CNBNotehead.box(shape);
        approx((box.y[1] - box.y[0]) / 100, 4, `${angle}°: drawn height`, 0.002);
        approx((box.x[1] - box.x[0]) / 100, g.width, `${angle}°: drawn width`, 0.002);
        approx(shape.semitoneHeight, shape.naturalHeight / 100, `${angle}°: semitoneHeight`, 1e-12);
        approx(-shape.anchors.crotchetUp.y / 100, g.step / 2, `${angle}°: up stem on the outline`, 1e-9);
      }
    }},

  { name: "trialConfig: each staff's pattern and spacing, the ovals solid and hollow by turns, the dozenal clef, valid", fn: () => {
      const s369 = trialConfig({ angle: 45, staff: "369" });
      deepEq(s369.staff.semitonePattern, [3, 6, 9], "3-6-9");
      assert(s369.staff.semitonesPerStaffSpace === 3, "3 semitones a staff space");
      const s3579 = trialConfig({ angle: 45 });
      deepEq(s3579.staff.semitonePattern, [3, 5, 7, 9], "3-5-7-9 by default");
      assert(s3579.staff.semitonesPerStaffSpace === 2, "2 semitones a staff space");
      for (const config of [s369, s3579]) {
        assert(CNBConfig.validate(config).valid, "valid");
        for (let pc = 0; pc < 12; pc++) {
          assert(CNBConfig.resolveNotehead(config, pc, "crotchet", null).hollow === (pc % 2 === 1), `pc ${pc} hollow by turns`);
        }
        assert(config.clef.enabled && config.clef.active === "dozenal", "the dozenal clef");
      }
    }},

  { name: "describe: every case the page draws states its numbers", fn: () => {
      for (const v of VARIANTS) {
        const text = describe(v);
        assert(/semitones tall/.test(text) && /clear at/.test(text), `${v.id}: ${text}`);
      }
      assert(/a minor third stacks/.test(describe(VARIANTS.find(v => v.id === "a45h3"))), "3 tall: minor thirds stack");
      assert(/a minor third does not stack/.test(describe(VARIANTS.find(v => v.id === "a60"))), "60°, 4 tall: they do not");
    }},
];
