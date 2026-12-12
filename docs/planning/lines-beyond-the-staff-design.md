# Lines beyond the staff: design

**Session 93, 2026-12-12.** Status: **approved by the operator, 2026-12-12**,
after two review forms and a third consult (§11).
Mock-ups: [`lines-beyond-the-staff-mockups/`](lines-beyond-the-staff-mockups/)
(its `shots/`). The rule's prototype and the tables of §1.5:
[`rule.js`](lines-beyond-the-staff-mockups/rule.js) and
[`tables.mjs`](lines-beyond-the-staff-mockups/tables.mjs) there.
The review: [`lines-beyond-the-staff-review.form.json`](lines-beyond-the-staff-review.form.json)
and [`lines-beyond-the-staff-review-2.form.json`](lines-beyond-the-staff-review-2.form.json),
the operator's completed forms, and the consult between them,
[`lines-beyond-the-staff-consult.md`](lines-beyond-the-staff-consult.md).
The engine's brief: [`ledger-group-lines-brief.md`](ledger-group-lines-brief.md),
completed from this design.

## 0. What is decided, and what this design settles

The reader's side is decided. On a staff whose lines come in groups
repeated by octave (4-369, 3-48, 3-3579), a note beyond the staff takes the
staff's own lines, continued: every line between the staff and the note,
the one it is on, and in a gap the whole next line group (or the next line)
once its head reaches it, or floats touching no line. The lines are drawn
like the staff lines (as thin, in their style) and joined across
neighbouring notes that need them. A notation's own gap ledgers (3-48's C,
3-3579's B and C♯) stay ledgers, beside them. Records: session 91's consult
and decisions ([`ledger-models-consult.md`](ledger-models-consult.md)) as
changed by the second consult and the operator's decisions of 2026-12-12
([`ledger-models-consult-2.md`](ledger-models-consult-2.md)), and the
[pitch point](pitch-point.md).

This design says what a config stores, what the editor offers, what the
preview draws and what the export hands the engine, and closes the four
open points: the **nominal head** the touch test measures (§1), the
**style link** (§3), what the **preview's cards** draw (§4) and the
**export's** settings (§6).

**Settings, not rules (the operator, 2026-12-12).** The reading choices
are a notationist's, and other notationists may choose differently: what
this design gives as the rule's defaults are the operator's rules of thumb
for their own notations, and each choice a reader could make differently is
a setting of the notation (§2), with a small picture in the editor (§5).

