# The pitch point

**Recorded:** 2026-12-12 (session 92), at the operator's request.
**Status:** the operator's design judgment. The mechanism has existed since
session 60; this note records the principle behind it.

![The operator's pitch-point examples: on the left the reference drawing, a chromatic run on the 3-48, 4-369 and 3-3579 staves; on the right the 3-semitone ovals turned 45°, 60° and 90°, each with the 2/3 pitch point](pitch-point/figure.svg)

*The operator's examples in one figure ([`pitch-point/figure.svg`](pitch-point/figure.svg),
written by [`build-figure.mjs`](pitch-point/build-figure.mjs) from the
originals beside it). Left, the reference drawing: 4-semitone heads centred
on their pitch (4-369), 3-semitone heads moved so a line crosses them at 1/3
or 2/3 of their height (3-48, 3-3579). Right, the 3-semitone ovals turned
45° (on the 4-8 staff, with its C gap guide), 60° and 90° (on the 3-5-7-9
staff), engraved with the dozenal clef, solid and hollow by turns, the 2/3
pitch point at every angle.*

## The principle

**A notehead 3 semitones tall aligns better with its staff lines when it is
moved up or down so that a line crosses it at 1/3 or 2/3 of its height,
rather than through its centre.** It reaches 2 semitones to one side of its
pitch and 1 to the other, so its pitch sits 2/3 of the way up the head (or
2/3 of the way down). A head an even number of semitones tall, such as
4-369's, keeps its pitch in its middle.

Centred on its pitch, a 3-semitone head is crossed by a line through its
middle when the note is on the line, and 1/6 of its height from its edge,
grazing it, when the note is a semitone off the line. Moved half a
semitone, a line that crosses the head divides it into thirds, at 1/3 or
2/3 of its height, and otherwise meets it only at its edge. That is the
operator's judgment of what reads better, from drawing it; the reference
drawing shows the contrast, the 4-semitone heads of 4-369 centred, the
3-semitone heads of 3-48 and 3-3579 moved.

It holds for every notation whose heads are 3 semitones tall. Among the
reference notations those are **3-369** (Oval-3-369), **3-3579**
(Oval-3-3579 and Para-3-3579) and **3-48** (Oval-3-48); **3-35**, which has
extra internal ledgers, is another. Oval-3-369 was added centred on its pitch
in session 107, with no reason recorded, and took its pitch point in session
113: F and G♯ then sit exactly in the spaces between its lines.
`cnb/fixtures/engrave-reference-sheets.mjs` refuses a reference notation with
heads 3 semitones tall and no pitch point.

## The term

The height of a notehead that sits on its pitch is the **pitch point**. The
term is the project's own; neither the operator nor the consultants know it
as an established engraving term. The operator's drawings label it by the
share of the head below the pitch: "2/3 pitch point", "1/2 pitch point".

## Precedent

The operator knows of **no published notation that does this**. It is
recorded here as an original design choice, with its rationale.

## The mechanism

No engine work is needed: a shape's **reference point**
(`shapes[name].reference`, architecture plan §4.2) sets the height that sits
on the pitch, in the preview and in the export (LY spec §4.1e, session 60).
For the 3-semitone ovals the point is half a semitone above the head's
centre. The notehead panel picks it on the enlarged shape (Pick the point
that sits on the pitch), and the Oval-3-369, Oval-3-3579, Oval-3-48 and
Para-3-3579 fixtures carry it. The [Oval-4-3579 investigation](oval-4-3579-investigation.md) records
how the operator's drawings introduced it (its decision 1).

## Why it bears on the lines beyond the staff

The second ledger consult's **float trigger** reveals the next line, or the
whole next group, once a note's head **floats** clear of the last line
drawn, or the note is at least as close to the next line
([`ledger-models-consult-2.md`](ledger-models-consult-2.md)). Whether a head
still touches the line depends on how far it reaches toward it from its
pitch, so the trigger measures the notation's **nominal head extent, with
its pitch point**, not the glyph drawn (Sol: a cue-sized head must not move
a reader's landmarks).

With a 2/3 pitch point the head reaches 2 semitones down and 1 up, so the
trigger is not symmetrical. On 3-48 above the staff (last line 20) a note at
22 still touches the line and one at 23 floats; below the staff (last line
4) a note at 3 still touches and one at 2 floats. **The head floats one
semitone sooner below the staff than above.** Both consultants call this
the correct geometry: in either direction the head floats by the same
margin of white space. Kite 4-369's centred 4-semitone heads float alike
above and below. Session 93's design defines the nominal head extent
exactly.

## The originals

Kept beside this note, as the operator drew them, each an Inkscape SVG:

- [`TwoThirdsPitchPointExample3.svg`](pitch-point/TwoThirdsPitchPointExample3.svg):
  the reference drawing the investigation already quotes, "3 - 48, 2/3
  pitch point", "4 - 369, 1/2 pitch point" and "3 - 3579, 2/3 pitch point",
  a chromatic run on each staff (the figure's left column).
- [`TwoThirdsPitchPointExamples.svg`](pitch-point/TwoThirdsPitchPointExamples.svg):
  chromatic scales engraved with the dozenal clef, solid and hollow by
  turns, the ovals turned 45° (on the 4-8 staff, with its C gap guide), 60°
  and 90° (on the 3-5-7-9 staff), each with the 2/3 pitch point (the
  figure's right column).
- [`TwoThirdsPitchPointExample2.svg`](pitch-point/TwoThirdsPitchPointExample2.svg):
  the 45° scale on the 4-8 staff again, engraved by LilyPond 2.24.2 (its
  footer says so): the pitch point carried through the engine. It is not in
  the figure, which shows the same staff from the second file.

To redraw the figure after changing an original, run
`node docs/planning/pitch-point/build-figure.mjs`; with `--check` it exits 1
when the figure is not current.
