# Oval-4-3579: the oval's rotation and proportions

Session 83, step 2. An investigation of the operator's third sample notation,
**Oval-4-3579**: ovals solid and hollow by turns up the chromatic scale, on a
staff with lines at ±3, 5, 7 and 9 semitones from the middle. It also covers
what any designer of a notehead should know about its proportions and its
rotation, and whether the Configurator should be able to turn a shape. The
operator's decisions are recorded at the end.

The material:

- [`oval-4-3579-mockups/Oval-4-3579-Notation.svg`](oval-4-3579-mockups/Oval-4-3579-Notation.svg):
  the operator's mockup, a LilyPond engraving. It shows one chromatic octave
  three times, with the ovals turned 45, 60 and 90 degrees.
- [`oval-4-3579-mockups/shots/rotations.png`](oval-4-3579-mockups/shots/rotations.png):
  the Configurator's own cards drawing the oval at 34°, 45°, 60° and 90°, a
  slimmer oval at 45°, and the mockup's own height. Each is drawn on the
  3-5-7-9 and 3-6-9 staves, at the canvas's Medium size and drawn small,
  with three chords stacked in one column. The page is
  [`oval-4-3579-mockups/index.html`](oval-4-3579-mockups/index.html), drawn
  by `mockup.js`. To re-take the shot, run
  `node docs/planning/oval-4-3579-mockups/screenshot.mjs`.
- [`oval-4-3579-mockups/shots/engraved.png`](oval-4-3579-mockups/shots/engraved.png):
  the 45° trial notation exported by the Configurator and engraved by the
  engine (1.10.0, LilyPond 2.24.2). The score is
  [`oval-4-3579-mockups/engraving.ly`](oval-4-3579-mockups/engraving.ly).
- [`oval-4-3579-mockups/45DegNoteheads.svg`](oval-4-3579-mockups/45DegNoteheads.svg)
  and [`oval-4-3579-mockups/60DegNoteheads.svg`](oval-4-3579-mockups/60DegNoteheads.svg)
  (added 2026-11-29, checked in by session 84): the operator's reference
  drawings, the ovals at 45 and at 60 degrees. Each draws a chromatic octave,
  solid and hollow by turns, three times: "3 - 48, 2/3 pitch point" (3
  semitones tall on the 4-8 staff), "4 - 369, 1/2 pitch point" (4 tall on
  3-6-9) and "3 - 3579, 2/3 pitch point" (3 tall on 3-5-7-9). They show the
  rule of decision 1: **a head an odd number of semitones tall takes its
  pitch 2/3 of the way up, and a head an even number tall in its middle.**

## 1. What the mockup draws

Measured from the engraving's paths (on the page, 6.64 px is a semitone and
13.28 px is a staff space):

| | 45° | 60° | 90° |
|---|---|---|---|
| Height | 2.98 semitones | 2.99 | 2.99 |
| Width | 2.98 semitones | 2.54 | 2.11 |
| Width ÷ height | 1.00 | 0.85 | 0.70 |
| Major ÷ minor axis | 1.42 | 1.42 | 1.42 |

- **The oval is the same at every angle**: an ellipse with axes 1.42 : 1
  (close to √2), turned and then scaled to one height. Its hole is an ellipse
  at the same angle, 0.828 of the major axis and 0.515 of the minor.
- **The heads are 3 semitones tall, not 4** (1.5 staff spaces on a staff of 2
  semitones a staff space). The notation's name says 4. Decision 1 below asks
  which is meant. The page draws 4 as the name says, and one case at 3.
- **The staff** is 3-5-7-9: two sets of four lines, 2 semitones apart, with a
  6-semitone gap in the middle. Its ledgers are at the middle ±1 semitone (11
  and 13 when the middle is 12). Its clef is the engine's dozenal clef, the
  numeral 50.
- **The heads' ink centres sit on half semitones**, 0.49 of a semitone off the
  grid. So the mockup cannot say exactly which pitch each head is: its octave
  reads either C♯ to C♯ or D to D.

## 2. For a designer: four things about a notehead's shape

### 2.1 Proportions are a trade

A wider head is easier to see when the music is drawn small. It has more ink,
and a hollow head has a wider hole. It also takes more room along the staff:

- every column of noteheads is that wide;
- a ledger line is 1.5 times the head's width;
- a second written across a stem takes two head widths.

A narrower head saves room and gets harder to read as it shrinks, a hollow
head first, because its hole closes up.

### 2.2 Turning a head changes its proportions