**The words** (the operator's, §11): the **core staff** is the lines always
drawn; the **staff extensions** are its lines continued beyond it; a **line
group** is a set of lines at most a staff space apart (4-369's staff has two,
3 6 9 and 15 18 21); **gap ledgers** are the short ledger lines a notation
puts in its gaps (session 91 had called them gap guides).

The first draft's words, which the first review form and the first editor
mock-ups (`shots/editor-*.png`, §8) still show, and the words that replace
them:

| The first draft | Now |
|---|---|
| *Beyond the staff* (in the Staff step) | *Staff extensions* (in step 4) |
| *Outside the staff*: *Continue the staff's line groups* | *Above and below the core staff*: *Staff extensions* |
| *Reveal*, *Show the next lines* | *Show* (`reveal`) |
| *Gap guides* | *Gap ledgers* |
| *Staff* (step 2) | *Core staff* |
| *Ledger lines* (step 4) | *Staff extensions and gap ledgers* |

Coordinates are the Configurator's semitones, **12 the staff's middle**.

## 1. The rule

### 1.1 The continued lines

On a **linear** staff (no pitch axis), with the staff extensions on (§2):

- **The engraved staff** is the pattern over `staff.midpoint ± 12`, as the
  export writes it (LY spec §5.1a). A note on or within its outer lines
  takes **no continued line**: only its gap ledgers.
- **The continued lines** (the staff extensions) are the pattern's lines
  beyond the outer lines, in every octave. They fall in **line groups**: a
  line group is a run of lines at most a staff space
  (`staff.semitonesPerStaffSpace`) apart, and a **gap** is any wider space
  between two lines.
- A note beyond the staff takes **every continued line between the staff
  and it, and the one it is on**. A note between two lines of a group takes
  **the next one beyond it** too, as a note in a staff space sits between
  two lines.
- A note **in a gap** takes more when it **triggers** (§1.3): under
  *Show* **a whole line group at a time** (rule D, the default) the whole
  next group; under **one line at a time** (rule B) the next line only.
- Under *whole group* **a group drawn at all is drawn whole**: a note on or
  past a group's first line takes all of it.

### 1.2 The nominal head

The touch test measures the head **as the notation defines it**, not a
drawn glyph, so that a sized, cue or oddly shaped notehead cannot move a
reader's landmarks (Sol, the second consult, question 3).

**One extent for a notation** (the operator's decision), as `CNBStaff.symbolSpace`
takes one figure. For each of the twelve pitch classes, the crotchet
notehead resolved with no key (`CNBConfig.resolveNotehead(config, pc,
"crotchet", null)`) gives a **nominal box**: its height (`heightSemis`,
else the shape's `semitoneHeight`) centred on the shape's origin, moved by
the shape's reference point as the head is drawn (its
[pitch point](pitch-point.md), `CNBNotehead.referenceShift`, LY spec
§4.1e). Its width is not used. The notation's nominal head is the **mean**
of the twelve boxes' bottoms and the mean of their tops, about the pitch.

- Kite 4-369 (kite-up and kite-down, 4 semitones, no reference) and
  Oval-4-369 (4 semitones): **−2 to 2**.
- Oval-3-3579 and Oval-3-48 (3 semitones, the reference half a semitone
  above the centre, so the pitch is two-thirds of the way up the head):
  **−2 to 1**.

Why one extent, and not each head's own: two noteheads that differ by pitch
class (Kite's kite-up and kite-down) would otherwise give neighbouring
pitches different landmarks, and a sized head on one pitch class would move
where a group appears. One figure keeps the rule a property of the
notation. Durations do not enter (a minim's or a semibreve's head, or a
repeated group, is the same pitch's), nor do keys.

### 1.3 The trigger

A note in the gap beyond its **last line** (the last continued line it
takes, or the staff's outer line when it takes none) brings in the next
line group (or line) when **either** holds:

- **It reaches it.** The nominal head's far edge touches the next line or
  passes it. Always.
- **It floats**, under the setting *floating* `"next-group"` (the
  default): its nominal head **touches no line**: not the last line, and,
  under the setting *gapLedgersHold* (on by default, §1.4), none of the gap
  ledgers in its gap. Under `"wait"` a floating note takes nothing more
  until it reaches the next line, as C at 12 floats in 4-369's own middle
  gap and takes nothing.

A head **touches** a line when the line is within its extent, or within
half a staff line (0.05 staff spaces) of its edge, so a head whose edge is
on the line touches it. The positions are whole semitones, so the
tolerance only settles a head whose edge is exactly on a line; it is no
setting (both consultants: the question is which notes a reader can tell
apart, not a distance).

The ovals' pitch point makes them float one semitone sooner below the staff
than above it, which both consultants call correct geometry: on Oval-4-369
and Kite 4-369 (heads −2 to 2) a note floats at 24 above and at 0 below; on
3-semitone ovals (−2 to 1) at 24 above and at 1 below, unless a gap ledger
holds it.

**Why these defaults.** Sol and Argon disagreed on 4-369's C at 0 and 24,
which floats touching no line: Sol would have it take nothing, as C at 12;
Argon the next group, because below the staff the gap is open on one side.
The operator: "When the note is floating, I would say that by default you
show the next group; however, it should be a setting. If Sol and Argon
disagree, clearly there's enough ambiguity for a setting." Both consultants
had a gap ledger the head touches hold the note by default, as the
operator had doubted in the first review that a note touching an inner line
should bring in the next group at all: a note touching a gap ledger is not
floating.

The first draft's second test, *at least as near the next line*, is gone.
Where no gap ledger holds a note it changes nothing in the four reference
notations (a note that near the next line already floats); where one does,
it would undo the hold: Oval-3-48's C at 0 is as near −4 as 4. (`rule.js`
keeps the first trigger as `"float-or-nearer"`, to compare.)

### 1.4 Gap ledgers

A note's **gap ledgers** are the ledgers its notation's own rules give it
(`ledgers.templates`, `proximityRule`), as the preview draws them today
(`CNBLedgerSet.ledgersFor`), in every octave. Turning the staff extensions
on or off does not change them, and a gap ledger at a height that is also a
continued line is drawn once, as the continued line.

They enter the trigger only through *gapLedgersHold*: a gap ledger in the
gap the note is in, which the note's head touches, holds the note, and the
next group waits until the head reaches it. Off, gap ledgers do not count,
and a note brings in the next group once it leaves the last line, its gap
ledger beside it. So, on Oval-3-48, under the default B, C, C♯ and D (−1 to
2) take only their C ledger at 0, and the group below comes in from A♯ at
−2; with *gapLedgersHold* off they take −8 −4 beside it, as session 91's
example had B at −1 take its C ledger and the line at −4.

### 1.5 The tables

What the rule gives the four reference notations under the default
settings (floating notes bring in the next group, gap ledgers hold), from
their fixtures, from two octaves below the cards' range (−24) to two above
(48); lines in semitones, highest first, as on the staff. The tables are printed by
`tables.mjs`, which also holds the rule to the second consult's Kite values,
and its `--check` holds this document to them.

<!-- tables.mjs: begin -->

#### Kite 4-369

Staff lines 3 6 9 15 18 21; 3 semitones a staff space; nominal head −2 to 2 semitones about its pitch.

| Notes (semitones) | D, the whole group | B, line by line | Gap ledgers |
|---|---|---|---|
| 48 C | 27 30 33 39 42 45 51 54 57 | 27 30 33 39 42 45 51 | — |
| 43–47 G–B | 27 30 33 39 42 45 | 27 30 33 39 42 45 | — |
| 40–42 E–F♯ | 27 30 33 39 42 45 | 27 30 33 39 42 | — |
| 36–39 C–D♯ | 27 30 33 39 42 45 | 27 30 33 39 | — |
| 31–35 G–B | 27 30 33 | 27 30 33 | — |
| 28–30 E–F♯ | 27 30 33 | 27 30 | — |
| 24–27 C–D♯ | 27 30 33 | 27 | — |
| 22–23 A♯–B | — | — | — |
| *the staff, 3–21* | | | |
| 1–2 C♯–D | — | — | — |
| −3–0 A–C | −9 −6 −3 | −3 | — |
| −6–−4 F♯–G♯ | −9 −6 −3 | −6 −3 | — |
| −11–−7 C♯–F | −9 −6 −3 | −9 −6 −3 | — |
| −15–−12 A–C | −21 −18 −15 −9 −6 −3 | −15 −9 −6 −3 | — |
| −18–−16 F♯–G♯ | −21 −18 −15 −9 −6 −3 | −18 −15 −9 −6 −3 | — |
| −23–−19 C♯–F | −21 −18 −15 −9 −6 −3 | −21 −18 −15 −9 −6 −3 | — |
| −24 C | −33 −30 −27 −21 −18 −15 −9 −6 −3 | −27 −21 −18 −15 −9 −6 −3 | — |

#### Oval-4-369

Staff lines 3 6 9 15 18 21; 3 semitones a staff space; nominal head −2 to 2 semitones about its pitch.

| Notes (semitones) | D, the whole group | B, line by line | Gap ledgers |
|---|---|---|---|
| 48 C | 27 30 33 39 42 45 51 54 57 | 27 30 33 39 42 45 51 | — |
| 43–47 G–B | 27 30 33 39 42 45 | 27 30 33 39 42 45 | — |
| 40–42 E–F♯ | 27 30 33 39 42 45 | 27 30 33 39 42 | — |
| 36–39 C–D♯ | 27 30 33 39 42 45 | 27 30 33 39 | — |
| 31–35 G–B | 27 30 33 | 27 30 33 | — |
| 28–30 E–F♯ | 27 30 33 | 27 30 | — |
| 24–27 C–D♯ | 27 30 33 | 27 | — |
| 22–23 A♯–B | — | — | — |
| *the staff, 3–21* | | | |
| 1–2 C♯–D | — | — | — |
| −3–0 A–C | −9 −6 −3 | −3 | — |
| −6–−4 F♯–G♯ | −9 −6 −3 | −6 −3 | — |
| −11–−7 C♯–F | −9 −6 −3 | −9 −6 −3 | — |
| −15–−12 A–C | −21 −18 −15 −9 −6 −3 | −15 −9 −6 −3 | — |
| −18–−16 F♯–G♯ | −21 −18 −15 −9 −6 −3 | −18 −15 −9 −6 −3 | — |
| −23–−19 C♯–F | −21 −18 −15 −9 −6 −3 | −21 −18 −15 −9 −6 −3 | — |
| −24 C | −33 −30 −27 −21 −18 −15 −9 −6 −3 | −27 −21 −18 −15 −9 −6 −3 | — |

#### Oval-3-3579

Staff lines 3 5 7 9 15 17 19 21; 2 semitones a staff space; nominal head −2 to 1 semitones about its pitch.

| Notes (semitones) | D, the whole group | B, line by line | Gap ledgers |
|---|---|---|---|
| 48 C | 27 29 31 33 39 41 43 45 | 27 29 31 33 39 41 43 45 | 47 |
| 44–47 G♯–B | 27 29 31 33 39 41 43 45 | 27 29 31 33 39 41 43 45 | — |
| 42–43 F♯–G | 27 29 31 33 39 41 43 45 | 27 29 31 33 39 41 43 | — |
| 40–41 E–F | 27 29 31 33 39 41 43 45 | 27 29 31 33 39 41 | — |
| 38–39 D–D♯ | 27 29 31 33 39 41 43 45 | 27 29 31 33 39 | — |
| 37 C♯ | 27 29 31 33 | 27 29 31 33 | 37 |
| 36 C | 27 29 31 33 | 27 29 31 33 | 35 |
| 32–35 G♯–B | 27 29 31 33 | 27 29 31 33 | — |
| 30–31 F♯–G | 27 29 31 33 | 27 29 31 | — |
| 28–29 E–F | 27 29 31 33 | 27 29 | — |
| 26–27 D–D♯ | 27 29 31 33 | 27 | — |
| 25 C♯ | — | — | 25 |
| 24 C | — | — | 23 |
| 22–23 A♯–B | — | — | — |
| *the staff, 3–21* | | | |
| 2 D | — | — | — |
| 1 C♯ | — | — | 1 |
| 0 C | — | — | −1 |
| −3–−1 A–B | −9 −7 −5 −3 | −3 | — |
| −5–−4 G–G♯ | −9 −7 −5 −3 | −5 −3 | — |
| −7–−6 F–F♯ | −9 −7 −5 −3 | −7 −5 −3 | — |
| −10–−8 D–E | −9 −7 −5 −3 | −9 −7 −5 −3 | — |
| −11 C♯ | −9 −7 −5 −3 | −9 −7 −5 −3 | −11 |
| −12 C | −9 −7 −5 −3 | −9 −7 −5 −3 | −13 |
| −15–−13 A–B | −21 −19 −17 −15 −9 −7 −5 −3 | −15 −9 −7 −5 −3 | — |
| −17–−16 G–G♯ | −21 −19 −17 −15 −9 −7 −5 −3 | −17 −15 −9 −7 −5 −3 | — |
| −19–−18 F–F♯ | −21 −19 −17 −15 −9 −7 −5 −3 | −19 −17 −15 −9 −7 −5 −3 | — |
| −22–−20 D–E | −21 −19 −17 −15 −9 −7 −5 −3 | −21 −19 −17 −15 −9 −7 −5 −3 | — |
| −23 C♯ | −21 −19 −17 −15 −9 −7 −5 −3 | −21 −19 −17 −15 −9 −7 −5 −3 | −23 |
| −24 C | −21 −19 −17 −15 −9 −7 −5 −3 | −21 −19 −17 −15 −9 −7 −5 −3 | −25 |

#### Oval-3-48

Staff lines 4 8 16 20; 4 semitones a staff space; nominal head −2 to 1 semitones about its pitch.

| Notes (semitones) | D, the whole group | B, line by line | Gap ledgers |
|---|---|---|---|
| 47–48 B–C | 28 32 40 44 | 28 32 40 44 | 48 |
| 41–46 F–A♯ | 28 32 40 44 | 28 32 40 44 | — |
| 39–40 D♯–E | 28 32 40 44 | 28 32 40 | — |
| 35–38 B–D | 28 32 | 28 32 | 36 |
| 29–34 F–A♯ | 28 32 | 28 32 | — |
| 27–28 D♯–E | 28 32 | 28 | — |
| 23–26 B–D | — | — | 24 |
| 21–22 A–A♯ | — | — | — |
| *the staff, 4–20* | | | |
| 3 D♯ | — | — | — |
| −1–2 B–D | — | — | 0 |
| −4–−2 G♯–A♯ | −8 −4 | −4 | — |
| −9–−5 D♯–G | −8 −4 | −8 −4 | — |
| −13–−10 B–D | −8 −4 | −8 −4 | −12 |
| −16–−14 G♯–A♯ | −20 −16 −8 −4 | −16 −8 −4 | — |
| −21–−17 D♯–G | −20 −16 −8 −4 | −20 −16 −8 −4 | — |
| −24–−22 C–D | −20 −16 −8 −4 | −20 −16 −8 −4 | −24 |

<!-- tables.mjs: end -->

Reading them:

- **Kite 4-369 and Oval-4-369 give the same lines**: both heads are 4
  semitones tall and centred. Under D, 24–35 take 27 30 33 and 0 to −11
  take −3 −6 −9, as the second consult's mock-up drew; 22–23 and 1–2 take
  nothing. Under *floating* `"wait"`, C at 0 and 24 take nothing; nothing
  else changes.
- **Oval-3-3579's C and C♯ (0, 1, 24, 25) take only their gap ledgers**,
  held by them; the group below comes in from B at −1 and the group above
  from D at 26. With *gapLedgersHold* off they take the group.
- **Oval-3-48's B, C, C♯ and D (−1 to 2, and 23 to 26) take only their C
  ledger**; the group comes in from A♯ at −2 and D♯ at 27. With
  *gapLedgersHold* off they take −8 −4 under D and −4 under B, beside it.
- **Today**, for comparison: Kite 4-369 and Oval-4-369 export session 90's
  rule (C at 0 and 24 nothing, B to A at −1 to −3 the line −3); Oval-3-3579
  and Oval-3-48 export LilyPond's ledger every staff space beyond the cards'
  pitches. The mock-ups draw today's beside D and B.

### 1.6 Under a pitch axis

Not applied, as today: a config with a pitch axis keeps LilyPond's ledgers
beyond the staff, and validation warns if it turns the staff extensions
on. Every axis config, Twinline among them, is unchanged.

## 2. The schema

Five optional fields of `ledgers`, beside `templates` and `proximityRule`:

```javascript
ledgers: {
  templates: [ … ],            // the gap ledgers (§5)
  proximityRule: true,

  // Above and below the core staff. "ledgers" (the default, and what a
  // config without the field means): ordinary ledger lines, LilyPond's every
  // staff space beyond the cards' pitches. "octave-pattern": the staff
  // extensions, the staff's lines continued (§1).
  beyondStaff: "octave-pattern",

  // The rest are read only with the staff extensions on.

  // Show: "group" (the default), a whole line group at a time; "line", one
  // line at a time.
  reveal: "group",

  // A note floating in a gap, its notehead touching no line: "next-group"
  // (the default) brings in the next line group (or line); "wait" waits
  // until the notehead reaches it (§1.3).
  floating: "next-group",

  // A gap ledger the notehead touches: true (the default) holds the note, so
  // it is not floating; false, gap ledgers do not count (§1.4).
  gapLedgersHold: true,

  // Line style: "staff" (the default), like the staff lines (§3);
  // "ledgers", like ledger lines; or custom, an object
  // { thickness, color, length, join }.
  lineStyle: "staff"
  // lineStyle: { thickness: 0.1, color: "#000000", length: 2, join: true }
}
```

- **Custom.** `thickness` in staff spaces (a staff line is 0.1, a ledger
  0.2), `color` a `#RRGGBB` hex, `length` an isolated line's length in
  notehead widths (half a notehead width on each side is 2; a ledger is
  1.5), `join` whether neighbouring notes' lines join (§6.3). Choosing
  *Custom…* in the editor seeds it from the style it leaves (like the staff
  lines: 0.1, `#000000`, 2, `true`).
- **Validation (errors)**: `beyondStaff` is `"ledgers"` or
  `"octave-pattern"`; `reveal` is `"group"` or `"line"`; `floating` is
  `"next-group"` or `"wait"`; `gapLedgersHold` is a boolean; `lineStyle`
  is `"staff"`, `"ledgers"` or an object whose four fields are present,
  with `thickness` and `length` finite numbers above 0, `color` a
  `#RRGGBB` hex and `join` a boolean. Each error names the field and the
  value.
- **Validation (warnings)**: `"octave-pattern"` under a pitch axis (not
  applied, §1.6); a custom `thickness` outside 0.05–0.5 staff spaces or a
  `length` outside 1–4 notehead widths (allowed, unlikely to look right);
  `reveal`, `floating`, `gapLedgersHold` or `lineStyle` set while
  `beyondStaff` is not `"octave-pattern"` (kept and not read).
- **`"octave-groups"` is replaced outright**: no migration and no alias (no
  release carried it; operator's decision 7, 2026-12-12). A config that
  says it fails validation, naming the value. The Kite 4-369 and Oval-4-369
  fixtures, which set it, set `"octave-pattern"`, and Oval-3-3579 and
  Oval-3-48 set it too, all with the defaults of the other four fields.
- **A config without the fields** draws and exports exactly as it does
  now: `createDefault()` does not gain them, and every gallery file and the
  default, sized and Twinline baselines stay byte for byte.
- `CNBConfigIO` needs no `REPLACE_PATHS` entry: `lineStyle`'s object is
  fixed-shape.
- **Rules, not settings** (the operator, second review): the nominal head
  is one extent for the notation (§1.2); a key signature's marks keep their
  lines as ledgers (§6.1); gap ledgers are drawn as ledgers.

## 3. The style link: what *like the staff lines* copies

**A continued line copies the staff line it repeats**: the line at 27 on
4-369 repeats the staff line at 15, and the line at −6 repeats the one at
6, an octave away (any number of octaves). It copies that line's **ink**:

| Property | Like the staff lines | Like ledgers | Custom |
|---|---|---|---|
| Thickness | the staff line's (0.1 staff spaces today) | a ledger's, 0.2 | its own |
| Colour | the staff line's (black today) | a ledger's (black) | its own |
| Dash | the staff line's, once staff lines can have one (solid today) | solid | solid |
| Ends | square, as a staff line's | rounded, as a ledger's | square |
| Joined across neighbouring notes | yes | no: each note its own | its own (`join`) |
| An isolated line's length | 2 notehead widths | 1.5 notehead widths | its own (`length`) |

- **Linked, live**: thickness, colour and dash, the three a staff line has.
  If the staff lines change (a staff's `\magnifyStaff` or
  `StaffSymbol.thickness` in a score; per-line styles in a later
  Configurator), the continued lines follow, each from the line it repeats.
- **Fixed by the choice**: joining and an isolated line's length. A staff
  line has no length to copy (Sol's point), so *like the staff lines* fixes
  half a notehead width beyond the head on each side, session 91's 2
  widths.
- **The dash.** Staff lines are all solid today. A configurable dash
  pattern for staff lines (Muto's 2-06: a solid line at 0, a dashed or
  dotted one at 6) is **not part of 1.3.0**: it stays under "After 1.1.0"
  in the session plan. When it comes, the continued line repeating a dashed
  staff line is dashed (operator's decision 4), with nothing more to
  decide.
- **Like ledgers** is exactly LilyPond's ledger, the engine's own: the
  octave pattern's lines drawn as session 90 draws them, by the new rule.

## 4. The preview

### 4.1 The cards

A card is one octave chord, one note column, so the cards draw **which
lines** a note takes and **their style**, never their joining:

- With the staff extensions on each card's note takes the lines of §1 for
  its pitch: its continued lines in the chosen style and its gap ledgers as
  ledgers. With them off the cards draw what they draw now.
- **Under the whole-group rule a card at the staff's edge may take a
  group**: Kite 4-369's C at 0 takes −3 −6 −9 and its C at 24 takes 27 30
  33 (under *floating* `"next-group"`). The card
  rows' grid grows to hold every line a card draws
  (`CNBCollection.gridRange`, as it grows for a breve's tie), so the rows
  are taller under D than under B or today. The mock-ups
  (`shots/cards-*.png`) draw the four notations' cards under D and B beside
  today's.
- **Style**: like the staff lines, 0.1 staff spaces thick and 2 notehead
  widths long (the head's or the repeated group's), square ends; like
  ledgers, as the cards draw ledgers now (0.2, 1.5 widths, rounded);
  custom, its thickness, colour and length.
- **Joining shows only in the engraving.** The cards say so in step 4
  (§5), which shows it.

### 4.2 A short passage beyond the staff, in step 4

**Approved by the operator**: since the cards cannot show joining, step 4's
*Staff extensions* options (§5.2) come with a small strip, drawn with the
preview's own modules at the canvas's size: a rising run from the staff's
top line through the next group and a falling run below the bottom line,
eighths in pairs, with the continued lines in the chosen reveal and style,
joined as the engraving joins them. It is a picture, not an editor: no
clicks, no example data of the designer's. It is shown only while the staff
extensions are on. The first editor mock-ups draw it, in the Staff step
where the first draft put it (`shots/editor-staff-*.png`).

## 5. The editor: the steps and the words

The operator's decisions of the second review: the **core staff** in step
2, and everything beyond and between it in **step 4**, together, since the
gap ledgers and the staff extensions interact (Sol and Argon both); and
each choice whose meaning words cannot carry shown as a **small picture**,
always visible, the chosen one outlined (Argon's), drawn with the preview's
own modules. `final.html` draws both steps so, at 1440 and 1280 px
(`shots/final-*-<w>.png`, §8): step 2 on Kite 4-369, and step 4 on Kite
4-369 and on Oval-3-48.

### 5.1 Step 2, *Core staff*

The Staff step is renamed **Core staff** in the sidebar and the step bar
(its subtitle: "The lines always drawn"), and holds the staff's pattern, as
now. Nothing about the lines beyond the staff is set there.

### 5.2 Step 4, *Staff extensions and gap ledgers*

The Ledger lines step becomes **Staff extensions and gap ledgers** ("The
lines a note takes where the core staff has none: in its gaps, and beyond
it"), in two sections, the gap ledgers first, since the second's settings
depend on them:

**Gap ledgers.** The step's *Automatic* / *My own rules* choice becomes
**Gap ledgers**: *None* · *Regular spacing* · *Custom…*. Same rules, new
words. "Short ledger lines in the gaps between the staff's line groups, in
every octave, to help read a note there."

| Gap ledgers | What it is | Today |
|---|---|---|
| None | no ledger templates | *My own rules* with none (Kite 4-369, Oval-4-369) |
| Regular spacing | the Automatic templates for the pattern | *Automatic* |
| Custom… | the template rows, as now | *My own rules* (Oval-3-48's C, Oval-3-3579's B and C♯) |

**Staff extensions.**

- **Above and below the core staff**: *Ordinary ledger lines* · *Staff
  extensions*. Hint for the second: "Notes take the staff's own lines, in
  their line groups, as if the staff went on." Under *Ordinary ledger
  lines* the step says, as now, that beyond the cards' pitches the
  engraving takes LilyPond's ledger lines.
- Shown with the staff extensions on, each a row of picture cards (§5.3):
  - **Show**: *A whole line group at a time* (the default) · *One line at a
    time* (`reveal`).
  - **A note floating in the gap, its notehead touching no line**: *brings
    in the next line group* (the default) · *waits until it reaches the next
    group* (`floating`). Hint: "Inside the staff, C at 12 floats the same
    way" (on a notation where one does).
  - **A gap ledger the notehead touches**: *holds the note: the next group
    waits* (the default) · *does not count* (`gapLedgersHold`). Shown only
    when the notation has gap ledgers.
  - **Line style**: *Like the staff lines* (the default; "thin, and joined
    across neighbouring notes"; "Follows the staff lines' thickness and
    colour") · *Like ledger lines* ("short, one for each note") ·
    *Custom…*, which opens **Thickness** (staff spaces), **Colour**,
    **Length of a line on its own** (notehead widths) and **Join
    neighbouring notes**.
  - The strip of §4.2.
- Under a pitch axis the section shows *Ordinary ledger lines* only, with
  a line saying why.

### 5.3 The pictures

Each picture card draws a few notes of the notation being edited, at a
small size, with the choice applied (`rule.js`'s options, the build's
`CNBLedgerSet`), its label above and the chosen one outlined; a click
chooses. The notes are those the choice changes: for *Show*, three notes
down through the next groups; for *floating*, the five notes beyond the
staff's edge through its first floating note; for *gapLedgersHold*, the
notes about the gap ledger nearest the staff. Where a choice changes no
note of the notation (no floating note, say), its two pictures are alike
and a line says so. The *Line style* choice stays a segmented control: the
strip draws it.

## 6. The export

### 6.1 Two tables

Today the export writes one table, `cnb:ledgers-by-semitone`, and each
head takes its entry as LilyPond ledgers. With the octave pattern continued
**like ledgers**, nothing more is needed: the table holds each pitch's
continued lines and gap ledgers together, over the piano's range (engine
semitones −39 to 48) as session 90 writes it, and **engine 1.10.0 engraves
it**. Only the rule that fills it changes.

**Like the staff lines, or custom**, the export splits a pitch's lines in
two, over the same range:

- **`cnb:ledgers-by-semitone`** keeps the **gap ledgers** only. LilyPond
  draws them as ledgers, as now; an empty entry still turns its ledgers off,
  so LilyPond's own rule adds nothing beyond the staff.
- **`cnb:continued-lines-by-semitone`** holds the **continued lines**, the
  engine draws them, in LilyPond staff positions (half staff spaces from the
  middle line), keyed by engine semitone as the ledgers' table is.

Because the continued lines are not in the ledgers' table, LilyPond never
draws them: no suppression is needed. A key signature's mark beyond the
staff (the mark table, LY spec §5.6a) takes its semitone's continued lines
as ledgers, in its entry of `cnb:ledgers-by-semitone`: a signature is not a
run of note columns, and its ledgers stay as the canvas draws them.

### 6.2 The settings

```lilypond
%% Lines beyond the staff: the staff's line groups continued
#(set! cnb:continued-lines-by-semitone
   '(… (0 . (-14 -12 -10)) (1 . ()) …
     (24 . (10 12 14)) …))                  ; Kite 4-369, reveal "group"
#(set! cnb:continued-line-thickness 0.15)   ; custom only; #f = the staff line's
#(set! cnb:continued-line-color "#1a1a1a")  ; custom only; #f = the staff line's
#(set! cnb:continued-line-length 2.5)       ; custom only; notehead widths, 2
#(set! cnb:continued-line-join #f)          ; custom only; #t
```

| Variable | Engine default | Written |
|---|---|---|
| `cnb:continued-lines-by-semitone` | `'()` | continuing, like the staff lines or custom |
| `cnb:continued-line-thickness` | `#f`, the staff line's | custom |
| `cnb:continued-line-color` | `#f`, the staff line's | custom |
| `cnb:continued-line-length` | `2` | custom, when not 2 |
| `cnb:continued-line-join` | `#t` | custom, when off |

*Like the staff lines* writes the table alone: every style setting is at
the engine's default, the live link to the staff line. With `'()`, an
export that sets none of them engraves byte for byte as engine 1.10.0 does.

### 6.3 What the engine draws

As the brief says (its revision of 2026-12-12, completed from this design):
one line at each height across each run of neighbouring note columns that
take it, from half a head width before the first head to half after the
last; the breaks (where no voice has a note, a note that does not take the
line, clef and key changes, double and final bars, system breaks) and the
non-breaks (ordinary bar lines, accidentals, voices); no distance cap; each
line the staff line's thickness, colour and square ends unless set; the
lines' vertical extent reserved in layout; with `join` off, each column's
own line, of the isolated length, shortened where neighbours would touch.
Drawn by replacing the `LedgerLineSpanner` stencil.

**The engine release: 1.11.0**, a minor version after 1.10.0. The
Configurator's export of *like the staff lines* and *custom* needs it (on
an earlier engine the variables are unbound and LilyPond stops); *like
ledgers* and *Ordinary ledger lines* need only 1.10.0.

### 6.4 What changes in the export

- Kite 4-369, Oval-4-369, Oval-3-3579 and Oval-3-48 export the new rule
  like the staff lines: their baselines change (the two tables), and their
  exports need engine 1.11.0. The LY spec gains §5.7's continued lines.
- Every other config, the default, sized and Twinline baselines and every
  gallery file, exports byte for byte as now.

## 7. The Trainer

The Chromatic Notation Trainer draws its own engraving from a pack's config
and pins what it draws against the Configurator's fixtures (session 89's
commit `148d81c`). For the lines beyond the staff:

- **A fixture of the per-pitch lines**:
  `cnb/fixtures/lines-beyond-the-staff.json`, written by the build session
  from `CNBLedgerSet` and pinned by its test: for each of Kite 4-369,
  Oval-4-369, Oval-3-3579 and Oval-3-48, its nominal head, and for each
  combination of `reveal`, `floating` and `gapLedgersHold` and each
  semitone from −39 to 48, the continued lines and the gap ledgers, in
  semitones. The Trainer pins its
  own drawing to it instead of deriving the rule again, and a change of the
  rule shows in the fixture's diff.
- **What the Trainer reads from a pack's config**: `ledgers.beyondStaff`,
  `ledgers.reveal`, `ledgers.floating`, `ledgers.gapLedgersHold` and
  `ledgers.lineStyle` (the style, with a custom
  object's thickness, colour, length and join), beside the staff's pattern
  and the templates it reads today. Joining and the breaks (§6.3) are the
  Trainer's to draw in its own engraving, as the engine draws them.
- The four reference fixtures set `"octave-pattern"` with the defaults, so a
  pack built from the 1.3.0 release draws whole groups, joined, like the
  staff lines.

## 8. The mock-ups

In [`lines-beyond-the-staff-mockups/`](lines-beyond-the-staff-mockups/),
drawn with the app's own modules and `rule.js`, shot by `screenshot.mjs`:

- `shots/editor-staff-1440.png`, `editor-staff-1280.png`: the first draft's Staff step
  with *Beyond the staff* and its strip (§4.2);
- `shots/editor-ledgers-1440.png`, `editor-ledgers-1280.png`: the first draft's Ledger
  lines step with its gap ledgers;
- `shots/cards-<notation>.png`: each reference notation's cards, 0–24,
  today, under D and under B;
- `shots/music-<notation>.png`: the sweep and the two melodies of the
  Trainer's mock-up, in the three line styles: like the staff lines
  (joined), like ledgers, and thin and separate (custom, `join` off).
- `decisions.html` and its `shots/decision-*.png`, the review's pictures:
  the first review's (`decision-guides`, `-head`, `-float`, `-strip`,
  `-keysig`, `-references`, drawn with the first draft's trigger), and the
  second's: `decision-trigger.png` (when the next group comes in, on Kite
  4-369, Oval-3-48 and Oval-3-3579) and `decision-steps.png` (step 4 as
  §5.2 gives it).
- `final.html` and its `shots/final-*-<w>.png`, the steps as §5 gives
  them, each at the page's width and shot at 1440 and 1280 px (the 1280
  shots with Line style's *Custom…* open, its four controls and the strip
  drawn thin and not joined):
  - `final-core-<w>.png`: step 2, *Core staff* (§5.1), on Kite 4-369;
  - `final-extensions-kite-4-369-<w>.png`: step 4, *Staff extensions and
    gap ledgers* (§5.2), on a notation with no gap ledgers: *None*, and no
    gap-ledger choice;
  - `final-extensions-oval-3-48-<w>.png`: the same step on Oval-3-48, its
    gap ledger at C in the *Custom…* rows, with the gap-ledger choice; its
    floating pictures are alike, and the line under them says so (§5.3).
- The editor and card mock-ups draw the defaults; the first editor mock-ups
  keep the first draft's words and steps, and the `final-*` shots supersede
  them and `decision-steps.png` (the second review's picture, at 1440 px
  only).

## 9. The build, toward 1.3.0

Numbered in the session plan (sessions 94–98):

1. **The engine's session and release 1.11.0**, in the engine repository,
   from the completed brief.
2. **The rule and the schema** (session 94): `CNBLedgerSet` takes the rule,
   its settings and the nominal head in place of `octaveGroupLedgers`;
   validation takes the five fields; the four reference fixtures set them;
   the cards draw the lines in their style and the grid grows; the Trainer's
   fixture is written and pinned.
3. **The editor** (session 95): step 2 *Core staff*; step 4 *Staff
   extensions and gap ledgers* with its picture cards and strip; the
   walk-through and the tutorial where they show those steps.
4. **The export and the round trip** (session 96, waits for engine 1.11.0):
   the two tables and the style settings; the LY spec and the architecture
   plan; an engine round trip holding every note from −39 to 48 on the four
   notations, chords and runs, the style and the joined runs to the
   preview, across magnification.
5. **The changelog and version 1.3.0** (session 97), then **the release**
   (session 98, `release: 1.3.0`).

## 10. What the operator was asked

The first draft put eight points to the operator (the first review form);
the answers and the second form's are recorded in §11.

1. Whether gap ledgers enter the trigger (§1.4).
2. One nominal head for a notation, or each head's own (§1.2).
3. The float test's tolerance (§1.3).
4. The words, and which steps hold the settings (§5).
5. The strip of a short passage (§4.2), or words only.
6. The export's names (§6.2), and that *like ledgers* needs no new engine.
7. A key signature's marks keep their lines as ledgers (§6.1).
8. The four reference notations all take the staff extensions with the
   defaults (§2).

## 11. The operator's decisions

**2026-12-12, the first review** (`lines-beyond-the-staff-review.form.json`,
submitted 14:07 UTC). The operator approved:

- **One nominal head for the notation**, the mean of its twelve crotchet
  heads (point 2), adding a doubt: "I'm not sure that the next-most-outer
  group of lines should show at all when the notehead touches a more
  internal group of lines."
- **The strip** in the editor (point 5).
- **The export** as proposed (point 6): `cnb:continued-lines-by-semitone`
  and the four `cnb:continued-line-*` settings, engine 1.11.0, *like
  ledgers* on engine 1.10.0.
- **A key signature's marks keep their lines as ledgers** (point 7).
- **The four reference notations take the staff extensions** (point 8):
  "I would argue for the continuous staff lines for each of them."

and asked for more on the rest: whether gap ledgers enter the trigger
"should be configurable … (with links to (or popups of) illustrations)"
(point 1); the tolerance question, answered with the principle that "the
more important consideration is distinguishing notes" (point 3, now in
memory as the operator's way of judging these rules); and words of their
own (Staff Core, Staff Periphery, Run or Staff Group), with the core staff
and the rest split between steps (point 4). "For anything that still has
questions or ambiguity, let's do a consult with Sol and Argon." And: "lots
of these things should be configurations, rather than settled things. My
default rules are really what I regard as rules of thumb for my own
notation guidance. Other notationists may think differently."

**The third consult** (`lines-beyond-the-staff-consult.md`, 2026-12-12):
Sol and Argon on the open points, with the operator's comments verbatim.

**2026-12-12, the second review** (`lines-beyond-the-staff-review-2.form.json`,
submitted 14:33 UTC). The operator decided:

- **A floating note brings in the next group, as a setting** (§1.3,
  `floating`): "When the note is floating, I would say that by default you
  show the next group; however, it should be a setting. If Sol and Argon
  disagree, clearly there's enough ambiguity for a setting." The form's
  three-way choice was not clear, so it is recorded as two settings, the
  one the operator decided and the gap ledgers' below.
- **The words**: *Core staff* ("Core staff is best, but I would be OK with
  Fixed and Variable sections as an alternative"), *Staff extensions*,
  *Line group*, *Gap ledgers* (§0, §5).
- **The steps**: the core staff in step 2, the gap ledgers and the staff
  extensions together in step 4 (§5).
- **The pictures**: each choice a small picture, always shown (§5.3).
- **No further settings**: the nominal head, a key signature's marks and
  gap ledgers drawn as ledgers stay rules (§2).

**The gap ledgers' default** (§1.4, `gapLedgersHold` true) follows from the
operator's word for when the next group comes in, *floating*, a notehead
touching no line, and from their first-review doubt that a note touching an
inner line should bring in the next group; both consultants recommended it.
It is a setting, so a notation can turn it off. It changes session 91's
example: on Oval-3-48 B at −1 now takes its C ledger alone, the line at −4
coming in with A♯ at −2; with the setting off it takes both, as before.
