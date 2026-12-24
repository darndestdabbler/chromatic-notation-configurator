/**
 * cnb-stem.js — Module 8: Stem
 *
 * Computes stem direction/geometry using the 4-point anchor model and renders a
 * simple vertical line at the engine's stem size: its thickness and length
 * are LilyPond's, in staff spaces, so no config setting changes them
 * (session 34).
 *
 * Public API mirrors the Architecture Plan §6.
 */

import { CNBStaff } from "./cnb-staff.js";
import { CNBNotehead } from "./cnb-notehead.js";

// LilyPond's stem, which the engine leaves at its defaults (session 34,
// measured against the engine): 0.13 staff spaces thick (1.3 staff-line
// thicknesses), 3.5 staff spaces long for a crotchet or a minim, and
// shortened by up to 1 staff space (stem-shorten). Lengths in half spaces.
const STEM_THICKNESS = 0.13;
const STEM_LENGTH = 7;
const STEM_SHORTEN = 2;

const NS = "http://www.w3.org/2000/svg";

function svgEl(tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  return e;
}

/**
 * The mask that hides a stem inside its noteheads' outlines (session 105):
 * white over the stem's box, black inside each head. Its id is made from
 * what it draws, so two masks in a page share one only when they are the
 * same mask, and a drawing is the same each time.
 */
function headsMask({ x, y1, y2, thickness }, heads) {
  const box = { x: x - thickness, y: Math.min(y1, y2) - thickness,
    width: 2 * thickness, height: Math.abs(y2 - y1) + 2 * thickness };
  const paths = heads.map(h => ({ d: h.shape.svgPath,
    transform: `translate(${h.x},${h.y}) scale(${h.scaleX},${h.scaleY})`, fill: "black" }));
  let hash = 5381;
  for (const ch of JSON.stringify([box, paths])) hash = (Math.imul(hash, 33) ^ ch.charCodeAt(0)) >>> 0;
  const mask = svgEl("mask", { id: `cnb-stem-mask-${hash.toString(36)}`, maskUnits: "userSpaceOnUse", ...box });
  mask.appendChild(svgEl("rect", { ...box, fill: "white" }));
  for (const p of paths) mask.appendChild(svgEl("path", p));
  return mask;
}

