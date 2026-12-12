# Brief: group lines, the staff's octave groups continued beyond it

**For:** an engine session (`lilypond-chromatic-notation-base`), released
as an engine **minor** version (the next after 1.10.0).
**From:** Configurator session 91, 2026-12-11; **revised in session 92,
2026-12-12**, after the second consult.
**Status: not ready to send.** The lines' look and the rules below are
decided. The settings' names and the export's tables are **Configurator
session 93's to settle**, with its design and mock-ups, and the brief is
completed from them there. It is not sent to the engine before then.
**Decisions:** [`ledger-models-consult.md`](ledger-models-consult.md),
*The operator's decisions after the mock-ups* (session 91), as changed by
[`ledger-models-consult-2.md`](ledger-models-consult-2.md), *The
operator's decisions (2026-12-12)*. **Mock-ups:**
[`ledger-models-mockups/`](ledger-models-mockups/) (session 91: group
lines 2 notehead widths long, in `shots/`) and the Trainer mock-up kept in
[`ledger-models-consult-2/`](ledger-models-consult-2/) (the lines joined).
**Then:** the Configurator sessions that build the design draw the lines in
the preview, export them, and hold the engraving to the preview.

**What the revision changed.** Session 91's brief drew each note column's
lines on their own, "never joined". The second consult reversed that: a
line beyond the staff runs as **one line across the neighbouring notes that
need it**, styled as the staff line it repeats. It also replaced session
90's strictly-nearer reveal with the whole next group (or the next line)
once the head floats clear. Both consultants recommend replacing the
`LedgerLineSpanner` stencil to draw them.

## Why

On a staff whose lines come in one group per octave (4-369: 3 6 9 · 15 18
21; 3-48: 4 8 · 16 20; 3-3579: 3 5 7 9 · 15 17 19 21; semitones, 12 the
staff's middle), a note beyond the staff is read by where it falls in the
next group. Since Configurator session 90 (LY spec 1.3.26 §5.7) the export
gives each such note the lines of the octave groups it passes, the one it is
on and the next one beyond it, through `cnb:ledgers-by-semitone`, so
LilyPond draws them as ordinary ledgers: one per head, 0.2 staff spaces
thick, 1.5 head widths long.

The operator's model reads them as **the staff itself, shown where it is
needed**: as thin as a staff line, in the staff line's style, and continuous
across the neighbouring notes that need them, as Dodeka and Muto draw them
in print. A gap guide of the notation's own (3-48's C ledger, 3-3579's B
and C♯ ledgers) stays a ledger, beside them: on 3-48 B at −1 takes a ledger
at 0 and a continued line at −4.

LilyPond's `LedgerLineSpanner` draws all of a staff's ledgers at one
thickness, one length per head, and never across columns, so the lines need
the engine.

## Which lines a note takes

**Given per pitch by the export**, as today. Whether a note takes a line is
a function of its pitch and the notation alone, under either reveal rule
(the whole next group, or line by line), so the export can still hand the
engine a table by pitch; the engine applies no reveal rule of its own. What
is decided between notes is only the **joining**.

The export must also say, for each line a note takes, whether it is a
**continued line** (drawn by the engine, as below) or a **gap guide**
(drawn by LilyPond as an ordinary ledger), and each continued line's style.
How it says so is session 93's to settle (see *The settings*).

## The settings

*Session 93's to settle.* The names, the forms and the tables below are
session 91's proposal, kept for reference; they will change.

```lilypond
#(set! cnb:group-line-positions '(-18 -14 -12 -10 10 12 14 18))
#(set! cnb:group-line-length 2)
```

What the settings must carry, whatever their names:

- **which of a note's lines are continued lines**, and which gap guides;
- **each continued line's thickness, colour and dash**, per line: by
  default the staff line's it repeats (so a continued line repeating a
  dashed staff line, as Muto's at 6, is dashed). Staff lines are all solid
  today; the dash is carried when staff lines can have one;
- **whether continued lines join** between neighbouring notes (on by
  default; off, each note column draws its own, the *like ledgers* style);
- **an isolated line's length**, 2 notehead widths by default;
- defaults under which **an export that sets none of them engraves byte for
  byte as engine 1.10.0 does**, and validation that names the variable, as
  the engine's other settings do.

## What the engine draws

- **The lines a head takes are unchanged.** Each head still takes its
  `cnb:ledgers-by-semitone` entry. The continued lines the engine draws
  itself; LilyPond's ledgers are **suppressed wherever the engine draws**
  and draw only the rest, the gap guides among them, so no line is drawn
  twice.
- **One line per run.** At each height, a run of neighbouring note columns
  that all take the continued line there is drawn as **one line**, from
  half a head width before the first head's left edge to half a head width
  after the last head's right edge. A column's heads include a chord's
  heads set beside the stem. A line needed by one column alone is
  therefore **2 head widths** long, as session 91 decided, half a head width
  beyond the head on each side.
- **Heights join independently.** A run is made per height, not per group:
  where a passage moves between groups, the heights the neighbours share
  continue and the others start or stop.
