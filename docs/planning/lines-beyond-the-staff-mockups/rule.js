/**
 * rule.js — a prototype of the lines beyond the staff that the design
 * proposes (session 93, docs/planning/lines-beyond-the-staff-design.md), for
 * the mock-ups and the design's tables. It is not the Configurator's code:
 * the build session puts the rule in CNBLedgerSet, in place of
 * octaveGroupLedgers.
 *
 * Semitones are the Configurator's, 12 the staff's middle. On a linear
 * staff whose pattern repeats by octave:
 *
 *   - The engraved staff is the pattern over staff.midpoint ± 12 (LY spec
 *     §5.1a). A note within its outer lines takes no continued line.
 *   - The continued lines are the pattern's lines beyond the outer lines,
 *     in groups: a group is a run of lines at most a staff space apart.
 *   - A note beyond the staff takes every continued line between the staff
 *     and it, and the one it is on. A note between two lines of a group
 *     takes the next one too. A note in a gap takes the next line beyond it
 *     (reveal "line", B) or the whole next group ("group", D) when its head
 *     REACHES that line, or, with floatReveals (the setting "floating", the
 *     default "next-group"), when it FLOATS: it touches none of its
 *     landmarks, the last line drawn and, with guidesHoldBack (the setting
 *     "gapLedgersHold", on by default), the gap ledgers in its gap.
 *     (The operator's decisions of 2026-12-12, design §11.)
 *   - Under "group" a group that is drawn at all is drawn whole.
 *   - Gap ledgers (the design's first draft called them gap guides) are the
 *     notation's own ledgers (its templates), as the preview draws them.
 *
 * The touch test measures the notation's NOMINAL head: one extent for the
 * notation, the mean over the twelve pitch classes' crotchet noteheads (no
 * key) of each head's nominal height (heightSemis, else the shape's
 * semitoneHeight) about its pitch, placed by its shape's reference point
 * (its pitch point). A head touches a line when the line is within its
 * extent or within half a staff line (0.05 staff spaces) of its edge.
 */
import { CNBConfig } from "../../../cnb/src/cnb-config.js";
import { CNBStaff } from "../../../cnb/src/cnb-staff.js";
import { CNBNotehead } from "../../../cnb/src/cnb-notehead.js";
import { CNBLedgerSet } from "../../../cnb/src/cnb-ledger-set.js";

/** Half a staff line (0.1 staff spaces), in staff spaces: the float test's tolerance. */
export const FLOAT_TOLERANCE = 0.05;

/** Comparing distances in semitones, a tie is a tie. */
const EPS = 1e-9;

/**
 * The notation's nominal head, about its pitch, in semitones, Y up:
 * { bottom, top } (Kite 4-369 −2 and 2; the 3-semitone ovals −2 and 1).
 */
export function nominalHead(config) {
  const shapes = config.shapes || {};
  let bottom = 0, top = 0, n = 0;
  for (let pc = 0; pc < 12; pc++) {
    const head = CNBConfig.resolveNotehead(config, pc, "crotchet", null);
    const shape = shapes[head.shape];
    if (!shape) continue;
    const height = head.heightSemis ?? shape.semitoneHeight;
    const scaleY = height / shape.naturalHeight;          // semitones a native unit
    const centre = -CNBNotehead.referenceShift(shape, scaleY); // drawn below the pitch by the shift
    bottom += centre - height / 2;
    top += centre + height / 2;
    n++;
  }
  return n ? { bottom: bottom / n, top: top / n } : { bottom: -1, top: 1 };
}

/**
 * One pitch class's own head, about its pitch, as nominalHead measures the
 * twelve: the alternative the operator is asked about (design §10, point 2).
 */
export function ownHead(config, pc) {
  const head = CNBConfig.resolveNotehead(config, pc, "crotchet", null);
  const shape = (config.shapes || {})[head.shape];
  if (!shape) return { bottom: -1, top: 1 };
  const height = head.heightSemis ?? shape.semitoneHeight;
  const centre = -CNBNotehead.referenceShift(shape, height / shape.naturalHeight);
  return { bottom: centre - height / 2, top: centre + height / 2 };
}

/** The engraved staff's lines (LY spec §5.1a). */
export function engravedLines(config) {
  const mid = config.staff.midpoint;
  return CNBStaff.getPositions(config, { minSemi: mid - 12, maxSemi: mid + 12 }).filter(s => s < mid + 12);
}

/** The pattern's lines over a range, split into groups (runs at most a staff space apart). */
function groupsOf(config, minSemi, maxSemi) {
  const sps = config.staff.semitonesPerStaffSpace || 1;
  const lines = CNBStaff.getPositions(config, { minSemi, maxSemi });
  const groups = [];
  for (const l of lines) {
    const g = groups[groups.length - 1];
    if (g && l - g[g.length - 1] <= sps + EPS) g.push(l); else groups.push([l]);
  }
  return groups;
}