export const CNBStem = {
  /** The engine's stem thickness, in staff spaces (session 34). */
  THICKNESS: STEM_THICKNESS,

  /**
   * Decide stem direction based on chord semitone average vs staff midpoint.
   * With an enabled axis (set 014, design §2.5) the chord's axis-position
   * average is compared against the midpoint's axis position instead —
   * same `<` → up, ≥ → down form.
   * @param {number[]} chordSemitones
   * @param {number} staffMidpoint
   * @param {object} [axis]  gridContext.axis; absent/disabled = linear
   * @returns {"up"|"down"}
   */
  direction(chordSemitones, staffMidpoint, axis) {
    if (axis && axis.enabled) {
      const avgPos = chordSemitones.reduce((a, s) => a + axis.positionOfSemi(s), 0) / chordSemitones.length;
      return avgPos < axis.positionOfSemi(staffMidpoint) ? "up" : "down";
    }
    const avg = chordSemitones.reduce((a, b) => a + b, 0) / chordSemitones.length;
    return avg < staffMidpoint ? "up" : "down";
  },

  /**
   * Compute stem geometry. Returns null if the shape has no anchors or duration
   * is not crotchet/minim.
   *
   * @param {object} config          Full CNB config (staff geometry)
   * @param {object} opts
   * @param {object} opts.gridContext  the grid the noteheads are drawn on
   *        (CNBGrid.create): its pxPerSemi, semiToY and axis give the staff
   *        space and the middle line
   * @param {object} opts.shape
   * @param {number} opts.scaleFactor
   * @param {number} opts.centerX
   * @param {number[]} opts.noteYPositions   Array of Y coordinates for each notehead in the chord
   * @param {"up"|"down"} opts.direction
   * @param {string} opts.duration          Duration name ("crotchet", "minim", etc.)
   * @param {number[]} [opts.headOffsets=[0]]  Each repeated head's x, px
   *        from the group's centre (CNBCard.repeatLayout's offsets). Repeat
   *        mode (session 18) draws a minim as a group of heads; since session
   *        72 its stem attaches to one of them as a single head's stem does,
   *        the last head when the stem is up and the first when it is down,
   *        as engine 1.9.0 engraves it with cnb:multinote-stem-on-head.
   * @param {number} [opts.scaleX=scaleFactor]  Horizontal scale of a sized
   *        notehead (session 22, CNBNotehead.measure's scaleX); the anchor's
   *        x offset uses it, its y offset uses scaleFactor (= scaleY).
   * @returns {{x:number,y1:number,y2:number,thickness:number}|null}
   */
  geometry(config, { gridContext, shape, scaleFactor, scaleX = scaleFactor, centerX, noteYPositions, direction, duration, headOffsets = [0] }) {
    if (!shape.anchors) return null;
    // only crotchet/minim have stems
    if (duration !== "crotchet" && duration !== "minim") return null;

    // A minim point left out is the crotchet's (session 104).
    const suffix = direction === "up" ? "Up" : "Down";
    const anchor = (duration === "minim" && shape.anchors["minim" + suffix]) || shape.anchors["crotchet" + suffix];
    if (!anchor) return null;

    // The head is drawn with its shape's reference point on its pitch
    // (session 60), so the stem's attached end moves with it; its far end
    // stays LilyPond's length from the far notehead's pitch.
    const anchorYpx = anchor.y * scaleFactor + CNBNotehead.referenceShift(shape, scaleFactor);

    // The engine's stem (session 34), in staff spaces.
    const pxPerHalfSpace = CNBStaff.staffSpacePx(config, gridContext) / 2;
    const thickness = STEM_THICKNESS * 2 * pxPerHalfSpace;

    // The anchor is the stem's centre, as the SVG's stem rect draws it
    // (session 40); the export writes the attachment half a stem outward of
    // it, where LilyPond puts the stem's edge (LY spec §4.4c). A repeated
    // minim's stem stands on one head of its group as on a single head:
    // the last when up, the first when down (session 72, LY spec §4.4c).
    // (Summed through the edge, as before session 72, so a single head
    // draws byte for byte as it did.)
    const head = direction === "up" ? Math.max(...headOffsets) : Math.min(...headOffsets);
    const side = direction === "up" ? 1 : -1;
    const edgeX = centerX + head + (anchor.x * scaleX + side * thickness / 2);
    const stemX = edgeX - side * thickness / 2;

    const low = Math.max(...noteYPositions);
    const high = Math.min(...noteYPositions);
    const dir = direction === "up" ? 1 : -1;
    // The stem starts at the near notehead's anchor and runs past the far
    // one's pitch.
    const y1 = (direction === "up" ? low : high) + anchorYpx;
    const farY = direction === "up" ? high : low;
    const far = dir * (gridContext.semiToY(config.staff.midpoint) - farY) / pxPerHalfSpace;
    const y2 = farY - dir * CNBStem.length(far, CNBStaff.lilypondPositions(config)) * pxPerHalfSpace;

    return { x: stemX, y1, y2, thickness };
  },

  /**
   * LilyPond's length for a crotchet or minim stem, from the far notehead's
   * centre to the stem's end, in half staff spaces (measured against the
   * engine, session 34). The full length is 3.5 staff spaces. A stem whose
   * far notehead is on the middle line or beyond it, in the stem's
   * direction, is shortened by a third of a half space for each half space
   * its full length would reach past one staff space beyond the staff's
   * radius, by at most one staff space (LilyPond's stem-shorten). The engine
   * sets no-stem-extend, so no stem is carried to the middle line.
   *
   * @param {number} far  the far notehead's staff position, half staff
   *        spaces from the middle line, positive in the stem's direction
   * @param {number[]} staffPositions  the staff's lines, LilyPond staff
   *        positions (CNBStaff.lilypondPositions)
   * @returns {number} half staff spaces
   */
  length(far, staffPositions) {
    if (far < 0 || staffPositions.length === 0) return STEM_LENGTH;
    const radius = (Math.max(...staffPositions) - Math.min(...staffPositions)) / 2;
    const reach = far + STEM_LENGTH - (radius + 2);
    return STEM_LENGTH - Math.min(STEM_SHORTEN, Math.max(0, reach / 3));
  },

  /**
   * Render a stem line given precomputed geometry. Returns null if geometry is
   * null. The stem is drawn only outside the outline of every notehead on it
   * (session 105), as engine 1.13.0 engraves it: the line keeps its ends, and
   * a mask, put before it, hides what is inside a head, hollow or solid.
   * Draw it before the noteheads: the engine layers it under them.
   * @param {SVGElement} svgParent
   * @param {{x:number,y1:number,y2:number,thickness:number}|null} stemGeometry
   * @param {Array<{shape:object, x:number, y:number, scaleX:number, scaleY:number}>} [heads=[]]
   *        the noteheads on the stem, each where CNBNotehead.render draws it
   * @returns {SVGLineElement|null}
   */
  render(svgParent, stemGeometry, heads = []) {
    if (!stemGeometry) return null;
    const line = document.createElementNS(NS, "line");
    line.setAttribute("x1", String(stemGeometry.x));
    line.setAttribute("x2", String(stemGeometry.x));
    line.setAttribute("y1", String(stemGeometry.y1));
    line.setAttribute("y2", String(stemGeometry.y2));
    line.setAttribute("stroke", "#000000");
    line.setAttribute("stroke-width", String(stemGeometry.thickness));
    if (heads.length > 0) {
      const mask = headsMask(stemGeometry, heads);
      svgParent.appendChild(mask);
      line.setAttribute("mask", `url(#${mask.getAttribute("id")})`);
    }
    svgParent.appendChild(line);
    return line;
  },
};
