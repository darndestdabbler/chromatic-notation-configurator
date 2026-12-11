# Brief: group lines, the staff's octave groups continued beyond it

**For:** an engine session (`lilypond-chromatic-notation-base`), released
as an engine **minor** version (the next after 1.10.0).
**From:** Configurator session 91, 2026-12-11.
**Decisions:** [`ledger-models-consult.md`](ledger-models-consult.md),
*The operator's decisions after the mock-ups*. **Mock-ups:**
[`ledger-models-mockups/`](ledger-models-mockups/) (model (c), group
lines 2 notehead widths long, in `shots/`).
**Then:** the Configurator sessions planned after session 91 draw group
lines in the preview, export them, and hold the engraving to the preview.

## Why

On a staff whose lines come in one group per octave (4-369: 3 6 9 · 15 18
21; 3-48: 4 8 · 16 20; 3-3579: 3 5 7 9 · 15 17 19 21), a note beyond the
staff is read by where it falls in the next group. Since Configurator
session 90 (LY spec 1.3.26 §5.7) the export gives each such note the lines
of the octave groups it passes, the one it is on and the next one beyond it
(inside a group, or strictly nearer across a gap), through
`cnb:ledgers-by-semitone`, so LilyPond draws them as ordinary ledgers. The
operator's model draws them as **group lines**: as thick as a staff line and
longer than a ledger, so they read as pieces of the next group and not as
ledgers. A gap ledger of the notation's own (3-48's C ledger, 3-3579's B and
C♯ ledgers) stays a ledger, beside them: on 3-48 B at −1 takes a ledger at
0 and a group line at −4.

LilyPond's `LedgerLineSpanner` draws all of a staff's ledgers at one
thickness and one length, so the lines need the engine.

## The settings

```lilypond
#(set! cnb:group-line-positions '(-18 -14 -12 -10 10 12 14 18))
#(set! cnb:group-line-length 2)
```

- **`cnb:group-line-positions`**: the staff positions (half staff spaces
  from the middle line, as `NoteHead.ledger-positions` gives them) at which
  a line a notehead takes is drawn as a group line. **`'()` by default**:
  no group lines, every export engraving byte for byte as engine 1.10.0
  does. A position is a group line wherever it is taken, so the list is a
  property of the staff, not of a note; which lines a note takes stays
  `cnb:ledgers-by-semitone`'s.
- **`cnb:group-line-length`**: a group line's length in notehead widths,
  **2 by default**: half a head's width beyond the head on each side.
- **Validation:** a list of numbers, and a number above 0; anything else an
  error naming the variable, as the engine's other settings are.

## What the engine draws

- **The lines a head takes are unchanged.** Each head still takes its
  `cnb:ledgers-by-semitone` entry. Those at a position in
  `cnb:group-line-positions` the engine draws itself as group lines, and
  LilyPond's ledgers draw only the rest; no position is drawn twice.
- **A group line** is a plain line as thick as the staff's lines (the
  `StaffSymbol`'s line thickness, so a staff's `\magnifyStaff` and
  `StaffSymbol.thickness` follow), with square ends as the staff lines
  have, centred on its height.
- **Its length** is `cnb:group-line-length` × the head's width, centred on
  the head. **A chord's** lines at one height are one line, from its
  leftmost head's left edge to its rightmost head's right edge (heads set
  beside the stem included), reaching (length − 1) / 2 head widths beyond
  each.
- **Per note column only.** Neighbouring notes' lines are never joined.
  Where two neighbours' lines at one height would touch or overlap, both
  are shortened at the touching ends, as LilyPond shortens neighbouring
  ledgers, leaving the gap LilyPond leaves between ledgers.
- **Layering and spacing:** under the noteheads, as ledgers are; a group
  line counts toward the column's horizontal extent as a ledger does, so
  spacing and accidentals keep clear of it.
- **Under a pitch axis** the positions are staff positions as they are, so
  nothing changes there (the Configurator writes none under an axis, as it
  writes no octave groups, LY spec 1.3.26).
- **Unchanged:** every head's ledger entries, the ledgers' own thickness
  and length, stems, the key signature's marks (their lines are the
  notation's own ledgers through the same table, so a mark beyond the
  staff takes group lines where the table gives them), and every export
  that sets no positions.

The Configurator writes the two settings in Section B after the ledger
table, for a config whose staff continues its octave groups as group lines,
and never otherwise. **It needs this release**: on engine 1.10.0 the
variables are unbound and LilyPond stops.

## The figures to measure

The preview draws a group line as the staff line's thickness, 0.1 staff
spaces, and 2 notehead widths long, centred on the head. In staff spaces:

| Notation | Staff positions of the group lines below and above the staff, one octave | Head width | Group line length | A ledger (1.5 widths) |
|---|---|---|---|---|
| Kite 4-369, Oval-4-369 (3 semitones a staff space) | −10 −12 −14 · 10 12 14 | 1.3333 | 2.6667 | 2.0 |
| Oval-3-48 (4) | −8 −10 · 8 10 | 0.75 | 1.5 | 1.125 |
| Oval-3-3579 (2) | −15 −17 −19 −21 · 15 17 19 21 | 1.5 | 3.0 | 2.25 |

The engine session measures, on LilyPond 2.24.2 and 2.26.0, at
`cnb:default-magnify` 1, 7/4 and 5/2 and under `\magnifyStaff`:

- a single note on every semitone from −39 to 48 on each of the three
  staves, with the table and positions the Configurator writes for it:
  each line's height, thickness and length, group lines at the listed
  positions and ledgers (3-48's C, 3-3579's B and C♯) at the others;
- 3-48's B at −1 and C♯ at 25, each a ledger and a group line;
- chords in the next group, a second's heads set either side of the stem:
  one line at each height, across both heads;
- a run of sixteenths in the next group: each column's own lines,
  shortened where neighbours would touch, never joined;
- that an export setting no positions engraves byte for byte as engine
  1.10.0 does (the engine's golden files unchanged).

The handoff records what it measures and where the engraving differs from
the figures above.

**The Configurator** then runs the round trip from this repository
(`cnb/tests/cnb-lilypond-tests.js`, through `cnb/tests/engine-probe.js`,
whose `measureLedgers` reads each ledger's height, width and thickness
today and gains the group lines): every note from −39 to 48 on the three
staves, and the chords, within 0.001 staff spaces of the preview.
