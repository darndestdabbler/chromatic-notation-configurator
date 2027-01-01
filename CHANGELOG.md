# Changelog

## 1.7.2 (2027-01-01)

Oval-4-48's noteheads were the widest of the nine reference notations. They
are now as wide as they are tall.

- **Oval-4-48 has Oval-4-369's noteheads**: 4.25 semitones tall, as before,
  and 4.25 wide where they were 6. Its staff, ledger lines, colours, fills,
  clef and signatures are as they were. Its
  [sheet and its tune](docs/reference-notations/README.md#oval-4-48) are
  engraved again.

### Before you upgrade

- **A score engraved from the new Oval-4-48 example looks different**: its
  noteheads are narrower, and so are its ledger lines and key signature.
- **A config you saved from the old Oval-4-48 keeps its wide noteheads**,
  which are in the file. For the new ones, open the
  [example](https://configurator.darndestdabbler.org/assets/examples/reference-notations/oval-4-48.json)
  again.
- **An export needs engine 1.14.0 or later**, as in 1.7.1.

## 1.7.1 (2027-01-01)

A notehead rule that did not name its durations or its keys did nothing, and
nothing said so. It now applies to all of them.

- **A rule that leaves out `durations` or `keys`** is for every duration, or
  every key, as the Advanced rule editor already showed it. Opening or
  importing such a file writes `"all"` into the rule. An empty list still
  matches nothing.
- **A rule that leaves out `pitchClasses`** still matches nothing, and the
  checks now warn, naming the rule. The warning does not block the export.

### Before you upgrade

- **A config written by hand, or by an AI, may look different**, on the page
  and in its export, if one of its rules left out `durations` or `keys`: that
  rule now applies. A config the Configurator saved always has both, and
  draws and exports as before.
- **An export needs engine 1.14.0 or later**, as in 1.7.0.

## 1.7.0 (2027-01-01)

An AI, an editor or another program can now write a config and know that it
is right: every setting is described in a published schema, one command
checks, draws and exports a config, and the page takes one part of a notation
at a time. A config saved in 1.6.0 opens, draws and exports as before.

### The config's schemas

- **Schemas for the config**, at
  [configurator.darndestdabbler.org/schemas/](https://configurator.darndestdabbler.org/schemas/):
  every setting in plain words, with its unit and its default, in JSON Schema
  2020-12. There is one for the whole config and one each for its noteheads,
  staff, clef, key signature and engraving settings. An editor can check a
  config as you type it, and an AI can write one from them. A config may name
  its schema in `$schema`, which a save keeps.
- **A misspelled setting is named.** The checks say which setting the
  Configurator does not know, and the nearest one it does. The file opens as
  before.

### One part at a time

- **Import this part…**, beside Next at each step that edits one, takes a file
  holding the noteheads, the staff, the key signature or the clef alone, and
  in Advanced › Durations and engine the engine settings. It says what the
  file would replace before anything changes, and Undo takes it back. A file
  with something wrong is refused with the reasons, which can be copied.

### From a terminal

- **One command** checks a config, exports it and draws it, without opening the
  page: `node cnb/cli/cnb.mjs validate`, `export` and `render`. `render`
  writes the page's preview as an SVG, or a PNG with `--png`, and with
  `--engrave` a sample sheet engraved by the engine, 1.15.0 or later. The
  README's *From a terminal* has an example of each.

### For an AI

- **The guide for an AI is new**:
  [Making a notation with an AI](https://configurator.darndestdabbler.org/guide/ai-assisted-workflow.md)
  says what to give it, how it checks what it wrote, and what it should not
  make up, with a prompt for each part, one for a whole notation, and an
  answer to each.
- **An index of the examples**, on
  [the site](https://configurator.darndestdabbler.org/assets/examples/README.md):
  each config with its staff, its noteheads and what is unusual in it. The
  nine reference notations' configs are on the site too.
- **`llms.txt`** at the site's root tells an AI where the guide, the schemas,
  the examples and the command are.
- The playbook's walkthrough gives way to the tutorial.

### For other programs

- **The LilyPond export is described in one document**,
  [`docs/CNB-LY-EXPORT-SPEC.md`](docs/CNB-LY-EXPORT-SPEC.md), which replaces
  two. It lists every setting an export writes and the engine version each
  came with.
- **What the Chromatic Notation Trainer reads of a config**, and what it
  refuses or ignores, is in
  [`docs/trainer-contract.md`](docs/trainer-contract.md).

### For contributors

- **[How to contribute](CONTRIBUTING.md)**: where to ask, how to set up and run
  the tests, how the maintainer would have the work done, and what a pull
  request should say. With it come a [code of conduct](CODE_OF_CONDUCT.md), a
  [security policy](SECURITY.md), and forms on GitHub for a fault and for an
  idea.
- **The unit tests run on every pull request.**
- The README is shorter. What only a maintainer needs is in
  [`docs/maintaining.md`](docs/maintaining.md).

### Before you upgrade

- **An export needs engine 1.14.0 or later**, as in 1.6.0, and is the same
  file. Only the new `render --engrave` needs more, engine 1.15.0 or later,
  which has the tool that engraves the sample sheet.
- **Open no longer takes a file that holds one part of a notation alone**, and
  says which step does. A short file still opens when its `$schema` is the
  whole config's, or when it holds sections of more than one part.
- **A wrong kind of value is now an error everywhere**, such as a word where a
  number belongs, and in a clef, a key signature or a pitch axis that is
  switched off. An error blocks the export until it is fixed. A config the
  Configurator saved has none; one written by hand may.
- **A shape needs its outline and its sizes** (`svgPath`, `naturalHeight`,
  `naturalWidth`, `semitoneHeight`), whether or not a rule uses it.
- **Settings retired in earlier versions are dropped** when a config that
  still carries them is opened, so the next save is without them. None of
  them was read.

## 1.6.0 (2026-12-24)

A chord's heads that just touch can stand in one column, and each of the nine
reference notations has an engraved sheet to show. A config saved in 1.5.0
opens as before.

### Before you upgrade

- **Every export now needs engine 1.14.0 or later**, as its header says. An
  export with the new setting writes `cnb:collision-semitones`; on an earlier
  engine LilyPond stops on the unbound variable.
- **A collision threshold you set now takes effect.** Until engine 1.14.0 the
  engine read `cnb:collision-threshold` before an export could set it, so
  every score was engraved at 2, whatever the config said. A config with
  another number may engrave its close chords differently.
- **If you read the configs with a program of your own:**
  `engine.collisionSemis` is new, `null` by default or a number above 0.

### Heads that touch, in one column

- **Heads share a column from** (Advanced › Durations and engine): how many
  semitones apart two heads of a chord must be to stand in one column. Closer
  ones stand side by side. Use the distance at which two of your noteheads
  just touch. With less they overlap, the higher over the lower, as in a key
  signature of noteheads. Left empty, LilyPond decides, by the collision
  threshold.
- **The nine reference notations use it**, at 3 semitones, and Oval-2-3579 at
  2, so a chord of heads that just touch is one column on every one of them.
  Until now it was on five. Oval-4-369, Oval-4-48, Kite 4-369 and Heart-4-369,
  whose heads are 4 semitones tall, stack their minor thirds too, overlapping.

### The nine reference notations, engraved

- **A sheet for each**, a chromatic scale and then minor and major thirds,
  with Joy to the World beside it, as PDFs and pictures, with the stems at the
  middle and at the side: [`docs/reference-notations/`](docs/reference-notations/README.md).
- **The Joy to the World scores** no longer run their footnote off the page.
- **Oval-3-369's noteheads sit half a semitone lower**, on the
  [pitch point](docs/planning/pitch-point.md) of every other reference notation
  whose heads are 3 semitones tall; in 1.5.0 they were centred on their pitch.
  F and G♯ now sit exactly in the spaces. Below the staff, B takes the next
  group of lines, which its head now reaches. An export of the 1.5.0 config
  keeps the old placement: load the new config and export again.

## 1.5.0 (2026-12-23)

A notehead can carry stems for two places, its middle and its side, and one
choice moves every stem in the notation. Every stem is drawn behind its
notehead. There are now nine reference notations, and all have stems for
both places. A config saved in 1.4.0 opens as before.

### Before you upgrade

- **Use engine 1.13.0 or later.** It draws every stem behind its noteheads,
  as the preview now does, and each export's header names it. An export that
  has stems for two places writes `cnb:stem-place`, and one with a false
  hollow in a colour other than white `cnb:false-hollow-color`; on an earlier
  engine LilyPond stops on the unbound variable.
- **Stems look different where they crossed a notehead.** A stem placed at a
  notehead's middle was drawn over the head; it now starts at the head's
  edge. No stem moved, and none changed its length or thickness.
- **An export changes little otherwise.** A config that uses none of the new
  settings gains the header's one line, and loses
  `#(set! cnb:stems-behind-heads #t)` where it had it.
- **If you read the configs with a program of your own:**
  - `engine.stemsBehindHeads` is gone. A new config does not have it, and one
    saved with it, `true` or `false`, opens with it dropped. Draw every stem
    behind its noteheads.
  - `anchorsPlace`, on a shape, says where that shape's `anchors` are:
    `"middle"` or `"side"`. A shape without it says nothing about the place,
    as before.
  - `otherAnchors`, on a shape, holds the stem points for the other place, in
    the same form as `anchors`, and `lilypondOtherAnchors` the same in
    semitones, as `lilypondAnchors` is. A shape without it has stems for one
    place.
  - `anchors` is always the set in use, so a reader that knows only `anchors`
    draws the designer's choice.
  - `minimUp` and `minimDown` may be missing from any of these sets; a minim
    then uses `crotchetUp` and `crotchetDown`.
  - `engine.falseHollowColor` is new, `"#ffffff"` by default.

### The stem's place

- **Stems for two places in one shape.** Name the stem rects in a notehead's
  SVG for their place, `stem-up-middle` and `stem-down-middle`,
  `stem-up-side` and `stem-down-side`, one pair or both. The Music Glyph
  Toolkit writes these names from its 1.2.0. A file with `stem-up` and
  `stem-down` imports as before, with no place; half of a named pair, or
  named and unnamed stems together, is refused. The notehead panel says where
  a shape's stems are and shows both places on the enlarged shape.
- **Advanced › Durations and engine › Stem**, *Middle* or *Side*, moves every
  stem in the notation, in one step of undo. It shows when every shape the
  notation's rules use has stems for both places.
- **The export carries both places** (LY spec 1.3.32 §4.4e), with one line,
  `#(set! cnb:stem-place 'middle)`, that whoever engraves the file can change
  to `'side`. Engine round trips hold the stems at each place to the preview
  within 0.001 staff spaces.

### Every stem behind its notehead

- **Stems are drawn behind the noteheads and only outside their outlines**,
  on the cards, in step 4's pictures and in the engraving, so no stem shows
  inside a hollow, true or false (LY spec 1.3.31 §4.4d). The *Stems behind
  noteheads* checkbox of 1.4.0 is gone with its setting.
- **The hollow's colour.** The preview fills a hollow with the background it
  is drawn on. **Hollow colour**, under False hollow while that is on
  (`engine.falseHollowColor`), is the colour of the page the score is printed
  on, and the export writes it when it is not white.

### Reference notations

- **Six oval reference notations on one new notehead.** Oval-3-369 and
  Oval-2-3579 join Oval-4-369, Oval-3-3579, Oval-3-48 and Oval-4-48, which are
  rebuilt. All six take the operator's new oval, in four colours by three
  fills, so each of the twelve pitch classes has its own look and C is solid
  black. Each has false hollows, stems for both places, repeated heads
  overlapping by a third, the dozenal clef, a key signature of real noteheads
  in seventh chords and a time signature an octave high on the lowest line.
  Their exports need engine 1.13.0.
- **What changed in the four rebuilt.** Their heads, colours, fills and stems,
  as above. Oval-4-369 and Oval-4-48 are 4.25 semitones tall where they were
  4, and Oval-3-3579 and Oval-3-48 3.19 where they were 3. Oval-4-369,
  Oval-3-3579 and Oval-3-48 gain false hollows and a sized and placed time
  signature; Oval-4-369 also gains its clef, and the other two their key
  signature. Oval-4-48's time signature is 12 semitones high where it was
  10. Their staffs, gap ledgers and continued
  lines are the same: `cnb/fixtures/lines-beyond-the-staff.json`, the
  Trainer's fixture, gains the two new notations and changes only the four's
  nominal heads.
- **Two notations on other shapes.** Heart-4-369 is a heart 4 semitones tall
  on the 3-6-9 staff, and Para-3-3579 a parallelogram 3 semitones tall and as
  wide on 3-5-7-9. They take the ovals' four colours by three fills, the
  hollows being the left and the right half of the heart, and split and
  backslash, and the ovals' other settings; the parallelograms of a repeated
  note overlap by a tenth. Two hearts a major third apart leave a small gap.
- **Kite 4-369 has stems for both places**, on the operator's new kites, and
  takes the ovals' clef, key signature and time signature. It keeps its three
  colours, two fills and two orientations; the colours now run black, sky
  blue, puce from C, so C is solid black (they ran sky blue, puce, black). Its
  staff and continued lines are the same. The built-in kites are unchanged.
- **Nine in all**, listed Oval-4-369, Oval-3-369, Oval-2-3579, Oval-3-3579,
  Oval-3-48, Oval-4-48, Kite 4-369, Heart-4-369, Para-3-3579, in
  `cnb/fixtures/lines-beyond-the-staff.json` too.
- **The old ovals stay available:** `ellipse-45deg` among the built-in
  shapes, and the three SVGs in `cnb/fixtures/`.

## 1.4.0 (2026-12-20)

A stem can be drawn behind its notehead, the time signature can be sized
and placed on a pitch, and Oval-4-48, which uses both, is the fifth
reference notation. A config saved in 1.3.0 opens as before.

### Before you upgrade

- **An export that uses the new settings needs engine 1.12.0 or later.**
  Stems behind the noteheads write `cnb:stems-behind-heads`, and a time
  signature's size or pitch writes `cnb:time-signature-size-semitones` or
  `cnb:time-signature-centre-semitones`, which engine 1.12.0 reads; on an
  earlier engine LilyPond stops on the unbound variable. Oval-4-48 sets
  all three.
- **Nothing else changes in an export.** A config that sets neither exports
  as in 1.3.0: the default, sized and Twinline baselines, the other four
  reference notations' and every gallery file are byte for byte the same.

### Stems behind the noteheads

- **Advanced › Durations and engine › Stems behind noteheads**
  (`engine.stemsBehindHeads`, off by default) draws each stem under its
  noteheads instead of over them, for a notehead whose stem is anchored at
  its edge, such as a tilted oval with a false hollow. A stem anchored at a
  notehead's centre is then hidden by the notehead, which the setting's
  note says. The export writes `#(set! cnb:stems-behind-heads #t)` (LY spec
  1.3.29 §4.4d), and the engine layers every stem under its noteheads and a
  false hollow's white overlay.
- **The preview layers the stem as the engine does.** The cards and step
  4's passage drew the stem under the noteheads whatever the setting,
  unlike the engraving; they now draw it over them, and under them with the
  setting. An engine round trip holds the engraved drawing order to the
  preview's, solid and hollow, true and false hollow.

### The time signature

- **Its size and its place on the staff.** LilyPond's time signature is 4
  staff spaces high, 12 to 16 semitones on a chromatic staff. The new
  `timeSignature` section sets its height, `sizeSemis`, the height of a
  two-digit signature in semitones, and the point that sits on a pitch,
  `anchor` (`"bottom"`, the default, `"middle"` or `"top"`) on
  `anchorSemi`; `null` keeps LilyPond's own size or placement, and a
  config without the section is unchanged.
- **Step 10's Time signature card**, under the clef's, sets them: Size (As
  LilyPond sets it, or a height of my own), Anchor and Sits on (As LilyPond
  sets it, one of the canvas's pitches, or a semitone of my own), with a
  2/4 and a 6/8 drawn at the staff's opening, in LilyPond's digits and
  spacing.
- **The export** writes `cnb:time-signature-size-semitones` when a size is
  set and `cnb:time-signature-centre-semitones`, the signature's center
  above the staff's middle worked out from the anchor, when a pitch is set
  (LY spec 1.3.30 §5.8). Engine round trips hold every engraved height and
  center to the preview within 0.001 staff spaces.

### Reference notations

- **Oval-4-48, the fifth reference notation.** The operator's ovals, 4
  semitones tall, in three colours, solid and hollow by turns, on the 4-8
  staff, with false hollows, stems behind the noteheads and a time
  signature 10 semitones high on the staff's lowest line, join Kite 4-369,
  Oval-4-369, Oval-3-3579 and Oval-3-48:
  `cnb/fixtures/oval-4-48-config.json`, its export baseline and its Joy to
  the World score. It continues its staff as the other four do, and
  `cnb/fixtures/lines-beyond-the-staff.json`, the Trainer's fixture, gains
  it as a fifth notation; the other four's entries are unchanged. Its
  export needs engine 1.12.0.

## 1.3.0 (2026-12-13)

Beyond the core staff the staff can continue: a note above or below it
takes the staff's own lines, in their groups, chosen and previewed in step
4, and the engine engraves them as the cards draw them. Kite 4-369 loses
its one ledger line. A config saved in 1.2.0 opens as before.

### Before you upgrade

- **The reference notations' exports need engine 1.11.0 or later.** Kite
  4-369, Oval-4-369, Oval-3-3579 and Oval-3-48 continue their staff, drawn
  like the staff lines, so their exports write
  `cnb:continued-lines-by-semitone`, which engine 1.11.0 reads; on an
  earlier engine LilyPond stops on the unbound variable. So does any
  notation exported with Staff extensions, unless its line style is Like
  ledger lines, which needs only engine 1.10.0.
- **Nothing else changes in an export.** A config without
  `ledgers.beyondStaff`, or with Ordinary ledger lines, exports as in
  1.2.0: the default, sized and Twinline baselines and every gallery file
  are byte for byte the same.

### The staff extensions

- **Kite 4-369 has no ledger line.** The reference notation had one ledger
  template, at C, drawn for C, C♯ and D; 4-369 needs no ledger lines, for
  kites or ovals, so `cnb/fixtures/kite-4-369-config.json` has none and its
  preview and its export draw none (every entry of its
  `cnb:ledgers-by-semitone` is empty). Its staff lines, noteheads and stems
  are as before. A saved copy of the old config still opens and draws its
  ledger. No other notation changes: Oval-4-369 already had no ledger, and
  the 3-5-7-9 and 4-8 staves keep theirs.
- **Beyond the staff, the staff continues.** LilyPond drew a ledger every
  staff space beyond the staff, so on 4-369 a note beyond the outer lines
  took lines no group of the staff has. With the optional
  `ledgers.beyondStaff` setting `"octave-pattern"` (the design in
  `docs/planning/lines-beyond-the-staff-design.md`), a note beyond the
  staff takes the staff's own lines continued, in their groups: every line
  between it and the staff, the one it is on, and the next group whole once
  the note reaches it or floats touching no line. On 4-369 C at 0 takes the
  group at −9, −6 and −3, and B at −13 the group below it too. Its
  settings, `reveal`, `floating`, `gapLedgersHold` and `lineStyle`, are kept
  on `ledgers`. All four reference notations set it. A config without it
  means `"ledgers"`, LilyPond's rule, and is unchanged.
- **Step 4, Staff extensions and gap ledgers.** Step 2 is now
  **Core staff**, and step 4 has two sections. **Gap ledgers**: None, Regular
  spacing or Custom…, the ledgers in the staff's gaps. **Above and below
  the core staff**: Ordinary ledger lines, or Staff extensions, with
  **Show** (the next group whole or its nearest line), **A note floating in
  the gap**, **A gap ledger the notehead touches** (when the notation has
  gap ledgers) and **Line style** (Like the staff lines, Like ledger lines,
  or Custom… with its thickness, colour, length and join). Each choice is a
  row of picture cards, the notes it changes drawn under each option, and a
  strip beneath shows a rising and a falling run of beamed eighths through
  the next line group, the lines joined across neighbouring notes as the
  engraving joins them. Under a pitch axis only Ordinary ledger lines is
  offered.
- **The engine engraves the continued lines.** The export writes each
  pitch's lines over the piano's range, A0 to C8, in two tables: its gap
  ledgers, which LilyPond draws as ledgers, in `cnb:ledgers-by-semitone`,
  and its continued lines in `cnb:continued-lines-by-semitone`, which engine
  1.11.0 draws like the staff lines, one line across the neighbouring notes
  that take it, broken by a rest in every voice, a note without the line, a clef or key
  change, a double or final bar or a system break (LY spec 1.3.28 §5.7). A
  custom style also writes `cnb:continued-line-thickness` and `-color`,
  `-length` when not 2 and `-join #f` when off; Like ledger lines writes
  every line to the ledger table, as ledgers. A key signature's marks keep
  their continued lines as ledgers. Engine round trips hold every line and
  every joined run to the preview within 0.001 staff spaces, for every note
  A0 to C8 on the four reference notations, at magnifications 1, 7/4 and
  5/2.

## 1.2.0

The notehead panel offers ovals at five angles, two more reference
notations (Oval-3-3579 and Oval-3-48) are checked in, 45deg-369 is renamed
Oval-4-369, and the README places the Configurator among the four
chromatic-notation projects. A config saved in 1.1.0 opens as before.

### Before you upgrade

- **The new reference notations need engine 1.9.0 or later.** Their
  exports are in repeat mode, so they write `cnb:multinote-overlap` (engine
  1.7.0) and `cnb:multinote-stem-on-head` (1.9.0), and their dozenal clef
  writes `cnb:clef-size-semitones` (1.8.0); on an earlier engine LilyPond
  stops on the unbound variable. Their engine round trips require 1.9.0 and
  run against 1.10.0, the engine 1.1.0 already asks for. Their pitch sits on
  the shape's reference point, which is ordinary path data and needs nothing
  new from the engine.
- **A 1.1.0 copy of `45deg-369-config.json` still opens.** The checked-in
  files are renamed (below), but a copy of the config as 1.1.0 shipped it
  loads with no errors, warnings or load notes, and exports what
  `oval-4-369-config.json` exports apart from its name: the header,
  `cnb:file-suffix`, `cnb:notation-label` and the footnote. A score that
  includes `45deg-369-export-baseline.ly` by name has to include
  `oval-4-369-export-baseline.ly` instead.

### Ovals at five angles among the built-in noteheads

- The notehead panel's **More ovals**, under the Shape row and closed
  until opened, offers one oval (axes 1.42 : 1, 4 semitones tall) turned
  20, 25, 30, 45 and 60 degrees, each with its stems through the middle
  and with its stems on its sides, drawn with its stem and its angle. A
  chosen one enters the notation and the Shape row as any built-in shape
  does, and a rule's height resizes it. Held to its height, an oval turned
  steeper is narrower, with less ink; at 45° it is as wide as tall and
  stacks closest (session 83's investigation, §2). Another angle is drawn
  in Inkscape and imported (session 84, in place of a control that turns a
  shape).
- The shapes are `ellipse-20deg`, `ellipse-25deg`, `ellipse-30deg`,
  `ellipse-45deg-1p42` and `ellipse-60deg`, and the same five with
  `-side`; their SVGs are in `cnb/assets/shapes/ovals/`, written by
  `build-ovals.mjs` there. The side stems are placed for 3 semitones a
  staff space. `ellipse-45deg` (axes 5 : 3, Oval-4-369's notehead) is
  unchanged. Nothing in the export or the engine changes: the ovals are
  ordinary path data.

### A fourth reference notation, Oval-3-48

- It is checked in beside Oval-3-3579, from the operator's reference
  drawings ("3 - 48, 2/3 pitch point", in
  `docs/planning/oval-4-3579-mockups/`). Its ovals are Oval-3-3579's:
  3 semitones tall, tilted 45°, with axes 1.42 : 1, the pitch 2/3 of the way
  up the head. The staff is 4-8. Its heads are solid and hollow by turns, C
  hollow. B, C, C♯ and D take the C ledger in the staff's middle gap, through
  the Staff step's own ledger rules. It uses the dozenal clef (session 85;
  the operator's choices are in `docs/planning/oval-4-3579-investigation.md`).
- Files: `cnb/fixtures/oval-3-48.svg`, `oval-3-48-config.json`,
  `oval-3-48-export-baseline.ly` and `joy-to-the-world-oval-3-48.ly`.
  Tests keep the export byte-identical, and engine round trips hold its
  stems and ledgers to the preview and engrave the score.

### A third reference notation, Oval-3-3579

- It is checked in beside Kite 4-369 and Oval-4-369. Its ovals are
  3 semitones tall, tilted 45°, with axes 1.42 : 1. Its pitch sits 2/3 of the
  way up the head, through the shape's reference point. Its heads are solid
  and hollow by turns. The staff has lines at ±3, 5, 7 and 9 semitones. In
  the staff's middle gap, C takes B's ledger and C♯ its own. It uses the
  dozenal clef. Session 83's investigation
  (`docs/planning/oval-4-3579-investigation.md`) records why: the
  proportions, the rotation and how heads stack.
- Files: `cnb/fixtures/oval-3-3579.svg`, `oval-3-3579-config.json`,
  `oval-3-3579-export-baseline.ly` and `joy-to-the-world-oval-3-3579.ly`.
  Tests keep the export byte-identical, and engine round trips hold its
  stems and ledgers to the preview and engrave the score.

### 45deg-369 is renamed Oval-4-369

The reference notations are now named alike, by head, height and staff, as
Kite 4-369 is. 45 degrees is the angle at which its ovals look reasonable,
not the notation's name (session 83,
`docs/planning/oval-4-3579-investigation.md`).

- `cnb/fixtures/45deg-369-config.json`, `45deg-369-export-baseline.ly` and
  `joy-to-the-world-45deg.ly` are now `oval-4-369-config.json`,
  `oval-4-369-export-baseline.ly` and `joy-to-the-world-oval-4-369.ly`.
- The config's name and label are Oval-4-369 and its suffix `-Oval-4-369`,
  and its export's header, `cnb:file-suffix`, `cnb:notation-label` and
  footnote say so. Nothing else in the export changes.
- The shape keeps its name, `ellipse-45deg`, and its drawing,
  `cnb/fixtures/45deg.svg`, so a saved config that names the shape opens as
  before.

### The README, with its place among the four projects

- A new section, *Four projects*, replaces *Three-Tool Pipeline*: why
  chromatic notations exist, and the four projects that make one easier to
  design, to engrave and to learn, each with its repository (the Inkscape
  Music Glyph Toolkit, the Configurator, the LilyPond Chromatic Notation
  Base, and the Chromatic Notation Trainer, a work in progress). The
  pipeline diagram shows the Trainer beside the engine as a second reader
  of the configuration (session 86).
- The rest of the README is reviewed section by section and describes the
  Configurator as it is: what it does, Getting Started, the walkthrough,
  the reference notations, Known limitations, the architecture, the project
  structure and the current status.
- The screenshot is retaken, Kite 4-369 at step 5 with More ovals under the
  Shape row, and its alt text says what it shows. Every relative link and
  anchor in the README resolves.

## 1.1.0

The Configurator is rebuilt around the noteheads as twelve steps, and its
preview draws what the engine engraves. This is also the first release
published on the site.

### Before you upgrade

- **Engrave with engine 1.10.0 or later.** Exports now write engine
  settings that earlier engines do not define, and LilyPond stops on the
  unbound variable. In repeat mode they write `cnb:multinote-overlap`
  (engine 1.7.0) and `cnb:multinote-stem-on-head` (1.9.0). A breve drawn
  as a double notehead or as two tied heads writes `cnb:breve-style`
  (1.10.0). A key signature other than the engine's scale stack needs 1.4.0
  for its mark table, 1.5.0 for sized sharps and flats and 1.6.0 for placed
  or coloured symbols, and the dozenal clef's size needs 1.8.0. Since
  engine 1.5.0 a score engraves at the config's `cnb:default-magnify`.
  Before, a plain score engraved at 7/4 whatever the config said.
- **Regenerate your exports with stems.** 1.0.x wrote stem attachments in
  staff spaces, but LilyPond reads them relative to the notehead's extent,
  so stems engraved too near the notehead's centre (LY export spec 1.3.8).
  A stem's anchor is now the stem's centre, where the SVG's stem rect puts
  it, and the export writes the attachment half a stem outward of it
  (1.3.11). Open the config in 1.1.0 and export it again.
- **Every export changes.** Besides the clef and key-signature lines below,
  every export gains a ledger table, `cnb:ledgers-by-semitone`, with a
  `\layout` block that gives each notehead its pitch's ledgers (1.3.9). The
  header loses its palette and preview-only lines (1.3.10). The colours the
  noteheads use are each registered once, named from their hex, with no
  `cnb:use-accessible-colors` branch, so some colour symbols are renamed:
  Kite 4-369's `skyblue-50b4e9` is now `sky-blue-50b4e9`. The five pinned
  export baselines were regenerated.
- **Ledger lines follow one rule.** A ledger shows for a note only when no
  staff line lies between them. An Automatic ledger shows when the note is
  strictly nearer to it than to any staff line, so a note midway between
  two ledgers takes both. The octave gate is gone, so some notes take
  different ledgers. On the 4-8 and 3-6-9 staffs B now takes the C ledger,
  as C♯ does, and on 3-5-7-9 C takes both the B and the C♯ ledgers. The
  export writes the ledgers the preview draws.
- **Configs saved earlier still load.** A saved palette is moved onto the
  notehead rules (`CNBConfig.paletteToRules`), so the config previews and
  exports the same colours; its colour-blind set is dropped. A saved
  key-signature `style` is converted to the one model
  (`CNBConfig.signatureStyleToModel`): `"accidentals"` becomes the
  traditional sharps and flats. A clef saved before 1.1.0 keeps its top
  where it was. These settings are retired. A config that carries them
  still loads, and none of them is read: `palette`,
  `engine.useAccessibleColors`, `engine.stemThickness`,
  `engine.multinotePadding` (replaced by `durations.repeatOverlap`),
  `display.stemThicknessPct`, `display.stemExtension`, `staff.lineDefaults`,
  `staff.lineOverrides`, `ledgers.lineDefaults`, `ledgers.lineOverrides`,
  `keys.keySignature.gutter`, `keys.keySignature.style` and
  `durations.repeatCounts`.

### Twelve steps, starting from the noteheads

- The page is one screen. A top bar holds New, Open, Save, Undo, Redo, the
  checks, Export for LilyPond and a link to the tutorial. A sidebar lists
  twelve numbered steps: Notehead height, Staff, Pitch, Ledger lines,
  Noteheads, the key signature's Symbol type, Custom symbols, Designer and
  Preview, the clef's Symbol and size and Placement, and Export, with
  Advanced below them. Under them are the canvas and the open step's panel,
  with Back and Next. A step that does not apply yet is greyed, with the
  reason.
- The canvas draws C to C′ at a fixed size, Small, Medium or Large, which
  is kept in the browser and not in the file. It reflows to one or two rows
  of equal columns instead of scaling or scrolling sideways.
- **Noteheads are designed on the noteheads.** Step 1 sets every
  notehead's height at once. Click a notehead to give it a look, or
  Shift+click or Ctrl+click to select several. A look is a colour, solid
  or hollow, a shape (the notation's, a built-in one, or one imported from
  an SVG), a height and width from 0.25 to 4 semitones with the aspect
  ratio kept, and the point of the shape that sits on the pitch. The
  Configurator writes the notehead rules itself and names them in words,
  such as "Hollow on the accidentals". Rules for particular durations or
  keys are kept as they are and edited in Advanced.
- **How the noteheads show duration** is the Noteheads step's first choice:
  conventional noteheads (built in, drawn from Emmentaler), or your own
  notehead with minims and longer hollow, or with repeated heads. With
  hollow noteheads the breve is one head, a double notehead or two tied
  heads. With repeated heads the overlap is a share of the head's width.
  New and a first open start from conventional noteheads. Above the canvas,
  Show picks the duration drawn: crotchets, minims, semibreves, breves or
  all four.
- **Colours are chosen on the noteheads.** There is no palette. The curated
  sets, the colour-blind-safe ones among them, are offered as Suggested
  colours in the notehead panel. A colour-blind version of a notation is a
  second config, saved under another name. A colour field no longer closes
  its picker at each change, and a drag applies the colour once, when it
  ends.
- **Pitch.** The middle of the staff is chosen in the Pitch step or by
  dragging the label strip on the left of the canvas, and a notehead can be
  renamed ("This notehead is: C"). Each pitch class can be nudged up to a
  semitone either way, by its field or by dragging its notehead on the
  canvas, without reordering the notes. The staff spacing may be a decimal,
  so a compact system such as Twinline can be made from nudges.
- Two more staves to start from: 2–4–6–8–10 and 3–5–7–9. The Ledger lines
  step chooses Automatic or your own rules, and a new staff pattern switches
  the default notation's ledgers to Automatic.
- Undo and redo cover every change (Ctrl+Z, and Ctrl+Shift+Z or Ctrl+Y).
  Save and Export open the browser's save dialog where it has one. The
  browser's Back and Forward move between the steps opened, and an address
  with a step's name opens that step. The notation in progress is kept in
  the browser and restored when the page opens again. New starts afresh,
  and New or leaving the page asks first when the notation is not saved.
- An SVG saved from Inkscape imports where it was drawn: transforms,
  relative commands, arcs and basic shapes are read. Text, paths drawn only
  by their stroke, clones, images, nested SVGs, clip paths, masks and
  filters are refused by name, with the Inkscape command that fixes each.
- A tutorial, at `/tutorial/` on the site and linked from the page's top
  bar, builds a notation from start to finish: drawing a diamond notehead
  in Inkscape, each of the twelve steps, an optional custom key-signature
  symbol, and engraving the export.

### The preview draws what the engine engraves

- Stems, staff lines and ledgers are drawn as the engine engraves them,
  measured in staff spaces. Stems are 0.13 thick and LilyPond's length,
  staff lines 0.1, and ledgers 0.2 with round ends, 1.5 times the
  notehead's width. Their style settings are retired, and engine round
  trips hold each to the preview.
- A stem stands where the notehead's SVG puts it, its anchor the stem's
  centre. The default notehead's stems sit on its sides.
- A notehead is placed on its pitch by its shape's reference point,
  vertically. The notehead panel picks the point on the enlarged shape, and
  opens the picker after an import. The export registers a `-ref` variant
  of the shape (1.3.22).
- A notehead's height and width export, as a scaled variant of its shape
  (1.3.4).
- In repeat mode a minim is two heads and a semibreve four, each copy
  overlapping the last by `durations.repeatOverlap`, a share of the head's
  own width (1/3 by default). A breve is two semibreve groups 1 staff space
  apart, tied below from the middle of one group to the middle of the
  other. A minim's stem stands on one of its heads, the last when the stem
  is up and the first when it is down.
- Rules for particular keys export: a notehead's look in a key engraves
  under that `\key` (1.3.9).
- The key signature is spaced as the engine spaces it, with and without a
  clef, at the config's magnification.

### Clefs

- Choose the dozenal clef, LilyPond's treble, bass or alto clef
  (Emmentaler), or a clef imported from an SVG. The dozenal clef exports as
  `cnb:clef-style 'dozenal`, and the others as registered glyphs.
- A clef sits on its pitch by an anchor point: the treble clef's curl, the
  point between the bass clef's dots, the alto clef's middle, or a point
  picked on an imported clef. Its size follows the staff and its noteheads
  automatically, or is set by hand, and it resizes about its anchor
  (1.3.21).
- Steps 10 and 11 hold a Clef dropdown with Import beside it, the Anchor
  and the Height, then Sits on (a pitch of the canvas or a semitone of your
  own). Beside them a larger preview of the clef marks its anchor, and the
  clef is moved and resized there by dragging. The preview draws the clef
  0.75 staff spaces after the staff's start, where the engine engraves it.

### The key-signature designer

- Steps 6–9 design the key signature. Step 6 shows it and starts from
  noteheads (the key's scale as two stacked sevenths, as before),
  traditional sharps and flats, or custom marks. Step 7 gives each of the
  21 spelled notes, C♭ to B♯, its own symbol. Step 8 sets which notes are
  drawn and how they stack: by degree, by odd and even semitones, a new
  stack at each change, zigzag, or the cycle of fifths. It also sets the
  gold stems, the space between stacks, every second stack's look and the
  place (the middle, bottom, top or every line set), on a magnified canvas
  where a symbol is dragged and resized. Step 9 shows every key of the
  seven modes.
- A mark is a notehead, a shape or a sign, with up to two symbols added
  over it, each placed by a reference point and an offset. A symbol
  imported from an SVG takes ledger lines or not.
- Sharps and flats are LilyPond's own, sized to the noteheads
  (automatically, or a height in semitones) and coloured by a look.
- The checks warn when marks touch, saying in how many of the 105 keys,
  and when columns cross.
- Any signature other than the engine's scale stack exports as a mark
  table of 105 keys, the 15 spellings of each of the seven modes (LY export
  spec 1.3.15–1.3.19), and its ledgers are the notation's own. The
  Clairnote SN and DN gallery files draw Clairnote's own signatures.

### The checks speak to a designer

- Each item in the checks list says the problem in a notation designer's
  words and links to what fixes it: **Show the rule** opens Advanced at
  that rule, **Select the notehead** opens the notehead panel for the
  noteheads concerned, and the other links open the step at the control.
- The Export button's tooltip lists blocking errors in the same words.
- The messages the validation produces, and what blocks export, are
  unchanged. A message with no designer wording yet shows as before, with
  no link.

### The clef and the key signature reach LilyPond

- The export now carries the clef and the key signature (LY export spec
  1.3.7, §5.5 and §5.6), so the engraving draws what the preview draws.
- **Every export changes.** A config with no clef shown, the default
  included, writes `cnb:clef-style 'none`. Before, every export engraved
  the engine's dozenal clef, which the preview never drew; a score that
  wants it back sets `cnb:clef-style 'dozenal` after `\include`. A config
  whose key signature is off writes `cnb:keysig-style 'none`, so it no
  longer engraves one from the score's `\key`. The five pinned export
  baselines (default, Kite 4-369, 45deg-369, sized, Twinline) were
  regenerated for this, and nothing else in them changed.
- A glyph clef is registered with `cnb:register-clef!` and shown by name,
  with its top edge where the preview puts it, on a pitch axis too. A text
  clef is written as a label in its font, colour and bold weight, at its
  height. The engine places a text clef at a height of its own, not at its
  anchor. A shown clef's padding is exported as its gutter, on the right
  only.
- With the signature on, the bar's colour, thickness and extent are
  exported, and a bar that is off is written at zero thickness. On a linear
  staff an explicit tonic octave is exported as it is: an engine render
  measured no octave offset.

### The configurator online

- The app is published at <https://configurator.darndestdabbler.org/>,
  deployed by GitHub Pages from each release tag, so the live site is
  always a release. No install and no local server are needed.

### A page that says why it is blank

- Opened from disk (`file://`), the browser blocks the app's modules and the
  panels stay empty. The page now shows a notice at the top saying it must
  be served over HTTP. The notice links to the live site and gives the two
  local commands (`npx serve .` or `python -m http.server 8000`, then open
  `/cnb/index.html`).
- A served page no longer logs a 404 for `/favicon.ico`.

### A second reference notation, 45deg-369

- 45deg-369 is checked in beside Kite 4-369 as the gentler reference
  alternative. It uses the same 3-6-9 staff, with 4-semitone ellipses tilted
  45°, and stems that attach at the edge of the hole so they never cross it.
  The fixture is the notehead SVG, the config, its pinned export and a
  "Joy to the World" score that tests engrave through the engine (1.2.0 or
  later).
- `cnb/fixtures/export-config.mjs <config.json> [out.ly]` exports any
  config headlessly. `export-kite-4-369.mjs` still works and now calls it.

## 1.0.1

**Regenerate your 1.0.0 exports.** A `.ly` file exported by 1.0.0 from a
config with toolkit shapes (pre-baked `data-lilypond-*` paths) or with
fallback paths (shapes converted from their SVG `d` path) has mis-scaled
noteheads. The toolkit paths came out too large by a factor of the staff's
semitones per staff space. The fallback paths came out about 100 × that, and
mirrored. Open the config in 1.0.1 and export it again. Configs whose stored
paths had been divided by hand to compensate must store semitone-unit paths
instead (export spec 1.3.2, §4.1b).

### Security: no imported text can become Scheme

- Every value the exporter writes goes through an emitter for its kind:
  comment text, Scheme strings, symbols, numbers, versions and path data.
  A shared config or SVG can no longer put executable Scheme into the `.ly`.
- Validation rejects every value the emitters would reject, so an invalid
  config never reaches export.
- Shape names whose identifiers collide, or come out empty, are a
  validation error. They no longer overwrite each other silently.

### Path data in the units the engine reads

- Toolkit paths and the fallback conversion share one conversion into
  staff-space units (export spec 1.3.2).
- The Kite fixture's shapes are rebuilt by importing its SVGs, and the
  Twinline fixture's paths come from the corrected fallback. The export
  baselines were regenerated from them. Engine-backed tests check that
  every gallery export engraves its noteheads at the size the preview
  draws them.
- The importer reads the toolkit's `data-lilypond-glyph` for clefs, with
  every path. When an SVG carries both modes' attributes, it prefers the
  one matching the import target and warns. It applies a stem rect's
  `transform` before reading anchors.

### Export only what the engine engraves

- The export no longer emits `cnb:stem-thickness`, which the engine does
  not define and which stopped LilyPond. It also stops emitting the staff
  line colour and thickness, which the engine ignored (export spec 1.3.3).
- Staff line colour and thickness, ledger rules, stem thickness, repeat
  counts, the CB-safe toggle and key-scoped notehead rules are marked
  preview-only. The controls say so, the export header lists them, and so
  does README "Known limitations". Validation warns about each key-scoped
  rule by name.
- The header names a palette only when the export carries its colors.

### Fixes

- Editing the staff, even its colour, no longer resets `staff.midpoint`
  or the semitones per staff space of a loaded config. Before this fix it
  shifted a pitch-axis export.
- The staff editor's "derived LilyPond geometry" panel shows the axis
  geometry the export emits.
- The test runner fails a test file that exports no tests, and the
  numeric test helpers fail on NaN.

### Documentation and archive

- The `legacy-monolith-final` tag, which holds the monolithic predecessor,
  is now on the remote.
- The README describes `cnb/assets/` as the gallery example configs.
- The release archive leaves out editor settings, AI-engine instructions
  and the session records (`.gitattributes`).

## 1.0.0 — 2026-11-01

The first release of the modular Configurator, rebuilt from the monolithic
predecessor (kept at git tag `legacy-monolith-final`).

- Rendering modules (config in, DOM out): semitone grid, staff and ledger
  lines, noteheads, stems, octave-chord cards and the card collection,
  custom clefs, key signatures, and the optional pitch axis for compact
  staves.
- The LilyPond exporter, following export spec v1.3.
- Editors for shapes (SVG import), palettes, staff and ledger rules,
  notehead rules, common properties, clefs, key signatures and the pitch
  axis, plus JSON save and load and the preview display.
- The unit suite (`node cnb/tests/run-tests.js`) and the Playwright browser
  UAT (`npm run uat`) in Chromium, Firefox and Edge.
- The Kite 4-369 system, designed through the UI and exported, renders
  through the engine pixel-identical to the engine's golden baseline.
