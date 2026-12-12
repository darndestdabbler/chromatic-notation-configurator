/**
 * cnb-ledger-set.js — Module 5: Ledger Set
 *
 * Evaluates ledger display rules (proximity/override) for a set of
 * noteheads and renders the resulting ledger lines.
 *
 * Key design points (Architecture Plan §5, Module 5):
 * - No "outside staff" hard gate: ledgers inside staff gaps (e.g. semi 12 in
 *   a 3-6-9 pattern) can be shown when a notehead triggers them.
 * - One rule for every ledger (session 70, docs/planning/ledger-rule-consult.md):
 *   a ledger answers a note only when no staff line lies between them, the
 *   note included, and a line lies beyond the ledger. There is no octave
 *   gate, so a note's ledgers are the same in every octave, and a note
 *   midway between two automatic ledgers takes both.
 * - The staff is periodic. ledgersFor() expands the staff pattern and the
 *   ledger spots one octave beyond the grid range so that viewport cropping
 *   does not change ledger decisions near the range edges.
 * - Set 014 (pitch axis): with an enabled gridContext.axis, resolve/render
 *   run the same algorithm in axis coordinates and key lines by axis
 *   position (design §2.4); otherwise the same rule in semitones.
 *
 * - The staff extensions (session 94, docs/planning/lines-beyond-the-staff-
 *   design.md §1, replacing session 90's interim "octave-groups"): with
 *   ledgers.beyondStaff "octave-pattern" on a linear staff, lines() gives a note beyond the engraved staff the staff's own
 *   lines continued, in their line groups (runs of lines at most a staff
 *   space apart): every one between the staff and the note, the one it is
 *   on, the next one when it lies between two lines of a group, and in a gap
 *   the next group (reveal "group") or line ("line") once the notation's
 *   nominal head (nominalHead) reaches it, or floats touching no line
 *   (floating "next-group"), a gap ledger it touches holding it
 *   (gapLedgersHold). Its gap ledgers, the notation's own ledgers, are given
 *   beside them.
 *
 * - The lines are drawn as the engine draws them (session 34): LilyPond's
 *   0.2 staff spaces thick, 1.5 notehead widths long, black, rounded ends.
 *
 * Dependencies: Module B (music), Module 4 (ledger line), Module 3 (staff:
 * only its staff-space size; the pattern expansion needed here is computed
 * locally), Module 1 (grid context is passed in).
 */

import { CNBMusic } from "./cnb-music.js";
import { CNBLedgerLine } from "./cnb-ledger-line.js";
import { CNBStaff } from "./cnb-staff.js";
import { CNBConfig } from "./cnb-config.js";
import { CNBNotehead } from "./cnb-notehead.js";
import { CNBPitchAxis } from "./cnb-pitch-axis.js";

// LilyPond's ledger line, which the engine leaves at its defaults (session
// 34, measured against the engine): 0.2 staff spaces thick (line thickness
// plus a tenth of a staff space), and as long as the notehead widened by a
// quarter of its width on each side (length-fraction 0.25).
const LEDGER_THICKNESS = 0.2;
const LEDGER_LENGTH = 1.5;
// A staff line, as the engine engraves it (session 34): 0.1 staff spaces.
const STAFF_LINE_THICKNESS = 0.1;

// The staff extensions' touch test (design §1.3): a head touches a line
// within half a staff line (0.05 staff spaces) of its edge, and a thousandth
// of a semitone more, so a head whose edge is on the line touches it.
const TOUCH_TOLERANCE = 0.05;
// Comparing distances in semitones, a tie is a tie.
const EPS = 1e-9;

