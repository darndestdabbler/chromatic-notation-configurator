/**
 * passage.js — CNBPassage: a short passage of notes, drawn small (session 95)
 *
 * Step 4's pictures and its strip (lines-beyond-the-staff design §4.2, §5.3)
 * show what a choice of the staff extensions does to a few notes of the
 * notation being edited. A card is one note column, so it cannot show the
 * continued lines joined across neighbouring notes; a passage can.
 *
 * Config and example notes in, an SVG out: no events, no state. It draws,
 * with the preview's own modules:
 *   - the core staff's engraved lines (the pattern over staff.midpoint ± 12,
 *     as the export engraves it, LY spec §5.1a) across the passage;
 *   - each note's gap ledgers as ledgers (class cnb-gap-ledger) and its
 *     continued lines (class cnb-continued-line), from CNBLedgerSet.lines, in
 *     the config's ledgers.lineStyle (CNBLedgerSet.continuedStyle); where the
 *     style joins ("staff", or a custom style with join true) neighbouring
 *     notes' lines at one height are one run, as the engraving joins them;
 *     otherwise each note has its own, cut back where neighbours would
 *     touch as engine 1.11.0 cuts them (session 96);
 *   - each note's notehead as a crotchet with no key, placed by its shape's
 *     reference point as the cards place it, and its stem; with
 *     opts.beamPairs the notes are eighths, beamed in pairs;
 *   - with opts.names, each note's name and semitone beneath it ("C 0").
 *
 * Example notes are display data, not config (design principle 1).
 */

import { CNBConfig } from "../src/cnb-config.js";
import { CNBGrid } from "../src/cnb-grid.js";
import { CNBStaff } from "../src/cnb-staff.js";
import { CNBStaffLine } from "../src/cnb-staff-line.js";
import { CNBLedgerLine } from "../src/cnb-ledger-line.js";
import { CNBLedgerSet } from "../src/cnb-ledger-set.js";
import { CNBNotehead } from "../src/cnb-notehead.js";
import { CNBStem } from "../src/cnb-stem.js";
import { CNBMusic } from "../src/cnb-music.js";
import { CNBScheme } from "../src/cnb-scheme.js";

const NS = "http://www.w3.org/2000/svg";
const STAFF_LINE = 0.1;      // staff spaces, as the engine engraves a staff line
const LEDGER = 0.2;          // staff spaces, a ledger's thickness
const LEDGER_LENGTH = 1.5;   // notehead widths
const BEAM = 0.48;           // staff spaces, LilyPond's beam thickness
const NAME_HEIGHT = 18;      // px under the staff for a note's name
const NAME_SPACING = 40;     // px, the least distance between named notes
const MIN_LENGTH_FRACTION = 0.25; // notehead widths a cut-back line keeps beyond its head

/** The staff's magnification, engine.defaultMagnify (7/4 unless set). */
function magnification(config) {
  const r = CNBScheme.parseRatio((config.engine || {}).defaultMagnify ?? "7/4");
  return r && r.num > 0 ? r.num / (r.den ?? 1) : 7 / 4;
}

function svgEl(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (parent) parent.appendChild(e);
  return e;
}

/** A note's name and semitone, as the pictures label it: "C♯ 1", "B −1". */
function noteName(semi) {
  const label = CNBMusic.pcLabel(CNBMusic.pitchClass(semi));
  return label.text + (label.sharp ? "♯" : "") + " " + String(semi).replace("-", "−");
}

/** Whether a line style joins neighbouring notes' lines (design §3). */
function joins(lineStyle) {
  if (lineStyle === "ledgers") return false;
  if (lineStyle && typeof lineStyle === "object") return lineStyle.join === true;
  return true;
}