/**
 * The lines a note at `semi` takes beyond the staff, under reveal "group"
 * (D) or "line" (B): { continued, guides }, each sorted semitones.
 *
 * `options`: the settings, and the alternatives drawn for the operator's
 * review; the defaults are the operator's decisions (design §11):
 *   head: "nominal" (one extent for the notation) | "own" (the note's own head)
 *   tolerance: the float test's, in staff spaces (FLOAT_TOLERANCE)
 *   floatReveals: true (setting floating "next-group") | false ("wait")
 *   guidesHoldBack: true (setting gapLedgersHold true) | false
 *   trigger: "reach-or-float" | "float-or-nearer", the review's first
 *     trigger, kept to compare (with guidesAnchor: a gap ledger in the gap
 *     counted as the last line for both of its tests)
 */
export function linesFor(config, semi, reveal = "group", options = {}) {
  const { head: headMode = "nominal", tolerance = FLOAT_TOLERANCE, guidesAnchor = false,
    trigger: triggerMode = "reach-or-float", guidesHoldBack = true, floatReveals = true } = options;
  const guides = CNBLedgerSet.ledgersFor(config, [semi], { minSemi: semi - 12, maxSemi: semi + 12 });
  const engraved = engravedLines(config);
  if (engraved.length === 0) return { continued: [], guides };
  const lo = engraved[0], hi = engraved[engraved.length - 1];
  if (semi >= lo && semi <= hi) return { continued: [], guides };

  const above = semi > hi;
  const dir = above ? 1 : -1;
  const edge = above ? hi : lo;
  const sps = config.staff.semitonesPerStaffSpace || 1;
  // Groups beyond the edge, nearest the staff first, each its lines from the staff outward.
  const groups = groupsOf(config, Math.min(semi, edge) - 24, Math.max(semi, edge) + 24)
    .map(g => g.filter(l => dir * (l - edge) > 0))
    .filter(g => g.length)
    .map(g => (above ? g : [...g].reverse()))
    .sort((a, b) => dir * (a[0] - b[0]));

  const taken = new Set();
  let last = edge;
  let next = null, nextGroup = null;
  for (const g of groups) {
    for (const l of g) {
      if (dir * (l - semi) <= 0) { taken.add(l); last = l; }       // passed, or on it
      else if (next === null) { next = l; nextGroup = g; }
    }
    if (reveal === "group" && g.some(l => taken.has(l))) g.forEach(l => taken.add(l));
  }
  if (next !== null && Math.abs(last - semi) > EPS) {
    const inGroup = Math.abs(next - last) <= sps + EPS;
    const head = headMode === "own" ? ownHead(config, ((semi % 12) + 12) % 12) : nominalHead(config);
    const tol = tolerance * sps + 1e-3;        // a thousandth of a semitone more: a touching head touches
    const bottom = semi + head.bottom, top = semi + head.top;
    const touches = l => l >= bottom - tol && l <= top + tol;
    let trigger;
    if (triggerMode === "float-or-nearer") {
      // The design's first trigger (session 93's review): kept to compare.
      if (guidesAnchor && !inGroup) {
        const anchor = guides.filter(g => dir * (g - last) > EPS && dir * (g - next) < -EPS)
          .sort((a, b) => dir * (b - a))[0];
        if (anchor !== undefined) last = anchor;
      }
      const nearEdge = above ? bottom : top;
      const floats = dir * (nearEdge - last) > tol;
      const nearer = Math.abs(semi - next) <= Math.abs(semi - last) + EPS;
      trigger = floats || nearer;
    } else {
      // The head REACHES the next line (its far edge touches it or passes it),
      // or, with floatReveals, it FLOATS: it touches none of its landmarks,
      // the last line and (with guidesHoldBack) the gap guides in this gap.
      const farEdge = above ? top : bottom;
      const reaches = dir * (farEdge - next) >= -tol;
      const landmarks = [last];
      if (guidesHoldBack) landmarks.push(...guides.filter(g => dir * (g - last) > EPS && dir * (g - next) < -EPS));
      const floats = !landmarks.some(touches);
      trigger = reaches || (floatReveals && floats);
    }
    if (inGroup || trigger) {
      if (reveal === "group") nextGroup.forEach(l => taken.add(l));
      else taken.add(next);
    }
  }
  const continued = [...taken].sort((a, b) => a - b);
  return { continued, guides: guides.filter(g => !taken.has(g)) };
}