/** Expand config.staff.semitonePattern to absolute positions within a range. */
function expandStaffPositions(config, minSemi, maxSemi) {
  const pattern = (config.staff && config.staff.semitonePattern) || [];
  const result = [];
  const minOct = Math.floor(minSemi / 12) - 1;
  const maxOct = Math.floor(maxSemi / 12) + 1;
  for (let oct = minOct; oct <= maxOct; oct++) {
    for (const s of pattern) {
      const abs = s + oct * 12;
      if (abs >= minSemi && abs <= maxSemi) result.push(abs);
    }
  }
  return result.sort((a, b) => a - b);
}

/** Default ledger width: the ledger for the first shape's notehead. */
function defaultLedgerWidth(config, pxPerSemi) {
  const names = Object.keys(config.shapes || {});
  if (names.length === 0) return CNBLedgerSet.width(2 * pxPerSemi);
  const shape = config.shapes[names[0]];
  const scaleFactor = (shape.semitoneHeight * pxPerSemi) / shape.naturalHeight;
  return CNBLedgerSet.width(shape.naturalWidth * scaleFactor);
}

/**
 * CNBLedgerSet.resolve on an enabled axis (design §2.4): the linear
 * algorithm with positions in place of semitones. Returns one
 * representative semitone (the lowest shown def) per axis position.
 */
function resolveOnAxis(noteSemitones, ledgerDefs, staffPositions, axis) {
  const staffPos = [...new Set(staffPositions.map(s => axis.positionOfSemi(s)))];
  const byPos = new Map();

  for (const noteSemi of noteSemitones) {
    const pc = CNBMusic.pitchClass(noteSemi);
    const notePos = axis.positionOfSemi(noteSemi);
    let nearestStaff = Infinity;
    for (const s of staffPos) {
      const d = Math.abs(notePos - s);
      if (d < nearestStaff) nearestStaff = d;
    }

    for (const ld of ledgerDefs) {
      const ledgerPos = axis.positionOfSemi(ld.semi);
      const between = CNBLedgerSet.isBetweenNoteAndStaff(notePos, ledgerPos, staffPos);

      let show = false;
      if (ld.triggerMode === "override") {
        show = ld.triggerPCs.includes(pc) && between;
      } else if (ld.triggerMode === "proximity") {
        // Strict `<` is load-bearing: shared positions and staff
        // coincidences produce exact ties, which must not add ledgers.
        show = Math.abs(notePos - ledgerPos) < nearestStaff && between;
      }
      if (show && !(byPos.has(ledgerPos) && byPos.get(ledgerPos) <= ld.semi)) {
        byPos.set(ledgerPos, ld.semi);
      }
    }
  }

  return [...byPos.values()].sort((a, b) => a - b);
}

