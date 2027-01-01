# Decisions log — sessions

Every decision, human or AI, in order, with who made it and what it was.

**Written by `dabbler` as a fold of `activity-log.json`.**
Hand edits are overwritten by the next append. The record is the log;
this page is one view of it.

---

## Session 83 — Investigating Oval-4-3579, and 45deg-369 renamed Oval-4-369

### D1 · 2026-11-29 · Operator · Session 83's fixture is Oval-3-3579, not Oval-4-3579: the mockup's heads are 3 semitones tall, as intended

Session 83's plan named the operator's third sample notation Oval-4-3579 and
asked step 4 to check it in as a fixture if step 2 settled its rotation.
Step 2 measured the operator's mockup (`Oval-4-3579-Notation.svg`, checked in
under `docs/planning/oval-4-3579-mockups/`): its ovals are 3 semitones tall,
not 4. In the decisions step (2026-11-29) the operator answered that this is
as intended, and that the mockup "should have been labelled Oval-3-3579". For
a head an odd number of semitones tall, the pitch sits 2/3 of the way up the
head. The operator also chose the rotation, 45 degrees with axes 1.42 : 1,
and the ledgers as drawn (C takes B's ledger, C♯ its own).

So the fixture session 83 checks in under step 4 is **Oval-3-3579**
(`cnb/fixtures/oval-3-3579.svg`, `oval-3-3579-config.json`,
`oval-3-3579-export-baseline.ly`, `joy-to-the-world-oval-3-3579.ly`), and no
Oval-4-3579 fixture is to be made. A 4-semitone fixture would contradict the
operator's drawing and decision. Downstream, the trainer
(`chromatic-notation-trainer`, its session 24) takes Oval-3-3579 and
Oval-4-369 from this session.

The operator confirmed this record of the decision on 2026-11-29, when
verification round 3 asked for a formal amendment. The step's files were
renamed on the record with `dabbler session plan amend`. The session plan's
step 4 and the investigation's Decisions section
(`docs/planning/oval-4-3579-investigation.md`) say the same.

## Session 84 — Ovals at five angles among the built-in noteheads

### D2 · 2026-11-29 · Operator · Ten new built-in ovals: a 1.42:1 oval at 45 degrees with stems through the middle (ellipse-45deg-1p42) joins the nine, beside the unchanged ellipse-45deg; the mock-up sheet is slimmed

Shown the first mock-up sheet (every oval on 4-8, 3-6-9 and 3-5-7-9 at 3 and 4 semitones tall, crotchets and minims), the operator found it overwhelming: 4 semitones tall is needed only on 3-6-9, the 3-semitone heads should show the pitch 2/3 of the way up, and the sheet should show what the notehead SVGs look like. The sheet now draws the SVGs large, then each oval on 3-6-9 at 4 tall and on 4-8 and 3-5-7-9 at 3 tall with its pitch 2/3 of the way up (the shape's reference point, which a designer sets in the notehead panel; a built-in shape keeps its pitch in the middle), crotchets only. Asked whether the 45-degree oval with stems through the middle should be ellipse-45deg (axes 5:3) or the nine's 1.42:1, the operator was unsure; shown both side by side (5:3: 94% of the ink, a hole 1.46 semitones across, clearing at 3.53 semitones in one column; 1.42:1: a hole 1.63 across, clearing at 3.77), the operator chose to add the 1.42:1 one as a tenth new oval, ellipse-45deg-1p42, so all ten match, keeping ellipse-45deg unchanged for Oval-4-369. A side stem's edge lands 0.11 semitones outside the head on 4-8 at 3 tall, beyond the plan's 'about 0.07'; the operator confirmed the ovals with that shown.

### D3 · 2026-11-29 · Operator · The notehead panel offers the ovals under a collapsed More ovals, not as ten more thumbnails in the Shape row

The operator asked that the UI not be crowded with noteheads. The Shape row keeps its four built-in shapes (NAMES) and the notation's own; a More ovals toggle under it, closed until opened, shows two labelled rows of five (Stems in the middle, Stems on the sides), each oval drawn with its up stem and labelled with its angle, since the plain thumbnails draw a middle-stem and a side-stem oval alike. A chosen oval enters the config and so also shows in the Shape row. CNBBuiltinShapes gains OVALS (name, angle, stems) beside NAMES; get and withShape reach the ovals by name.

## Session 85 — Oval-3-48, a fourth reference notation

### D4 · 2026-11-29 · Operator · Oval-3-48, the fourth reference notation, is drawn as the reference drawings' '3 - 48, 2/3 pitch point' system

Confirmed from 45DegNoteheads.svg and 60DegNoteheads.svg during session 85's planning (2026-11-29): the oval at 45 degrees (Oval-3-3579's, axes 1.42 : 1, 3 semitones tall) with the pitch 2/3 of the way up the head; the 4-8 staff's ledgers as drawn, B, C, C-sharp and D on the C ledger, through one override template at C for pitch classes 11, 0, 1 and 2, rather than the Automatic ones, which give D none; solid and hollow by turns as drawn, the odd pitch classes solid and C hollow; the dozenal clef. Recorded in docs/planning/oval-4-3579-investigation.md, 'Oval-3-48 (session 85)'.

## Session 104 — Two stem places in one shape

### D5 · 2026-12-23 · Orchestrator · Session 99's stem-order round trip expects engine 1.13.0 now, ahead of session 105

The engine checkout the suite measures moved to 1.13.0 on 2026-12-22, which draws every stem behind its noteheads and no longer reads cnb:stems-behind-heads, so the round trip failed on an unchanged export. Its expectation is brought forward from session 105 item 6. The preview still draws a stem over its noteheads when engine.stemsBehindHeads is off, so it differs from a 1.13.0 engraving there until session 105 retires the setting.

## Session 105 — The stem's place chosen, every stem behind its notehead and clipped to it

### D6 · 2026-12-23 · Operator · The stem's place is two buttons, Middle and Side, above False hollow; the hollow's colour is a field below it

Picked from the mock-ups in docs/planning/stem-place-mockups/: form A, two buttons, over B, a dropdown. The Stem row sits directly above False hollow in Advanced › Durations and engine and shows only where every shape a notehead rule names has stems for both places. The Hollow colour row is approved as drawn: directly below False hollow, shown only while it is on, with the note 'The colour of the page the score is printed on'.

## Session 107 — The six oval reference notations on the new notehead

### D7 · 2026-12-23 · Operator · Session 107 builds the six oval configurations itself, from D:\notehead-configs and the mock-ups; defaults for all nine sample notations

Asked for the six files session 107's step 2 waited for, the operator said the session can build the starting configurations itself, from the heads in D:\notehead-configs, the Trainer's mock-ups and what this Configurator had. Defaults for all nine sample notations: gap ledgers only where needed to tell notes apart (none on 4-369); part of the next staff-line group instead of ledger lines beyond the staff; a key signature of real noteheads in seventh chords; the time signature at the bottom of the lower staff-line group, perhaps an octave tall; the dozenal clef; repeated overlapping heads for minims and longer, 33%, Para about 10% with a little white between; stems always behind; false hollows in the background's colour. Ovals, Heart and Para: three fills and four colours. Kite: two fills, down and up kites in the established sequence, three colours. Middle C solid black in each scheme would be good but is not required.

## Session 111 — Heads that just touch, in one column, reach LilyPond

### D8 · 2026-12-24 · Operator · Oval-4-369, Oval-4-48, Kite 4-369 and Heart-4-369 stack their minor thirds: engine.collisionSemis 3

Session 111's plan, step 4, leaves the choice of 4 or 3 for each of the four to the operator, 4 standing until then. Shown both beside the key signature in docs/planning/heads-that-touch/index.html, the operator answered on 2026-12-24: "Let's go with stacked." Minor thirds share a column, overlapping by a semitone, the higher head over the lower. The other five keep their intervals.

## Session 118 — Import this part

### D9 · 2027-01-01 · Operator · Import this part… is built as the mock-up draws it, with the engine part in Advanced, and a shape's name already used for another drawing is refused

Shown docs/planning/import-part-mockups/, the operator approved it as drawn: the button beside Next, a dialog with each section now and from the file, Replace and Cancel, a refusal that lists every problem and changes nothing, and Open naming the step that takes a partial file. Steps 1-8, 10 and 11 have the button; steps 9 and 12 do not. Advanced, Durations and engine, has it for the engine part. A file's shape whose name the notation uses for a different drawing is refused, not offered as a replacement.

## Session 121 — Contributing, CI, and a word for a visiting AI

### D10 · 2027-01-01 · Operator · The Code of Conduct and SECURITY.md name darndestdabbler@gmail.com for reports

Asked at session 121's planning on 2027-01-01, the operator chose the address the Music Glyph Toolkit's files publish, for both files.

### D11 · 2027-01-01 · Operator · The rule for a pull request from outside is confirmed as session 121's step 2 proposes it

Asked on 2027-01-01: opened against main, saying how the work was cross-verified, which tests cover it and which documents it changed; CI runs the unit suite; the maintainer runs the browser UAT, reviews it and merges it between sessions; a change too large for one reading is asked for in parts. The alternative, asking the contributor to run the UAT as well, was not chosen.