- **A run breaks:**
  - at a column where **no voice has a note** (a rest in every voice; for
    one melody, every rest). A rest in one voice does not break another
    voice's line;
  - at a column whose notes **do not take the line** at that height;
  - at a **clef change** and a **key change**;
  - at a **double bar** and a **final bar**;
  - at a **system break**: each system's piece starts half a head width
    before its own first head and ends half a head width after its own
    last head, not at the margin.
- **A run does not break:**
  - at an **ordinary bar line**: the line crosses it, as a staff line does;
  - at an **accidental**: the line passes behind it, as a staff line does;
  - between **voices**: the voices' requests are merged at the staff, so a
    note of one voice does not veto another's line.
- **No distance cap.** Two neighbouring columns that take a line are joined
  however far apart they are set, so the same music joins alike on every
  system whatever its spacing.
- **Style per line.** Each line takes its own thickness, colour and dash,
  the staff line's by default: the `StaffSymbol`'s line thickness, so a
  staff's `\magnifyStaff` and `StaffSymbol.thickness` follow, with square
  ends as the staff lines have, centred on its height.
- **Not joined** (the *like ledgers* style): each column's own line, of the
  isolated length, a chord's merged across its heads; where two
  neighbours' lines at one height would touch they are shortened as
  LilyPond shortens neighbouring ledgers.
- **Layout.** The lines' **vertical extent is reserved during layout**, not
  added as late ink, so a staff whose notes reveal a whole group keeps
  neighbouring staves, lyrics and text clear of it (Sol). Horizontally the
  lines are under the noteheads, as ledgers are, and a column's spacing and
  accidentals keep clear of its heads' lines as they do of ledgers.
- **Under a pitch axis** nothing changes (the Configurator continues no
  octave groups under an axis, LY spec 1.3.26).
- **Unchanged:** every head's ledger entries, the ledgers' own thickness
  and length, stems, the key signature's marks (their lines come through
  the same table), and every export that sets none of the settings.

## How: replace the `LedgerLineSpanner` stencil

Both consultants recommend it (the second consult, question 5).
`LedgerLineSpanner` is already **one staff-level spanner**, broken per
system before its stencil runs, so a replaced stencil can draw one line
across several columns: **no spanner per run**, and not a notehead stencil,
whose neighbours would overdraw unmerged lines.

- On each system's piece, read the heads (`note-heads`), group them by
  their `NoteColumn`, and take the system's columns in order, rest columns
  and the break points above included.
- For each column, the heights it takes and its heads' X extent in the
  system's coordinates; for each height, merge the contiguous columns into
  runs and draw each run (Argon outlines it with `ly:round-filled-box`).
- Draw the gap guides as the native ledgers are drawn.
- Check that the native collector hands the spanner every head the rules
  need, inside the staff's gaps included (Sol), on the LilyPond versions
  supported; if its collection, breaking or spacing gets in the way, a
  dedicated staff-level grob may be cleaner (Sol).
- Reserve the vertical extent in layout, as above.

## The figures to measure

The preview draws a continued line as the staff line's thickness, 0.1 staff
spaces, and an isolated one 2 notehead widths long, centred on the head. In
staff spaces:

| Notation | Staff positions of the continued lines below and above the staff, one octave | Head width | Isolated line | A ledger (1.5 widths) |
|---|---|---|---|---|
| Kite 4-369, Oval-4-369 (3 semitones a staff space) | −10 −12 −14 · 10 12 14 | 1.3333 | 2.6667 | 2.0 |
| Oval-3-48 (4) | −8 −10 · 8 10 | 0.75 | 1.5 | 1.125 |
| Oval-3-3579 (2) | −15 −17 −19 −21 · 15 17 19 21 | 1.5 | 3.0 | 2.25 |

The engine session measures, on LilyPond 2.24.2 and 2.26.0, at
`cnb:default-magnify` 1, 7/4 and 5/2 and under `\magnifyStaff`:

- a single note on every semitone from −39 to 48 on each of the three
  staves, with the tables the Configurator writes for it: each line's
  height, thickness and length, continued lines and gap guides (3-48's C,
  3-3579's B and C♯) where the tables put them;
- 3-48's B at −1 and C♯ at 25, each a gap guide and a continued line;
- chords in the next group, a second's heads set either side of the stem:
  one line at each height, across both heads;
- a run of eighths and sixteenths in the next group: one line at each
  height, from half a head before the first to half a head after the last;
- each break and non-break above: a rest in one voice and in every voice,
  a note that does not take the line, clef and key changes, double and
  final bars, a system break, ordinary bar lines, accidentals, two voices,
  and two notes far apart;
- a line copying a styled staff line (thickness and colour; dash once
  staff lines have one);
- the vertical extent reserved: a whole group revealed above a staff, with
  a staff close below it;
- the *like ledgers* style: each column's own line, shortened where
  neighbours would touch;
- that an export setting none of the settings engraves byte for byte as
  engine 1.10.0 does (the engine's golden files unchanged).

The handoff records what it measures and where the engraving differs from
the figures above.

**The Configurator** then runs the round trip from this repository
(`cnb/tests/cnb-lilypond-tests.js`, through `cnb/tests/engine-probe.js`,
whose `measureLedgers` reads each ledger's height, width and thickness
today and gains the continued lines): every note from −39 to 48 on the
three staves, the chords and the runs, within 0.001 staff spaces of the
preview.