export const CNBLedgerSet = {

  /**
   * The length of LilyPond's ledger line for a notehead (in repeat mode,
   * the group of repeated heads) of the given width, in the same units.
   * @param {number} headWidth
   * @returns {number}
   */
  width(headWidth) {
    return headWidth * LEDGER_LENGTH;
  },

  /**
   * Expand ledger templates into absolute-semitone ledger defs for every
   * octave overlapping the given range. Positions outside [minSemi, maxSemi]
   * are dropped. Proximity-mode templates are dropped entirely when
   * config.ledgers.proximityRule is false.
   *
   * @param {object} config
   * @param {{minSemi:number, maxSemi:number}} range
   * @returns {Array<{semi:number, triggerPCs:number[], triggerMode:string}>}
   */
  buildDefs(config, { minSemi, maxSemi }) {
    const ledgers = config.ledgers || {};
    const templates = ledgers.templates || [];
    const proximityEnabled = ledgers.proximityRule !== false;

    const defs = [];
    const minOct = Math.floor(minSemi / 12);
    const maxOct = Math.floor(maxSemi / 12);
    for (let oct = minOct; oct <= maxOct; oct++) {
      for (const t of templates) {
        if (t.triggerMode === "proximity" && !proximityEnabled) continue;
        const semi = t.semiWithinOctave + oct * 12;
        if (semi < minSemi || semi > maxSemi) continue;
        defs.push({
          semi,
          triggerPCs: (t.triggerPCs || []).slice(),
          triggerMode: t.triggerMode,
        });
      }
    }
    return defs.sort((a, b) => a.semi - b.semi);
  },

  /**
   * True when the ledger lies on the path connecting the note to the staff
   * (session 70): no staff line lies between the note and the ledger, either
   * included, and
   * - note below ledger → a staff line exists above the ledger
   * - note above ledger → a staff line exists below the ledger
   * - note at the ledger → true (unless the note sits on a staff line).
   *
   * The staff is conceptually periodic, so callers should pass staff
   * positions expanded beyond the note range (ledgersFor() does this).
   *
   * @param {number} noteSemi
   * @param {number} ledgerSemi
   * @param {number[]} staffPositions
   * @returns {boolean}
   */
  isBetweenNoteAndStaff(noteSemi, ledgerSemi, staffPositions) {
    const lo = Math.min(noteSemi, ledgerSemi);
    const hi = Math.max(noteSemi, ledgerSemi);
    if (staffPositions.some(s => s >= lo && s <= hi)) return false;
    if (noteSemi < ledgerSemi) return staffPositions.some(s => s > ledgerSemi);
    if (noteSemi > ledgerSemi) return staffPositions.some(s => s < ledgerSemi);
    return true;
  },

  /**
   * Determine which ledger positions to display for a set of noteheads.
   *
   * Override mode: show when the note's pitch class is in the def's
   * triggerPCs. Proximity mode: show when the note is strictly closer to the
   * ledger than to any staff line, so a note midway between two ledgers
   * takes both. Both modes additionally require isBetweenNoteAndStaff (no
   * staff line between the note and the ledger, one beyond the ledger). No
   * octave gate (session 70): a def answers any note the rule lets it.
   *
   * Axis mode (set 014, design §2.4): with an enabled axis, every input is
   * converted to axis positions at the top and the SAME predicates run in
   * axis coordinates — the strict `<` proximity rule, betweenness against
   * the deduplicated staff positions.
   * Defs collapsing onto one axis position yield ONE result: the lowest
   * shown def semitone at that position stands for the line.
   *
   * @param {number[]} noteSemitones
   * @param {Array<{semi:number, triggerPCs:number[], triggerMode:string}>} ledgerDefs
   * @param {number[]} staffPositions
   * @param {object} [axis]  gridContext.axis; absent/disabled = linear
   * @returns {number[]} sorted, de-duplicated ledger semitone positions
   */
  resolve(noteSemitones, ledgerDefs, staffPositions, axis) {
    if (axis && axis.enabled) return resolveOnAxis(noteSemitones, ledgerDefs, staffPositions, axis);

    // Linear path.
    const result = new Set();

    for (const noteSemi of noteSemitones) {
      const pc = CNBMusic.pitchClass(noteSemi);

      for (const ld of ledgerDefs) {
        if (ld.triggerMode === "override") {
          if (
            ld.triggerPCs.includes(pc) &&
            CNBLedgerSet.isBetweenNoteAndStaff(noteSemi, ld.semi, staffPositions)
          ) {
            result.add(ld.semi);
          }
        } else if (ld.triggerMode === "proximity") {
          let nearestStaff = Infinity;
          for (const s of staffPositions) {
            const d = Math.abs(noteSemi - s);
            if (d < nearestStaff) nearestStaff = d;
          }
          if (
            Math.abs(noteSemi - ld.semi) < nearestStaff &&
            CNBLedgerSet.isBetweenNoteAndStaff(noteSemi, ld.semi, staffPositions)
          ) {
            result.add(ld.semi);
          }
        }
      }
    }

    return [...result].sort((a, b) => a - b);
  },

  /**
   * The ledger semitones the preview draws for a set of noteheads on a grid
   * spanning `range`: the templates and the staff expanded one octave
   * beyond it (the staff is periodic, so cropping must not change a
   * decision near the edge; session 70 for the templates), resolved.
   * render() draws these; the LilyPond export writes them for every pitch
   * (session 34).
   *
   * @param {object} config
   * @param {number[]} noteSemitones
   * @param {{minSemi:number, maxSemi:number}} range
   * @param {object} [axis]  gridContext.axis; absent/disabled = linear
   * @returns {number[]} sorted ledger semitones
   */
  ledgersFor(config, noteSemitones, { minSemi, maxSemi }, axis) {
    const defs = CNBLedgerSet.buildDefs(config, { minSemi: minSemi - 12, maxSemi: maxSemi + 12 });
    const staffPositions = expandStaffPositions(config, minSemi - 12, maxSemi + 12);
    return CNBLedgerSet.resolve(noteSemitones, defs, staffPositions, axis && axis.enabled ? axis : null);
  },

  /**
   * The notation's nominal head (design §1.2): one extent for the notation,
   * which the staff extensions' touch test measures. For each of the twelve
   * pitch classes the crotchet notehead resolved with no key gives a box,
   * its height (heightSemis, else the shape's semitoneHeight) centred on the
   * shape's origin, moved by its reference point as the head is drawn
   * (CNBNotehead.referenceShift); the nominal head is the mean of their
   * bottoms and of their tops. Kite 4-369 −2 to 2; the 3-semitone ovals,
   * their pitch point half a semitone above the centre, −2 to 1.
   *
   * @param {object} config
   * @returns {{bottom:number, top:number}} semitones about the pitch, Y up
   */
  nominalHead(config) {
    const shapes = config.shapes || {};
    let bottom = 0, top = 0, n = 0;
    for (let pc = 0; pc < 12; pc++) {
      const head = CNBConfig.resolveNotehead(config, pc, "crotchet", null);
      const shape = shapes[head.shape];
      if (!shape) continue;
      const height = head.heightSemis ?? shape.semitoneHeight;
      const centre = -CNBNotehead.referenceShift(shape, height / shape.naturalHeight);
      bottom += centre - height / 2;
      top += centre + height / 2;
      n++;
    }
    return n ? { bottom: bottom / n, top: top / n } : { bottom: -1, top: 1 };
  },

  /**
   * The lines a single note takes (design §1): its continued lines, the
   * staff extensions, and its gap ledgers, the ledgers its notation's own
   * rules give it (ledgersFor). A gap ledger at a continued line's height is
   * given once, as the continued line.
   *
   * The continued lines are given only with ledgers.beyondStaff
   * "octave-pattern" on a linear staff (no enabled pitch axis), to a note
   * beyond the engraved staff (the pattern over midpoint − 12 ≤ S <
   * midpoint + 12, LY spec §5.1a): every continued line between the staff
   * and the note and the one it is on; the next one when the note lies
   * between two lines of a group (at most a staff space apart); and when it
   * lies in a gap, the next group (ledgers.reveal "group", the default) or
   * the next line ("line") when the nominal head (nominalHead) reaches the
   * next line, or, with ledgers.floating "next-group" (the default; "wait"
   * does not), when it floats, touching neither its last line nor, with
   * ledgers.gapLedgersHold (on by default), a gap ledger in its gap. Under
   * "group" a group drawn at all is drawn whole.
   *
   * @param {object} config
   * @param {number} semi
   * @returns {{continued:number[], gapLedgers:number[]}} sorted semitones
   */
  lines(config, semi) {
    const ledgers = config.ledgers || {};
    const axis = CNBPitchAxis.create(config);
    const gap = CNBLedgerSet.ledgersFor(config, [semi], { minSemi: semi - 12, maxSemi: semi + 12 }, axis);
    const none = { continued: [], gapLedgers: gap };
    if (ledgers.beyondStaff !== "octave-pattern" || axis.enabled) return none;

    const staff = config.staff || {};
    const midpoint = staff.midpoint || 0;
    const engraved = expandStaffPositions(config, midpoint - 12, midpoint + 12).filter(s => s < midpoint + 12);
    if (engraved.length === 0) return none;
    const lo = engraved[0], hi = engraved[engraved.length - 1];
    if (semi >= lo && semi <= hi) return none;

    const dir = semi > hi ? 1 : -1;
    const edge = dir > 0 ? hi : lo;
    const sps = staff.semitonesPerStaffSpace || 1;
    const wholeGroup = ledgers.reveal !== "line";

    // The line groups beyond the edge, nearest the staff first, each its
    // lines from the staff outward.
    const groups = [];
    for (const l of expandStaffPositions(config, Math.min(semi, edge) - 24, Math.max(semi, edge) + 24)) {
      const g = groups[groups.length - 1];
      if (g && l - g[g.length - 1] <= sps + EPS) g.push(l); else groups.push([l]);
    }
    const beyond = groups
      .map(g => g.filter(l => dir * (l - edge) > 0))
      .filter(g => g.length)
      .map(g => (dir > 0 ? g : g.reverse()))
      .sort((a, b) => dir * (a[0] - b[0]));

    const taken = new Set();
    let last = edge, next = null, nextGroup = null;
    for (const g of beyond) {
      for (const l of g) {
        if (dir * (l - semi) <= 0) { taken.add(l); last = l; }   // passed, or on it
        else if (next === null) { next = l; nextGroup = g; }
      }
      if (wholeGroup && g.some(l => taken.has(l))) g.forEach(l => taken.add(l));
    }
    if (next !== null && Math.abs(last - semi) > EPS) {
      const inGroup = Math.abs(next - last) <= sps + EPS;
      const head = CNBLedgerSet.nominalHead(config);
      const tol = TOUCH_TOLERANCE * sps + 1e-3;
      const bottom = semi + head.bottom, top = semi + head.top;
      const touches = l => l >= bottom - tol && l <= top + tol;
      // It reaches the next line: its far edge touches it or passes it.
      const reaches = dir * ((dir > 0 ? top : bottom) - next) >= -tol;
      // It floats: it touches neither its last line nor, with
      // gapLedgersHold, a gap ledger in its gap.
      const landmarks = [last];
      if (ledgers.gapLedgersHold !== false) {
        landmarks.push(...gap.filter(l => dir * (l - last) > EPS && dir * (l - next) < -EPS));
      }
      const floats = ledgers.floating !== "wait" && !landmarks.some(touches);
      if (inGroup || reaches || floats) {
        if (wholeGroup) nextGroup.forEach(l => taken.add(l)); else taken.add(next);
      }
    }
    return {
      continued: [...taken].sort((a, b) => a - b),
      gapLedgers: gap.filter(l => !taken.has(l)),
    };
  },

  /**
   * Every line a single note takes, its continued lines and its gap ledgers
   * together (lines()), sorted: what a note takes where every line is drawn
   * as a ledger.
   *
   * @param {object} config
   * @param {number} semi
   * @returns {number[]} sorted semitones
   */
  noteLedgers(config, semi) {
    const { continued, gapLedgers } = CNBLedgerSet.lines(config, semi);
    return [...continued, ...gapLedgers].sort((a, b) => a - b);
  },

  /**
   * Resolve and render the ledger lines for a set of noteheads into a group.
   *
   * @param {SVGElement} svgParent
   * @param {object} gridContext   From CNBGrid.create()
   * @param {object} config
   * @param {number[]} noteSemitones
   * @param {{centerX?:number, width?:number, lineStyle?:string|object}} [opts]
   *        width defaults to the ledger for the first shape's notehead
   *        (CNBLedgerSet.width); centerX defaults to column.paddingH +
   *        width/2 (a column layout). With ledgers.beyondStaff
   *        "octave-pattern" on a linear staff each note takes its lines():
   *        its gap ledgers as ledgers and its continued lines in lineStyle
   *        (continuedStyle; the cards pass the notation's), or, without one,
   *        as ledgers (a key signature's marks, design §6.1).
   * @returns {SVGGElement}
   */
  render(svgParent, gridContext, config, noteSemitones, opts = {}) {
    const width = opts.width ?? defaultLedgerWidth(config, gridContext.pxPerSemi);
    const paddingH = config.display?.column?.paddingH ?? 16;
    const centerX = opts.centerX ?? paddingH + width / 2;
    const staffSpace = CNBStaff.staffSpacePx(config, gridContext);
    const thickness = LEDGER_THICKNESS * staffSpace;

    const NS = "http://www.w3.org/2000/svg";
    const g = document.createElementNS(NS, "g");
    g.setAttribute("class", "cnb-ledger-set");

    // The staff extensions (session 94): each note's lines from lines(); the
    // continued lines in opts.lineStyle, or, without one, as ledgers.
    const extended = (config.ledgers || {}).beyondStaff === "octave-pattern" &&
      !(gridContext.axis && gridContext.axis.enabled);
    let ledgerSemis, continued = [];
    if (extended) {
      const gap = new Set(), cont = new Set();
      for (const s of noteSemitones) {
        const l = CNBLedgerSet.lines(config, s);
        l.continued.forEach(x => cont.add(x));
        l.gapLedgers.forEach(x => gap.add(x));
      }
      if (opts.lineStyle) continued = [...cont].sort((a, b) => a - b);
      else cont.forEach(x => gap.add(x));
      ledgerSemis = [...gap].filter(x => !continued.includes(x)).sort((a, b) => a - b);
    } else {
      ledgerSemis = CNBLedgerSet.ledgersFor(config, noteSemitones,
        { minSemi: gridContext.minSemi, maxSemi: gridContext.maxSemi }, gridContext.axis);
    }

    for (const semi of ledgerSemis) {
      CNBLedgerLine.render(g, { y: gridContext.semiToY(semi), centerX, width, thickness });
    }
    if (continued.length > 0) {
      const style = CNBLedgerSet.continuedStyle(opts.lineStyle);
      const headWidth = width / LEDGER_LENGTH;
      for (const semi of continued) {
        const y = gridContext.semiToY(semi);
        if (style.rounded) {
          CNBLedgerLine.render(g, { y, centerX, width, thickness });
          continue;
        }
        const t = style.thickness * staffSpace, w = style.length * headWidth;
        const rect = document.createElementNS(NS, "rect");
        rect.setAttribute("class", "cnb-continued-line");
        rect.setAttribute("x", String(centerX - w / 2));
        rect.setAttribute("y", String(y - t / 2));
        rect.setAttribute("width", String(w));
        rect.setAttribute("height", String(t));
        rect.setAttribute("fill", style.color);
        g.appendChild(rect);
      }
    }

    svgParent.appendChild(g);
    return g;
  },

  /**
   * How the cards draw the continued lines in a ledgers.lineStyle (design
   * §3, §4.1): "staff" (the default) like the staff lines, 0.1 staff spaces
   * thick, 2 notehead widths long, black, square ends; "ledgers" as a ledger
   * (rounded: 0.2, 1.5 widths); a custom object its thickness (staff
   * spaces), colour and length (notehead widths), square ends.
   *
   * @param {string|object} [lineStyle]
   * @returns {{thickness:number, length:number, color:string, rounded:boolean}}
   */
  continuedStyle(lineStyle = "staff") {
    if (lineStyle === "ledgers") {
      return { thickness: LEDGER_THICKNESS, length: LEDGER_LENGTH, color: "#000000", rounded: true };
    }
    if (lineStyle && typeof lineStyle === "object") {
      return { thickness: lineStyle.thickness, length: lineStyle.length, color: lineStyle.color, rounded: false };
    }
    return { thickness: STAFF_LINE_THICKNESS, length: 2, color: "#000000", rounded: false };
  },

};
