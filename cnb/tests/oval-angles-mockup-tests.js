/**
 * oval-angles-mockup-tests.js — tests for docs/planning/oval-angles-mockups/mockup.js
 * (session 84): the ovals the sheet draws, read from their SVGs as the page
 * reads them, and the notations it draws them in.
 */

import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { CNBConfig } from "../src/cnb-config.js";
import { CNBNotehead } from "../src/cnb-notehead.js";
import { CNBBuiltinShapes } from "../ui/builtin-shapes.js";
import { parseSvgDocument } from "./svg-stub.js";
import { OVALS, STAVES, CASES, readOval, withPitchPoint, caseConfig, describe, caseNote, sideOffset }
  from "../../docs/planning/oval-angles-mockups/mockup.js";

const OVALS_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "assets", "shapes", "ovals");
const PARSER = { parseFromString: parseSvgDocument };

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

/** An oval's shape as the page has it. */
function shapeOf(oval) {
  if (oval.source === "builtin") return CNBBuiltinShapes.get(oval.name);
  const text = readFileSync(path.join(OVALS_DIR, oval.name + ".svg"), "utf8");
  return readOval(oval.name, text, PARSER);
}

export const tests = [
  { name: "OVALS: five angles with stems through the middle and five on the sides, and ellipse-45deg beside them", fn: () => {
      deepEq(OVALS.map(o => o.name), ["ellipse-20deg", "ellipse-25deg", "ellipse-30deg", "ellipse-45deg", "ellipse-45deg-1p42",
        "ellipse-60deg", "ellipse-20deg-side", "ellipse-25deg-side", "ellipse-30deg-side", "ellipse-45deg-side", "ellipse-60deg-side"], "names");
      deepEq(CASES.map(c => [STAVES[c.staff].name, c.height]), [["3-6-9", 4], ["4-8", 3], ["3-5-7-9", 3]], "staffs and heights");
    }},

  { name: "readOval: each SVG imports, 4 semitones tall, its stems where its name says; at 45° as wide as tall", fn: () => {
      for (const oval of OVALS) {
        const shape = shapeOf(oval);
        assert(shape.semitoneHeight === 4, `${oval.name}: 4 semitones tall`);
        const up = shape.anchors.crotchetUp;
        if (oval.stems === "middle") assert(up.x === 0, `${oval.name}: stem through the middle`);
        else approx(up.x, shape.naturalWidth / 2 - 19.5, `${oval.name}: stem's right edge on the side`, 0.01);
      }
      const at45 = shapeOf(OVALS.find(o => o.name === "ellipse-45deg-1p42"));
      approx(at45.naturalWidth / at45.naturalHeight, 1, "45°: as wide as tall", 1e-4);
    }},

  { name: "withPitchPoint: 2/3 of the way up puts the reference point a sixth of the height above the centre; the middle, none", fn: () => {
      const shape = shapeOf(OVALS[0]);
      const ref = withPitchPoint(shape, 2 / 3).reference;
      assert(ref.x === 0, "2/3 up: x 0");
      approx(ref.y, -shape.naturalHeight / 6, "2/3 up: y", 1e-9);
      assert(!("reference" in withPitchPoint(shape, 1 / 2)), "the middle");
      assert(!("reference" in shape), "the input unchanged");
      // Drawn 3 semitones tall (scale 0.75 of its 4 at 1 px a native unit),
      // the head moves down half a semitone: 2 semitones below its pitch, 1 above.
      approx(CNBNotehead.referenceShift(withPitchPoint(shape, 2 / 3), 0.75), 50, "half a semitone down", 1e-6);
    }},

  { name: "caseConfig: valid, and names the shape, staff, height and pitch point it says, solid and hollow by turns", fn: () => {
      for (const oval of OVALS) {
        const shape = shapeOf(oval);
        for (const c of CASES) {
          const config = caseConfig({ name: oval.name, shape, ...c });
          const v = CNBConfig.validate(config);
          assert(v.valid, `${oval.name} ${c.staff}: ${v.errors.join("; ")}`);
          deepEq(config.staff.semitonePattern, STAVES[c.staff].semitonePattern, `${oval.name} ${c.staff}: staff`);
          assert((config.shapes[oval.name].reference !== undefined) === (c.pitchPoint !== 1 / 2), `${oval.name} ${c.staff}: pitch point`);
          for (let pc = 0; pc < 12; pc++) {
            const r = CNBConfig.resolveNotehead(config, pc, "crotchet", null);
            assert(r.shape === oval.name, `${oval.name}: shape`);
            assert(r.heightSemis === c.height, `${oval.name}: height ${c.height}`);
            approx(r.widthSemis / r.heightSemis, shape.naturalWidth / shape.naturalHeight, `${oval.name}: proportions kept`, 1e-9);
            assert(r.hollow === (pc % 2 === 1), `${oval.name}: pc ${pc} hollow by turns`);
          }
        }
      }
    }},

  { name: "sideOffset: on the side on 3-6-9 at 4 tall; describe and caseNote state the angle, stems, axes and width", fn: () => {
      for (const oval of OVALS.filter(o => o.stems === "sides")) {
        const shape = shapeOf(oval);
        approx(sideOffset(shape, 4, 3), 0, `${oval.name}: 3-6-9, 4 tall`, 0.002);
        assert(new RegExp(`turned ${oval.angle}°, stems on its sides; axes 1\\.42 : 1`).test(describe(oval, shape)), describe(oval, shape));
        assert(/stem edge on the side/.test(caseNote(oval, shape, CASES[0])), caseNote(oval, shape, CASES[0]));
      }
      const first = OVALS[0], shape = shapeOf(first);
      assert(/turned 20°, stems through the middle; axes 1\.42 : 1; width ÷ height 1\.30/.test(describe(first, shape)), describe(first, shape));
      assert(/2\/3 of the way up/.test(caseNote(first, shape, CASES[1])) && !/stem edge/.test(caseNote(first, shape, CASES[1])), caseNote(first, shape, CASES[1]));
      const builtin = OVALS.find(o => o.source === "builtin");
      assert(/axes 5 : 3/.test(describe(builtin, shapeOf(builtin))), "ellipse-45deg's axes");
    }},
];