export const CNBPassage = {
  /**
   * Draw a short passage into host.
   *
   * @param {Element} host
   * @param {object} config   full CNB config
   * @param {number[]} notes  semitones, left to right
   * @param {{pxPerSemi?:number, names?:boolean, beamPairs?:boolean, spacing?:number}} [opts]
   *        pxPerSemi the drawing's size (default 6); spacing the distance
   *        between notes in notehead widths (default 2.5 with names, 2.2
   *        without; named notes at least 40 px apart)
   * @returns {{svg:SVGElement, gridContext:object, notes:Array<{semi:number, x:number,
   *            continued:number[], gapLedgers:number[]}>}}
   */
  render(host, config, notes, opts = {}) {
    const px = opts.pxPerSemi ?? 6;
    const cfg = CNBConfig.merge(config, { display: { pxPerSemi: px } });
    const midpoint = cfg.staff?.midpoint ?? 12;
    const lineStyle = cfg.ledgers?.lineStyle ?? "staff";
    const style = CNBLedgerSet.continuedStyle(lineStyle);
    const join = joins(lineStyle);

    // Each note's head, as a crotchet with no key.
    const cols = notes.map(semi => {
      const resolved = CNBConfig.resolveNotehead(cfg, CNBMusic.pitchClass(semi), "crotchet", null);
      const shape = cfg.shapes[resolved.shape];
      const m = CNBNotehead.measure(shape, px, resolved);
      const lines = CNBLedgerSet.lines(cfg, semi);
      return { semi, resolved, shape, m, continued: lines.continued, gapLedgers: lines.gapLedgers };
    });
    const hw = Math.max(...cols.map(c => c.m.pixelWidth));
    // Named notes stay far enough apart for their names (NAME_SPACING).
    const step = Math.max((opts.spacing ?? (opts.names ? 2.5 : 2.2)) * hw, opts.names ? NAME_SPACING : 0);
    cols.forEach((c, i) => { c.x = hw * 1.25 + i * step; });
    const width = Math.ceil(cols.length ? cols[cols.length - 1].x + hw * 1.25 : hw * 2);

    // The grid spans the engraved staff, every line, head and stem.
    const staff = CNBStaff.getPositions(cfg, { minSemi: midpoint - 12, maxSemi: midpoint + 11 });
    const space = cfg.pitchAxis?.enabled ? (cfg.pitchAxis.axisUnitsPerStaffSpace ?? 1)
      : (cfg.staff?.semitonesPerStaffSpace ?? 1);
    const reach = 4.5 * space;
    const all = [...staff];
    for (const c of cols) {
      all.push(...c.continued, ...c.gapLedgers, c.semi - 3, c.semi + 3);
      all.push(c.semi >= midpoint ? c.semi - reach : c.semi + reach);
    }
    const grid = CNBGrid.create(cfg, { minSemi: Math.floor(Math.min(...all)) - 1, maxSemi: Math.ceil(Math.max(...all)) + 1 });
    const ss = CNBStaff.staffSpacePx(cfg, grid);
    const height = Math.ceil(grid.svgHeight + (opts.names ? NAME_HEIGHT : 0));

    const svg = svgEl("svg", { class: "cnb-passage", width, height, viewBox: `0 0 ${width} ${height}` });
    // On the cards' background, which its hollows show (session 105).
    const surface = cfg.display?.card?.background ?? "#FFFFFF";
    svg.style.background = surface;
    for (const l of staff) CNBStaffLine.render(svg, { y: grid.semiToY(l), x1: 0, x2: width, thickness: STAFF_LINE * ss });

    // The gap ledgers, as ledgers.
    for (const c of cols) {
      for (const g of c.gapLedgers) {
        if (c.continued.includes(g)) continue;
        const r = CNBLedgerLine.render(svg, { y: grid.semiToY(g), centerX: c.x, width: LEDGER_LENGTH * hw, thickness: LEDGER * ss });
        r.setAttribute("class", "cnb-gap-ledger");
      }
    }

    // The continued lines: joined runs, or each note its own.
    const drawLine = (semi, x1, x2) => {
      const y = grid.semiToY(semi);
      if (style.rounded) {
        const r = CNBLedgerLine.render(svg, { y, centerX: (x1 + x2) / 2, width: x2 - x1, thickness: style.thickness * ss });
        r.setAttribute("class", "cnb-continued-line");
        return;
      }
      const t = style.thickness * ss;
      svgEl("rect", { class: "cnb-continued-line", x: x1, y: y - t / 2, width: x2 - x1, height: t, fill: style.color }, svg);
    };
    const over = (style.length - 1) / 2 * hw;
    const heights = [...new Set(cols.flatMap(c => c.continued))].sort((a, b) => a - b);
    for (const h of heights) {
      const segs = [];
      cols.forEach((c, i) => {
        if (!c.continued.includes(h)) return;
        const last = segs[segs.length - 1];
        if (join && last && last.i === i - 1) { last.x2 = c.x + hw / 2 + over; last.i = i; return; }
        segs.push({ i, x1: c.x - hw / 2 - over, x2: c.x + hw / 2 + over });
      });
      // Not joined, neighbours' lines that would come closer than the gap
      // are cut back to it about the middle between their heads, but never
      // to less than a quarter head beyond a head, as engine 1.11.0 cuts
      // them (as LilyPond shortens neighbouring ledgers): its gap is 0.1 of
      // the unmagnified staff space, so 0.1 ÷ the magnification of this one.
      if (!join) {
        const gap = 0.1 / magnification(cfg) * ss;
        for (let k = 1; k < segs.length; k++) {
          if (segs[k].x1 - segs[k - 1].x2 < gap) {
            const left = cols[segs[k - 1].i].x + hw / 2, right = cols[segs[k].i].x - hw / 2;
            const mid = (left + right) / 2;
            segs[k - 1].x2 = Math.max(mid - gap / 2, left + MIN_LENGTH_FRACTION * hw);
            segs[k].x1 = Math.min(mid + gap / 2, right - MIN_LENGTH_FRACTION * hw);
          }
        }
      }
      for (const s of segs) drawLine(h, s.x1, s.x2);
    }

    // Where each note's head is drawn.
    for (const c of cols) {
      c.head = { shape: c.shape, x: c.x, y: grid.semiToY(c.semi) + CNBNotehead.referenceShift(c.shape, c.m.scaleY),
        scaleX: c.m.scaleX, scaleY: c.m.scaleY };
    }

    // Stems: each note's own, or a pair's, beamed. Beams and stems are under
    // the noteheads, each stem clipped to the outside of its own (session
    // 105), as engine 1.13.0 engraves them.
    const groups = opts.beamPairs
      ? cols.reduce((g, c, i) => (i % 2 === 0 ? g.push([c]) : g[g.length - 1].push(c), g), [])
      : cols.map(c => [c]);
    for (const group of groups) {
      const dir = CNBStem.direction(group.map(c => c.semi), midpoint, grid.axis);
      const stems = group.map(c => ({ head: c.head, geo: CNBStem.geometry(cfg, {
        gridContext: grid, shape: c.shape, scaleFactor: c.m.scaleFactor, scaleX: c.m.scaleX,
        centerX: c.x, noteYPositions: [grid.semiToY(c.semi)], direction: dir, duration: "crotchet",
      }) })).filter(s => s.geo);
      if (stems.length === 0) continue;
      if (group.length > 1 && stems.length === group.length) {
        const end = dir === "up" ? Math.min(...stems.map(s => s.geo.y2)) : Math.max(...stems.map(s => s.geo.y2));
        for (const s of stems) s.geo.y2 = end;
        const half = stems[0].geo.thickness / 2;
        const x1 = stems[0].geo.x - half, x2 = stems[stems.length - 1].geo.x + half;
        svgEl("rect", { class: "cnb-passage-beam", x: x1, y: dir === "up" ? end : end - BEAM * ss,
          width: x2 - x1, height: BEAM * ss, fill: "#000000" }, svg);
      }
      for (const s of stems) CNBStem.render(svg, s.geo, [s.head]);
    }

    // Noteheads and their names.
    for (const c of cols) {
      CNBNotehead.render(svg, {
        ...c.head, scaleFactor: c.m.scaleFactor,
        hollow: c.resolved.hollow, color: c.resolved.color ?? "#000000", surface,
      });
      if (opts.names) {
        const t = svgEl("text", { class: "cnb-passage-name", x: c.x, y: height - 4, "text-anchor": "middle",
          "font-size": 12, fill: "#555555", "font-family": "system-ui, sans-serif" }, svg);
        t.textContent = noteName(c.semi);
      }
    }

    host.appendChild(svg);
    return { svg, gridContext: grid, notes: cols.map(c => ({ semi: c.semi, x: c.x, continued: c.continued, gapLedgers: c.gapLedgers })) };
  },
};