The Configurator holds a notehead to a height in semitones: the shape's own
height, or a rule's `heightSemis`. A shape that is not a circle has a
different height and width at each angle. So when the same oval is turned
steeper, it is scaled down to keep its height, and it comes out narrower and
smaller.

For an ellipse with half-axes *a* (major) and *b* (minor), its major axis
turned θ up from the horizontal:

- height = 2√(a² sin²θ + b² cos²θ)
- width = 2√(a² cos²θ + b² sin²θ)

For the mockup's oval (*a* = 1.42 *b*) held 4 semitones tall:

| Angle | Width | Width ÷ height | On 3-5-7-9 | On 3-6-9 | Ink, against 45° |
|---|---|---|---|---|---|
| 34° (LilyPond's tilt) | 4.54 semitones | 1.14 | 2.27 staff spaces | 1.51 | 114% |
| **45°** | **4.00** | **1.00** | **2.00** | **1.33** | **100%** |
| 60° | 3.37 | 0.84 | 1.69 | 1.12 | 86% |
| 90° | 2.82 | 0.70 | 1.41 | 0.94 | 75% |

The mockup measures what the formulas give: width ÷ height 0.85 at 60° and
0.70 at 90°. **At 45° every ellipse is exactly as wide as it is tall,
whatever its proportions.** That is what makes 45° the natural reference
angle: below it the head is wider than tall, and above it narrower.

### 2.3 A rotation control, perhaps

A designer looking for the balance in 2.1 has two levers: the shape's
proportions and its angle. Today the angle is changed outside the
Configurator. Since session 62 a drawing turned in Inkscape (Object ›
Transform › Rotate) imports as it is drawn. Each angle is still a round trip,
and the stem rects and the reference point have to be placed again each time.
Section 5 asks whether the Configurator should turn a shape itself.

### 2.4 Stacking

**The theory.** Conventional engraving draws a notehead about one staff space
tall, leaning up to the right ([Open Music Theory, *Notation of Notes, Clefs,
and Ledger Lines*](https://viva.pressbooks.pub/openmusictheory/chapter/notation-of-notes-clefs-and-ledger-lines/)).
LilyPond's quarter notehead has these properties
([`mf/feta-params.mf`, `draw_quarter_path`; `mf/feta-noteheads.mf`](https://gitlab.com/lilypond/lilypond/-/tree/stable/2.24/mf)):

- it is an ellipse with axes 1.49 : 1, turned 31°;
- it is a staff space plus a staff line tall;
- it is designed after [Wanske] (Helene Wanske, *Musiknotation: Von der
  Syntax des Notenstichs zum EDV-gesteuerten Notensatz*, Schott, 1988).

The half notehead is 1.53 : 1 at 34°. The height is chosen for **stacking**:

- heads a third apart, one staff space, sit in one column of a chord and just
  meet;
- every interval smaller than that, a second, is written with its two heads
  either side of the stem, as LilyPond lays it out (the last chord in
  `engraved.png`).

The tilt and the proportions decide how close two heads in one column can
come. Two copies of a shape symmetric about its centre touch when one is moved
by the shape's own diameter in that direction (the Minkowski difference of
such a shape with itself is the shape doubled,
[Minkowski addition](https://en.wikipedia.org/wiki/Minkowski_addition)). So
the least distance between heads in one column is the vertical chord through
the head's centre. The "step" columns of the tables below give it. For an
ellipse held to a height *H*:

- step = *H* · r / √((r² sin²θ + cos²θ)(r² cos²θ + sin²θ)), where r = a ÷ b.
- It is smallest at 45°, where it is 2r ÷ (r² + 1) · *H*.

A turned head therefore stacks closer than its height, and 45° stacks
closest. LilyPond's quarter head steps 0.94 of its height, about 1.03 staff
spaces, so its thirds just meet.

**The rule to carry to a chromatic staff:**

1. Choose the smallest interval to stack in one column.
2. Make the head no taller than that interval allows, at its angle and
   proportions.
3. Write every smaller interval across the stem.

At 45° an interval of *k* semitones stacks when *H* ≤ *k*(r² + 1) ÷ 2r. For
the mockup's oval that is 1.06 *k*: up to 3.19 semitones tall for a minor
third, and 4.25 for a major third.

**What it gives for a 4-semitone head:**

| Head | Step | Major third (4) | Minor third (3) |
|---|---|---|---|
| Mockup oval, 34° | 3.80 | stacks | across the stem |
| Mockup oval, 45° | 3.77 | stacks, 0.23 apart | across the stem |
| Mockup oval, 60° | 3.82 | stacks | across the stem |
| Mockup oval, 90° | 4.00 | just meets | across the stem |
| Slimmer oval 2.3 : 1, 45° | 2.93 | stacks | stacks, 0.07 apart (2.215 : 1 just meets) |
| Mockup oval, **3** semitones, 45° | 2.82 | stacks | stacks, 0.18 apart |
| Oval-4-369's own oval (5 : 3, 45°) | 3.53 | stacks | across the stem |

On both staves the staff does not enter: the step is in semitones, and the
staves differ only in where the lines fall.

- **A 4-semitone head stacks major thirds and nothing smaller**, at any angle,
  with the mockup's proportions. Every major or minor triad contains a minor
  third, so one head of every triad goes across the stem. The chords in
  `rotations.png` and `engraved.png` show it. Oval-4-369 already behaves this
  way.
- **A minor third can be made to stack in two ways:** make the head
  3 semitones tall, as the mockup draws it, or make the oval slimmer (2.2 : 1
  or more at 45°). A slimmer oval is as wide as before (at 45° the width is
  the height), has 80% of the ink, and its hole's narrow axis is 1.2 semitones
  rather than 1.7. Both cost legibility drawn small.
- **Neighbouring pitches written across the stem** (a semitone in a chord)
  just meet at 45°, as a conventional second's heads do. The tilt leans the
  upper head's long axis toward the lower head. Neighbouring pitches in a
  melody stand in separate columns and never meet.

## 3. Oval-4-3579: the rotation, judged

Read across `rotations.png`. "Hole" is the narrow axis of a hollow head's
hole: it is what disappears first when the music is drawn small. At the
small drawing, 5 px a semitone, 1.68 semitones is 8.4 px.

| 4 semitones tall | Width on 3-5-7-9 | Hole | Step | Drawn small | Room on the staff |
|---|---|---|---|---|---|
| 34° | 2.27 staff spaces | 1.79 semitones | 3.80 | reads best, most ink | widest |
| 45° | 2.00 | 1.68 | 3.77 | reads well; hollows clearly hollow | as wide as tall |
| 60° | 1.69 | 1.55 | 3.82 | reads well | 16% narrower than 45° |
| 90° | 1.41 | 1.45 | 4.00 | hollows read as zeros; least ink | narrowest |

**45° is the balance the theory points to.** It is the closest stacking of
any angle, and it gives as much ink as a head that is not wider than tall can
have. 60° gives up a little ink (86%) for 16% less width and stacks almost as
well. 90° saves the most room, but its hollow heads look like the digit 0
when drawn small, and its heads only just meet at a major third. 34°, the
conventional tilt, reads like ordinary music but is the widest. **The
recommendation is 45°.** Choose 60° if room along the staff matters more than
the last 14% of ink.

The height, 4 or 3 semitones, is the larger choice (decision 1):

- **4 semitones** fills the 3-5-7-9 staff's space of 2 semitones twice over:
  a head on a line touches the lines either side. Hollow heads stay hollow
  when drawn small. Minor thirds go across the stem.
- **3 semitones**, as drawn, stacks every triad in one column. A head on a
  line clears its neighbours (1.5 against 2), and a head in a space crosses
  the two lines either side, much as conventional heads relate to their lines.
  It has 56% of the ink of a 4-semitone head, and its hole is 1.26 semitones
  across.

## 4. The staff, its ledgers and the clef, as they are

The trial notation (`mockup.js`, `trialConfig`) is built only from what the
Configurator has today:

- the staff pattern [3, 5, 7, 9] with its middle at 12, from which the staff
  editor derives 2 semitones a staff space;
- the staff's Automatic ledgers;
- the dozenal clef.

The Configurator draws it and the engine engraves it, so **nothing new is
needed for Oval-4-3579**.

- **Staff.** The export writes `cnb:staff-line-positions '(-9 -7 -5 -3 3 5 7 9)`
  at 2 semitones a staff space, and the engine engraves the mockup's eight
  lines, spaced as in the mockup (one staff space, 6 semitones across the
  middle). As on every staff, the canvas also draws the pattern an octave
  beyond, so it shows one more line above and below (at −3 and 27, the
  pattern's next octave). The engraving does not.
- **Ledgers.** The Automatic ledgers of 3-5-7-9 are at pitch classes 1 and 11:
  semitones 11 and 13 in the middle gap, as in the mockup, and 1, −1, 23 and
  25 outside. By the one ledger rule (session 70):
  - B takes the ledger at 11, and C♯ the ledger at 13;
  - C, halfway between them, takes both;
  - the low and high C take the ledgers above and below;
  - the low C♯ takes the ledger at 1.

  The preview and the engraving agree, note for note. The mockup's middle is
  a little different. Read as D to D, it gives C one ledger, the one below,
  and B none. Read as C♯ to C♯, it gives C only the one above, and the low C♯
  none. Decision 3 asks whether the Configurator's rule stands.
- **Clef.** The Clef step's Dozenal clef draws the numeral 50 on the middle
  of the staff, and the export writes `cnb:clef-style 'dozenal`. The engine
  engraves 50 under the score's treble clef, as in the mockup. Its automatic
  size is 3 symbol spaces. The symbol space here is the staff space (the
  least of the noteheads' height, one staff space and 3 semitones), so the
  size is 6 semitones, LilyPond's own.
- **Noteheads.** The export of the computed oval (no pre-baked LilyPond path:
  the fallback conversion) engraves at the preview's size: 2.00 by
  2.00 staff spaces, axes 1.42 : 1, measured from the engraving's SVG.

## 5. A rotation control

**Is it worth building?** A modest yes, as its own session after the fixture.
The question "which angle?" comes up for every oval and every asymmetric head,
and the trade in 2.1 and 2.4 is easiest to judge by turning the head and
watching the twelve noteheads, the width and the stacking step change
together. Without it, each angle is an Inkscape round trip with the stems and
the reference point placed again.

**Where it would sit:**

- **In the notehead panel's Shape row**: *Turn*, in degrees, beside the
  reference point's picker. While it moves, the twelve noteheads redraw at
  the rule's height, so the width follows, with the width ÷ height and the
  stacking step (the smallest interval that stacks in one column) shown
  beside it.
- **Done writes a turned copy of the shape**, with:
  - its path, hollow and reference point turned about the origin;
  - its box measured again;
  - each stem anchor keeping its x and moved onto the turned outline at that
    x, where the SVG's stem rect would meet it.

  Rules naming the shape name the copy.
- **Nothing in the export.** A turned shape is ordinary path data, exported
  as any imported shape is, with no engine change. A turn stored on a rule
  and exported as variants (like the sizes of LY spec §4.1c) is the
  alternative, and is not recommended: it adds a setting to the rules, the
  export and the validation for what one turned copy does.
- **Not in this session.** The session's non-goals keep the build out.

## 6. The rename's shape name

45deg-369 becomes Oval-4-369 (step 3). Its shape is `ellipse-45deg`, drawn in
`cnb/fixtures/45deg.svg`, and is offered among the built-in noteheads under
that name. **The recommendation is to keep both names.** They describe the
drawing correctly: an ellipse turned 45°, which is what section 2.2 says the
angle is. Renaming would need an alias on load for saved configs that name
the shape, and the trainer's copies would change with it, with nothing gained.

## 7. Questions for the operator

1. **The height.** 4 semitones, as the name says (minor thirds across the
   stem), or 3, as the mockup draws them (every triad in one column; the
   notation would then be Oval-3-3579)?
2. **The rotation.** 45° (recommended), 60°, or another angle? And keep the
   mockup's proportions, 1.42 : 1, or make the oval slimmer?
3. **The ledgers.** Does the Configurator's rule stand (C, in the middle,
   takes both middle ledgers), as against the mockup's one ledger each on two
   neighbouring heads?
4. **A rotation control.** Build it, as section 5 describes, as a session
   after this one, or not?
5. **The shape's name.** Keep `ellipse-45deg` and `45deg.svg` (recommended),
   or rename them with the notation?

If 1 and 2 are settled, step 4 of this session checks in Oval-4-3579 as a
fixture. If not, the fixture is the first of the sessions planned after this
one.

## Decisions

The operator, 2026-11-29:

1. **The height is 3 semitones, and the notation is Oval-3-3579.** The
   mockup draws it as intended. Its file, checked in here as
   `Oval-4-3579-Notation.svg`, "should have been labelled Oval-3-3579". For a
   head an odd number of semitones tall, the pitch sits better **2/3 of the
   way up the head**, or at its top or bottom, than in its middle. The mockup
   is drawn that way, and that explains section 1's half-semitone offset: a
   3-semitone head reaches 2 semitones below its pitch and 1 above, so its
   centre is half a semitone below the pitch. The mockup's octave therefore
   runs D to D. Minor thirds stack at this height (section 2.4), so they are
   no longer a concern.

   No new engineering is needed for the pitch point. Since session 60 a
   shape's reference point (`shapes[name].reference`) sets the height that
   sits on the pitch, in the preview and the export (LY spec §4.1e). For the
   oval, the point is half a semitone above its centre. The principle, the
   project's term for it and the operator's examples in one figure are
   recorded in [`pitch-point.md`](pitch-point.md) (session 92).
2. **The rotation is 45°, with the mockup's oval, axes 1.42 : 1**: the
   mockup's first system.
3. **The ledgers are as drawn.** The solid note with a ledger is C, which
   takes the ledger at B (semitone 11). The hollow one is C♯, on its own
   ledger (13). B and D take none. Two ledgers each on C and C♯ (B's and
   C♯'s) would also do as a default, but the drawn pattern must be possible.
   It is, today: the Staff step's *My own rules* ledgers, with B's spot
   (pitch class 11) shown for C and C♯'s spot (pitch class 1) for C♯ (two
   override templates), give C 11, C♯ 13, and the low and high C their
   ledgers below, checked with `CNBLedgerSet.ledgersFor`. The Oval-3-3579
   fixture uses that, and the Automatic ledgers are unchanged (decided in a
   follow-up question the same day).
4. **A rotation control is to be built** as section 5 describes, as a
   session after this one (session 84 in the session plan).

   *Reversed in session 84 (the operator, 2026-11-29).* A turned copy has to
   guess where each stem anchor goes, and a stem on the head's side and one
   through its middle need different answers, so no one rule serves. Instead
   the notehead panel offers one oval (axes 1.42 : 1, 4 semitones tall) at
   20, 25, 30, 45 and 60 degrees, each with its stems through the middle and
   with its stems on its sides, placed in its SVG, under **More ovals**
   (`cnb/assets/shapes/ovals/`). Another angle is drawn in Inkscape and
   imported.
5. **The shape's name `ellipse-45deg` and its file `45deg.svg` are kept**
   when 45deg-369 is renamed Oval-4-369.

So the rotation is settled, and **session 83's step 4 checks in Oval-3-3579**
(the step's planned file names, `oval-4-3579-*`, are amended on the record to
`oval-3-3579-*`). It has:

- the oval 3 semitones tall at 45°, axes 1.42 : 1, its pitch point
  2/3 of the way up;
- the 3-5-7-9 staff, with the drawn ledgers;
- solid and hollow by turns (C solid);
- the dozenal clef.

This document and its mock-up folder keep the session's name for it,
Oval-4-3579.

## Oval-3-48 (session 85)

The operator asked for a fourth reference notation from the reference
drawings' first system, "3 - 48, 2/3 pitch point" (2026-11-29).

**What it shows, measured.** Both drawings draw the system alike, the ovals
at 45° in one and 60° in the other. On the page a semitone is 2 mm, and the
staff is 4-8: lines at 4, 8, 16 and 20 semitones, 4 semitones apart, with an
8-semitone gap in the middle. The heads are 3 semitones tall. Their centres
climb a semitone at a time from 2.5 to 14.5. Read with the pitch 2/3 of the
way up the head, half a semitone above its centre, as the 3-3579 system on
the same sheets reads (D to D, C solid on B's ledger, as Oval-3-3579 has
it), the octave runs from D♯ to D♯ (3 to 15). The C ledger, at 12, is drawn
for B (over it), C, C♯ and D (under it), and D♯ takes none. The solid heads
are the odd pitch classes (D♯, F, G, A, B, C♯), so C is hollow. No clef is
drawn.

**The operator's decisions**, 2026-11-29:

1. **45°, with the 2/3 pitch point**: Oval-3-3579's oval, axes 1.42 : 1,
   3 semitones tall, its pitch half a semitone above its centre (the shape's
   reference point).
2. **The ledgers are as drawn**: B, C, C♯ and D take the C ledger. One
   override template at C for pitch classes 11, 0, 1 and 2, in the Staff
   step's own ledger rules, draws them, and the low D takes the low C ledger
   too. The Automatic ledgers of 4-8 would give D none, since it is as near
   line 16 as the ledger; they are unchanged.
3. **Solid and hollow by turns, as drawn**: the odd pitch classes solid, C
   hollow.
4. **The dozenal clef**, as Oval-3-3579 has.

The fixture is `cnb/fixtures/oval-3-48*`, checked in by session 85.
