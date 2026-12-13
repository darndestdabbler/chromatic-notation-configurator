# Brief: group lines, the staff's octave groups continued beyond it

**For:** an engine session (`lilypond-chromatic-notation-base`), released
as engine **1.11.0**, a minor version after 1.10.0.
**From:** Configurator session 91, 2026-12-11; **revised in session 92,
2026-12-12**, after the second consult; **completed in session 93,
2026-12-12**, from the approved design
[`lines-beyond-the-staff-design.md`](lines-beyond-the-staff-design.md)
(§6 the export, §11 the operator's decisions).
**Status: ready to send.** The settings' names and forms and the export's
tables below are the design's, as the operator approved them.
**Decisions:** [`ledger-models-consult.md`](ledger-models-consult.md),
*The operator's decisions after the mock-ups* (session 91), as changed by
[`ledger-models-consult-2.md`](ledger-models-consult-2.md), *The
operator's decisions (2026-12-12)*, and the design's §11. **Mock-ups:**
[`ledger-models-mockups/`](ledger-models-mockups/) (session 91: group
lines 2 notehead widths long, in `shots/`), the Trainer mock-up kept in
[`ledger-models-consult-2/`](ledger-models-consult-2/) (the lines joined),
and [`lines-beyond-the-staff-mockups/shots/`](lines-beyond-the-staff-mockups/shots/)
(`music-*.png`: the sweep and two melodies in the three line styles).
**Then:** Configurator session 96 exports the tables and settings below and
holds the engraving to the preview; it waits for the 1.11.0 release.

**The words.** The Configurator calls the lines a note takes beyond the
staff the **staff extensions**, the staff itself the **core staff**, a set
of lines at most a staff space apart a **line group**, and a notation's own
ledgers in its gaps **gap ledgers** (this brief said *gap guides* before
session 93; the word stays below where the text is session 91's). The engine's names say *continued lines*.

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
in print. A gap ledger of the notation's own (3-48's C ledger, 3-3579's B
and C♯ ledgers) stays a ledger, beside them: on 3-48 A♯ at −2 takes the
continued lines at −4 and −8, and, where the notation lets its gap ledgers
not hold a note, B at −1 takes its ledger at 0 and those lines too.

LilyPond's `LedgerLineSpanner` draws all of a staff's ledgers at one
thickness, one length per head, and never across columns, so the lines need
the engine.

## Which lines a note takes

**Given per pitch by the export**, as today. Which lines a note takes is a
function of its pitch and the notation alone, under every setting the
Configurator offers (the whole next line group or one line at a time,
whether a floating note brings it in, whether a gap ledger holds a note:
design §1.3, §2), so the export hands the engine tables by pitch, and **the
engine applies no rule of its own**. What is decided between notes is only
the **joining**.

## The settings

The export writes two tables over the piano's range, engine semitones −39
(A0) to 48 (C8), keyed by engine semitone (middle C = 0) as
`cnb:ledgers-by-semitone` is (LY spec §5.7), each entry a list of LilyPond
staff positions (half staff spaces from the middle line):

- **`cnb:ledgers-by-semitone`**, as today, holds the **gap ledgers** only.
  LilyPond draws them as ledgers; an empty entry still turns a head's
  ledgers off.
- **`cnb:continued-lines-by-semitone`** (new) holds the **continued
  lines**, which the engine draws. Because they are not in the ledgers'
  table, LilyPond never draws them: no suppression is needed.

and, for a custom line style only, four settings:

```lilypond
%% Lines beyond the staff: the staff's line groups continued
#(set! cnb:continued-lines-by-semitone
   '(… (0 . (-14 -12 -10)) (1 . ()) …
     (24 . (10 12 14)) …))                  ; Kite 4-369
#(set! cnb:continued-line-thickness 0.15)   ; custom only; #f = the staff line's
#(set! cnb:continued-line-color "#1a1a1a")  ; custom only; #f = the staff line's
#(set! cnb:continued-line-length 2.5)       ; custom only; notehead widths, 2
#(set! cnb:continued-line-join #f)          ; custom only; #t
```

| Variable | Engine default | The Configurator writes it |
|---|---|---|
| `cnb:continued-lines-by-semitone` | `'()` | with the staff extensions like the staff lines, or custom |
| `cnb:continued-line-thickness` | `#f`: the staff line's, live | custom; staff spaces |
| `cnb:continued-line-color` | `#f`: the staff line's, live | custom; `"#RRGGBB"` |
| `cnb:continued-line-length` | `2` | custom, when not 2; an isolated line's length in notehead widths |
| `cnb:continued-line-join` | `#t` | custom, when off |

- **Like the staff lines** writes the table alone; every style setting
  stays at the engine's default, the live link to the staff line it
  repeats.
- **Like ledgers** writes nothing new: the continued lines go in
  `cnb:ledgers-by-semitone` beside the gap ledgers, and engine 1.10.0
  engraves them as LilyPond's ledgers.
- **With `'()` and the four at their defaults**, an export engraves byte
  for byte as engine 1.10.0 does.
- **Validation** names the variable, as the engine's other settings do: an
  entry that is not a semitone and a list of numbers; a thickness or length
  that is not a positive number or `#f`; a colour that is not
  `"#RRGGBB"` or `#f`; a join that is not a boolean.
- **A key signature's marks** beyond the staff take their semitone's
  continued lines as ledgers, in `cnb:ledgers-by-semitone` (the design's
  §6.1): a signature is not a run of note columns.

What the settings carry, as session 92 asked: which of a note's lines are
continued lines (the new table) and which gap ledgers (the old); each
continued line's thickness and colour, the staff line's it repeats by
default, and its dash once staff lines can have one (Muto's at 6; staff
lines are all solid today, and a dash pattern for them is not part of this
release); whether continued lines join; an isolated line's length.

## What the engine draws

- **The lines a head takes are unchanged.** Each head still takes its
  `cnb:ledgers-by-semitone` entry. The continued lines the engine draws
  itself; LilyPond's ledgers are **suppressed wherever the engine draws**
  and draw only the rest, the gap ledgers among them, so no line is drawn
  twice. (With the two tables above, the engine draws exactly
  `cnb:continued-lines-by-semitone`'s lines and LilyPond exactly the
  ledgers', so nothing is drawn twice by construction.)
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
- **Not joined** (`cnb:continued-line-join #f`): each column's own line,
  of the isolated length, a chord's merged across its heads; where two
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
- Draw the gap ledgers as the native ledgers are drawn.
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
  height, thickness and length, continued lines and gap ledgers (3-48's C,
  3-3579's B and C♯) where the tables put them;
- a note with a gap ledger and a continued line together (3-48's B at −1
  with the setting that lets gap ledgers not hold it: its C ledger at 0 and
  the continued line at −4);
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
- `cnb:continued-line-join #f`: each column's own line, shortened where
  neighbours would touch; and a custom thickness, colour and length;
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
