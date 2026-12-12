# Lines beyond the staff: joined, staff-styled, revealed by group — follow-up consult

**Date:** 2026-12-12 (asked after session 91, recorded in session 92).
**Follows:** [the first consult](ledger-models-consult.md) (2026-12-11,
session 91), its decisions and the engine brief
[`ledger-group-lines-brief.md`](ledger-group-lines-brief.md).
**Subject:** the 4-369, 3-48 and 3-3579 staves, whose lines come in one
group per octave with a wider gap between groups. Session 91 decided that
beyond the staff a note takes **group lines**, as thin as a staff line, and
that neighbouring notes' lines are **never joined** (its decision 3), and it
kept session 90's rule that a note in a gap takes the next group's nearest
line only when it is **strictly nearer** it. Working in the Chromatic
Notation Trainer's chat the next day, the operator looked again, with a
mock-up drawn from the Trainer's own engraving, and asked Sol and Argon
whether the lines should join between neighbouring notes and when the next
group should appear. The operator is not a musician, and wrote:

> "To me, as a non-musician, the continuous, staff-styled ledger lines look
> the cleanest by far and actually draw less attention to themselves. For
> 4-369 configurations, students don't need to understand ledger lines at
> all, just staff lines."

On these staves the lines beyond the staff are meant to be read as the
staff itself, shown where it is needed: a temporary staff is the point, not
the hazard. Session 91's "never joined" rested on one sentence of Sol's, in
its answer on how the engine should draw (*"Do not simply merge every nearby
segment into one long line: that could accidentally create a temporary
staff."*), a caution to engine code rather than a judgement of reading.
Argon had asked for a mock-up of exactly this, and session 91's mock-ups
drew no joined lines, so the joined form was never seen before the
decision.

## Coordinates

This record counts semitones as the Configurator does: **12 is the staff's
middle**, so 4-369's lines are 3 6 9 · 15 18 21 and its octave groups
continue at −3 −6 −9 below and 27 30 33 above. The mock-up, and the brief's
examples for rules B and D, counted from **0 at the staff's middle**
instead: add 12 to compare. The brief mixed the two (its context section
uses the Configurator's numbers); Argon noticed and translated, Sol answered
in general terms. No conclusion depends on the numbers.

## How it was run

One identical brief (reproduced at the end) went to two models, the same as
the first consult's, in one call each, at the same time, with the API keys
from the environment. The script, `consult.mjs`, is kept untracked with the
brief, the replies and the operator's handoff in
`.dabbler/scratch/ledger-models-consult-2/`; it sent Sol's request in the
OpenAI Responses API's background mode and polled it until the reply was
complete.

- **Sol:** `gpt-6.1-sol` (OpenAI, reasoning effort high).
- **Argon:** `gemini-4-argon` (Google).

Both replies are reproduced verbatim below, their headings moved down to sit
under this document's.

## The mock-up

The page the operator saw is kept beside this record, in
[`ledger-models-consult-2/`](ledger-models-consult-2/), with its source and
the script that made its data:

- [`ledger-mockup.html`](ledger-models-consult-2/ledger-mockup.html): **the
  page as the operator saw it**, its data inlined. It opens in a browser
  from this repository as it is (it fetches only its web font, and falls
  back without it).
- [`ledger-mockup.src.html`](ledger-models-consult-2/ledger-mockup.src.html):
  the same page with a `__DATA__` placeholder where the data goes.
- [`gen2.ts`](ledger-models-consult-2/gen2.ts): the script that wrote the
  data, which replaced the placeholder to make the page.

They draw with the **Chromatic Notation Trainer's core** (`loadNotation`,
`phraseScene`, `phraseSceneToSvg`, `quarterNoteScene`, from the Trainer's
`packages/core`, and its bundled packs), not with this repository's
modules. `gen2.ts` does not run from this repository: it reads the
Trainer's source and packs by absolute path. All three are kept unchanged,
as the record of what the operator saw. (The page was also published for
the operator as a private artifact.)

For each of the four reference notations (Kite 4-369, Oval-4-369,
Oval-3-3579, Oval-3-48) the page draws the Trainer's own engraving (heads,
stems, beams, rests and bar lines) of three passages:

- a **chromatic sweep** of every note outside the staff from C3 to C7;
- a **melody above the staff**: eighths climbing from the top line, a rest,
  a leap to C7, a run of sixteenths, a whole note at C7;
- a **melody below the staff**, the same shape downward to C3.

It compares three reveal rules and three line styles, with today's drawing
beside them.

### The reveal rules

All three draw every continued line between the staff and the note and the
one the note is on (session 91's cumulative model). They differ for a note
in a **gap**, between the last line drawn and the next group:

- **B, line by line.** A note in a gap always takes the next continued line
  beyond it, so it sits between two lines as notes in the staff's own
  middle gap do. Kite 4-369 above the staff: 22–26 take 27.
- **B with the float trigger** (Argon's). As B, but the next line is taken
  only once the head **floats** clear of the last line, or the note is **at
  least as close** to the next line as to the last one. A note whose head
  still touches the last line takes nothing more. Kite: 22–23 take nothing,
  24–26 take 27.
- **D, the whole group.** The same trigger, but what is revealed is the
  **whole next group**, and a group once drawn for a note is drawn whole.
  Kite: 22–23 nothing; 24–35 take 27 30 33; 36 takes 27 30 33 39 42 45.
  Below the staff: 2 and 1 nothing; 0 to −11 take −3 −6 −9.

Session 90's rule, built as `ledgers.beyondStaff` `"octave-groups"`, takes
the next line across a gap only when the note is **strictly nearer** it, a
tie revealing nothing (Kite: 0 none; −1 to −3 take −3).

"Floats" uses the head's height **as the notation defines it**, with its
[pitch point](pitch-point.md): Kite's heads are 4 semitones tall and centred
on their pitch, while the 3-semitone ovals put the pitch two-thirds of the
way up the head, so their heads float one semitone sooner below the staff
than above. Both consultants call that asymmetry correct geometry.

### The line styles

- **Ledger-styled**: each head its own ledger, 1.5 head widths, 0.2 staff
  spaces thick (the Trainer's ledgers today).
- **Thin, separate**: a staff line's thickness (0.1), 2 head widths, each
  note its own, shortened where neighbours would touch (session 91's group
  lines; Sol's control, since the first mock-up had changed thickness and
  joining at once).
- **Thin, joined**: a staff line's thickness, one line across neighbouring
  notes that need it, reaching half a head width past the first and last
  heads. It breaks at a rest and at a note that does not need the line, and
  runs on across bar lines. An option adds Sol's distance cap (a break where
  heads are more than 2 head widths apart).

The page also notes how far each rule's lines reach past the farthest
notes, the height each costs.

## Synthesis

They agree on the main points: lift the ban on joining, prefer the whole
group for beginners, and draw the lines by replacing the ledger spanner's
stencil. They differ on rests, distance and names.

| # | Question | Where they agree | Where they differ |
|---|---|---|---|
| 1 | Why not join? | **Lift the ban.** Sol: *"I would revise yesterday's prohibition. A temporary staff is not inherently a defect when the intended reading is 'the octave-pattern staff, extended locally.'"* Argon: on a five-line staff joined ledgers look like the main staff and confuse the register, but here *"a joined 3-line group above a 6-semitone gap cannot be mistaken for the main staff."* For a beginner who knows only staff lines, joining removes the "picket fence" of short line ends. The hazards are layout problems: wide spacing, accidentals, ragged line ends. | Sol asks for a control: the operator's comparison changed thickness and joining at once, so compare thin separate lines with thin joined ones on the same pitches (the mock-up's *Thin, separate* row). |
| 2 | Where a joined line breaks, how far it reaches | Break at a note that does not need the line, at clef and key changes and at system breaks (each system's piece drawn from its first note's head, not from the margin). **No break** at ordinary bar lines, at accidentals (the line passes behind them, as a staff line does) or between voices (requests are merged at the staff). Ends **half a head width** past the first and last heads, so an isolated line keeps session 91's 2 head widths. A line D reveals joins like any other: applying B as a filter would leave holes. | **Rests:** Sol breaks at a column with only rests, and a rest in one voice does not break another voice's line; Argon always breaks at a rest. **Double and final bars:** Sol breaks; Argon does not raise them. **Distance:** Sol starts with a geometric cap of about 2 head widths of clear space, to test; Argon uses none (it would make joining depend on justification), and is unsure only of a whole note across a full bar. |
| 3 | D against the strictly-nearer rule; the float trigger | **D for beginners:** a whole group says which line is which, a lone line does not, and the strictly-nearer rule leaves the most ambiguous note, exactly mid-gap, without a landmark (Sol). Its cost is height, up to a group above the highest note, which matters in tight multi-system scores more than in the Trainer. **Joining and D suit each other:** line by line, a joined scale ends its lines one column at a time (a "staircase", Argon); under D a group's lines start and stop together. **The float trigger is sound**, the ovals' asymmetry included. | Sol: measure the notation's **nominal** head extent, with its pitch offset, not the drawn glyph, so a cue-sized head cannot move a student's landmarks; the midpoint test must trigger on its own, not be blocked by the float test; allow a small tolerance. **B's trigger:** Sol keeps B as defined (always the next line); Argon gives B D's float trigger, so a note still on the last line does not pull in a line 5 semitones away. |
| 4 | The settings | *Gap guides* stays independent: choosing staff-like lines must not restyle a notation's own gap guides (3-48's C). | Sol: "by line groups: yes/no" hides too much; *Outside the staff* (Ordinary ledgers / Continue octave pattern), *Pattern reveal* (Bracket notes — partial groups / Reveal complete groups, optionally Nearest line — strict midpoint), *Continuation appearance* (Staff-like: thin, connected / Ledger-like: separate / Custom…). Argon: *Lines beyond the staff* (Line by line / Whole group at once) and a checkbox **Match staff lines (thin, joined across adjacent notes)**, which unchecked shows thickness, length and *Join adjacent notes*. **The shortcut:** Sol prefers "Use staff-like continuation", since staff lines have no length to copy, and asks that a live link say which properties stay linked (thickness above all); Argon offers the operator's checkbox. |
| 5 | The engine | Joining strengthens session 91's recommendation. `LedgerLineSpanner` is already one staff-level spanner, broken per system before its stencil runs, so a replaced stencil can draw one line across several columns: no spanner per run. | Sol: reserve the lines' vertical extent during layout, not as late ink, and check that the native collector hands over every head the new rules need; a dedicated staff-level grob may prove cleaner. Argon outlines the Scheme stencil callback: the broken spanner's `note-heads`, grouped by `NoteColumn`, each height's contiguous columns merged and drawn with `ly:round-filled-box`. |

## Precedent: Dodeka and Muto

From the operator's own copies, checked in print (2026-12-12). In the first
consult Sol knew no precedent for this rule, and Argon's citations
(Clairnote, Twinline, Klavarskribo) were not checked. These two are.

- **Dodeka.** Rochat, Jacques-Daniel. 2019. *Dodeka: A Musical
  Revolution.* Chexbres, Switzerland: Dodeka Music. ISBN
  978-2-9701275-5-0. (In effect self-published: www.dodekamusic.com,
  Daillard 36, 1071 Chexbres; printed by CPI Books GmbH, Germany.)
  - Continuous, staff-styled lines in place of ledgers where they coincide
    with the next octave group: the music examples on pp. 41, 43 and 84
    (*Für Elise*).
  - "Floaters carry the next ledger": the *Moonlight* Sonata, pp. 86–87,
    the float trigger in print.
  - Joined typically, not always: on p. 86 *Moonlight* leaves a half note's
    lines unjoined, and the same half note appears with ledgers of
    different lengths, which reads as stylistic variation rather than a
    rule.
- **Muto.** *Hanon: The Chromatic Notation.* Exercises by Charles-Louis
  Hanon, in Muto notation; introduction by Wataru Ohkawa (June 2015).
  Tokyo: Houon; © Tokyo Yusyo Inc. n.d. (Cite by title: Hanon wrote the
  exercises, not the notation. Pp. 62–73 are the scales in all keys, his
  No. 39.)
  - Continuous, staff-styled lines beyond the staff: pp. 59, 61, 63–73 and
    78–85.
  - Ledgers inside the staff too, one of Muto's defining features:
    semitones 3, 4, 5, 9, 10 and 11 always take a ledger, the others use
    the staff lines. In the operator's terms Muto is **2-06**: lines at 0
    (solid) and 6 (dashed or dotted). Its in-staff ledgers beside its
    continued lines are why *Gap guides* must stay independent of the
    lines beyond the staff.

## The operator's decisions (2026-12-12)

After the mock-up and the replies, the operator decided:

1. **Line by line uses the float trigger.** A note in a gap takes the next
   line only once its head floats clear of the last line, or it is at least
   as close to the next line: the same trigger as the whole-group rule, and
   Dodeka's "floaters carry the next ledger".
2. **Joined lines break where no voice has a note** (Sol's rule; for one
   melody, at every rest), at a note that does not need the line, at clef
   and key changes, at double and final bars and at system breaks. They run
   on across ordinary bar lines, accidentals and voices.
3. **No distance cap** on joining. Staff lines cross empty space all the
   time; a cap would make the same music join on one system and break on
   another, depending on its spacing.
4. **A continued line copies its staff line's style, dash included.** On
   Muto 2-06 the line repeating the dashed or dotted line at 6 is dashed or
   dotted too.
5. **3-48 keeps its C gap guide** beside the continued lines, drawn as a
   ledger, as session 91 decided. Muto's in-staff ledgers are the same
   idea: gap guides and continued lines coexist.
6. **Release 1.3.0.** Skip 1.2.1: sessions 89 and 90 and the new settings
   go out together as one minor version, so session 90's interim
   `"octave-groups"` value never ships as a public setting on its own.

With them the operator confirmed the handoff's summary: **joined,
staff-styled lines are the default look** (the line's style a setting of
its own: like the staff lines, the default and a live link; like ledgers,
separate per note; or custom), **the whole next group is the default
reveal** (rule D), with **line by line** (rule B, with the float trigger) as
the compact alternative, and session 90's strictly-nearer rule is replaced
by them. This reverses session 91's decision 3 and replaces the
strictly-nearer reveal of its decision 1; session 91's other decisions
stand: the octave pattern continued beyond the staff, the cumulative lines
from the staff to the note, the staff line's thickness, an isolated line 2
notehead widths long, *Gap guides* as an independent setting, a notation's
own gap guides staying ledgers, and the engine drawing the lines.

In the consult that planned sessions 92 and 93 (2026-12-12) the operator
decided three more things:

7. **`"octave-groups"` is replaced outright**, with no migration and no
   alias: no release carried it, and the Trainer's fixtures are pinned
   before it (Configurator commit `148d81c`, session 89).
8. **The published schemas follow this work, as 1.4.0**, since the schema
   is about to change.
9. **The record and the design are separate sessions**: this record and the
   [pitch point](pitch-point.md) in session 92, the design of the settings,
   with mock-ups drawn with the Configurator's own modules, in session 93.

The engine brief is revised accordingly
([`ledger-group-lines-brief.md`](ledger-group-lines-brief.md)); its
settings' names and the export's tables are session 93's to settle.

## Sol (`gpt-6.1-sol`)

#### 1. Why not join?

**I would revise yesterday’s prohibition.** A temporary staff is not inherently a defect when the intended reading is “the octave-pattern staff, extended locally.” Thin, connected lines are a defensible—and promising—default for that model.

The concrete risks differ:

- **Trained musicians:** conventional ledgers are local pitch markers. Connected lines change that familiar visual grammar and can resemble an additional staff. That requires adaptation, but is not evidence against a deliberately different notation.
- **Beginners taught only this system:** connected lines may reduce the task from “interpret special ledger marks” to “locate the note within the familiar group.” The risks are changing visual landmarks as groups appear and disappear, and making identical octave groups harder to distinguish. Consistent reveal rules and recognizable group spacing matter.
- **Engraving:** unqualified joining can bridge enormous spaces, pass awkwardly through symbols, connect unrelated voices, or produce nearly touching broken fragments. These are solvable layout problems, not reasons to prohibit joining.

The operator’s observation deserves weight. However, that comparison changed **both thickness and joining**. Also compare thin disconnected lines with thin connected lines, using identical pitches and reveal rules.

#### 2. Rules for joining

Treat this as two stages:

1. Each note/chord requests a set of line heights under the selected reveal rule.
2. A staff-level renderer connects compatible requests.

**Join each height independently**, not entire groups as indivisible graphical objects. My suggested defaults:

| Situation | Default |
|---|---|
| Consecutive note columns both request that height | Join, subject to distance limit |
| Intervening note column does not request it | Break |
| Different requested groups | Continue shared heights; start/stop the others |
| Rest-only column | Break |
| Rest in one voice, another voice requesting the line | Do not break merely because of that rest |
| Ordinary bar line | May continue through it, like a staff line |
| Double/final bar or section boundary | Break |
| Clef/key change | Break by default; recompute after the change |
| System break | Always break physically; restart locally if needed |
| Large horizontal gap | Break |
| Accidental | Not a semantic break; handle graphically like an accidental on a staff |

For polyphony, I recommend a **staff-wide union of requests at each onset**, rather than overlapping independent voice drawings. Thus a lower-voice note does not veto an upper voice’s line. Explicitly decide whether sustained notes maintain demand between attacks; an onset-based model is a simpler first implementation.

Accidentals should sit on these lines as they do on staff lines, with appropriate layering and any glyph-specific clearance. An accidental should not cause a conspicuous gap across the whole continuation.

For distance, use a geometric limit rather than “sixteenths join, quarters don’t.” A reasonable experiment is to allow approximately **two head widths of clear horizontal space between heads**, then test spacious engraving. That number is a starting point, not a typographic law.

**Endpoints:** retaining yesterday’s two-head-width isolated segment implies an extension of half a head width beyond each side of an ordinary head. Use that same extension beyond the first and last heads of a joined run. Shorten terminals near deliberately unjoined neighbours so the break remains visibly open.

**Rule-D-only lines should join.** Once D requests a complete group, every member is a genuine guide line. Applying B afterward as a joining filter would undermine D and produce unexplained holes.

#### 3. Whole-group D versus yesterday’s strictly-nearer rule

For answering **“where is this note in the pattern?”**, I favour **D’s complete-group reveal** over yesterday’s minimal reveal, especially for beginners learning recognizable octave groups.

A lone newly revealed line tells the reader a local boundary. A complete group identifies the familiar structure. Yesterday’s strict midpoint exclusion also leaves a particularly ambiguous location—the exact middle of a gap—without the next landmark. I see little pedagogical advantage in withholding it there.

The cost is real:

- D draws lines beyond the note that B and yesterday’s rule would not draw.
- Those lines increase the visual envelope and potentially inter-staff spacing.
- Joined D groups can create a substantial scaffold around a short excursion.

That scaffold may nevertheless look quieter than numerous thick individual ledgers. Ink quantity and perceived clutter are not equivalent.

**B offers a useful middle course:** consistently bracket gap notes, but reveal only the necessary part of the next group. It uses less height, at the cost of displaying incomplete groups.

##### Is the float trigger sound?

It is sound as a **visual-attachment heuristic**, not as a purely pitch-based rule.

In coordinates increasing outward, let the last line be at \(a\), the next group’s first line at \(b\), the pitch at \(p\), and the head’s inward extent from its pitch point be \(h\). D reveals when:

\[
p-h>a \quad\text{or}\quad p\ge (a+b)/2.
\]

Allow a small tolerance for line thickness and numerical precision. The midpoint condition must remain an independent trigger, not be blocked by an earlier “still touching” test.

Offset heads naturally make the float condition asymmetric: the inward head extent differs above and below the staff. That explains the earlier lower reveal you describe; it is not an error.

My reservation is **glyph dependence**. A cue-sized head or alternate oval should not unexpectedly change a student’s pitch landmarks. Prefer notation-defined **nominal head extents**, including the pitch offset, rather than measuring every rendered glyph. Document the asymmetry, and test it with learners. I cannot confidently predict whether they will find it helpful or arbitrary.

#### 4. Settings and names

The proposed choices are substantively sound, but **“by line groups: yes/no” hides too much**. “No” changes gap behaviour as well as disabling complete groups.

I suggest:

**Outside staff**
- Ordinary ledgers
- Continue octave pattern

**Pattern reveal**
- **Bracket notes — partial groups** (B)
- **Reveal complete groups** (D)
- Optionally, **Nearest line — strict midpoint** for yesterday’s behaviour

**Continuation appearance**
- Staff-like: thin, connected
- Ledger-like: separate
- Custom…

Custom controls can expose thickness, terminal extension/isolated length, joining, and maximum joining distance.

Keep **Gap guides** independent. In particular, selecting staff-like continuation should not silently restyle Clairnote’s C guides.

“Style ledgers like staff lines” is understandable, but “**Use staff-like continuation**” is more precise. Staff lines do not have a finite note-centred length to copy. If the shortcut is a live link rather than a preset, say exactly which properties remain linked—especially thickness.

#### 5. LilyPond implementation

**Joining does not invalidate the staff-level collector/renderer recommendation.** It makes a notehead-stencil solution still less attractive.

Importantly, **`LedgerLineSpanner` is already a spanner**, not a separate stencil attached to every note. A replacement stencil can, in principle, draw across several columns. You do **not** need one new spanner per connected run merely to draw connected lines.

The practical requirements are:

- Collect every relevant note, chord, voice and structural boundary.
- Compute requested heights independently of rendering.
- After horizontal layout, express all head positions in a common coordinate system.
- Build connected intervals separately for each height.
- Render only the appropriate portion on each system.

Do not assume the stock ledger collector supplies every head needed by your nonstandard rules, particularly internal-gap behaviour. Check that against the target LilyPond version.

A dedicated staff-level grob/spanner may still be cleaner if native collection, breaking or spacing assumptions become obstacles. One logical spanner with system-broken pieces can hold many disjoint runs; per-run spanners are optional architecture.

Finally, **do not implement this solely as late decorative ink**. Reserve the vertical envelope of complete groups, respect neighbouring staves and text, and account for terminal/accidental clearances during layout. The renderer can wait for final coordinates; the layout engine must know earlier that those lines will exist.

My recommendation is therefore: **prototype connected staff-like continuation with D as the beginner-oriented candidate, retain B as the more compact alternative, and remove the blanket ban on joining.**

## Argon (`gemini-4-argon`)

The operator’s intuition is fundamentally sound. On a traditional diatonic staff, ledger lines are an ad-hoc extension of a 5-line grid that does not repeat by the octave; a "temporary staff" of four joined ledgers looks just like the main staff, causing catastrophic register confusion. 

On a chromatic octave-grouped staff, the lines *are* an octave-repeating grid, and a wide gap explicitly separates every group. A joined 3-line group above a 6-semitone gap cannot be mistaken for the main staff—it looks like what it is: the next octave’s register, switched on for the duration of the phrase.

Here is the assessment on the merits.

---

##### 1. Why not join? (What actually goes wrong)

* **For a beginner who only knows "staff lines":** Almost nothing goes wrong, and much goes right. Unjoined ledgers create a picket-fence of vertical line ends that compete with stems and barlines. Joining them removes visual noise and lets the student use the exact same landmark-reading skill outside the staff as inside it.
* **For a trained musician:** Two habits are briefly disrupted. First, traditional readers sometimes count rapid repeated high notes by the discrete ledger ticks beneath each head; a continuous line removes those ticks (though the noteheads and stems remain). Second, in sparse textures, a long horizontal line carrying a single whole note can look like a structural staff line or a graphic duration line unless its overhang is kept tight.
* **Engraving mechanics (the real hazards):**
  1. **Staircasing (the ragged right edge):** Under Rule B (line-by-line), a descending scale from 33 down to 21 drops lines 33, 30, and 27 one column at a time. Joined, this creates an ugly stepped pyramid of line-ends terminating mid-phrase. (**Note:** Rule D completely eliminates staircasing within a group, because all three lines start and stop at the exact same column.)
  2. **Accidental collisions:** If a line connects Note 1 to Note 2, and Note 2 carries a sharp or flat at that line’s height, the joined line runs directly through the accidental. On the main staff this is normal; on a temporary line, an accidental sitting right on the left termination of a line looks messy, while one sitting *inside* a joined span looks completely natural.
  3. **Wide spacing:** If two whole notes share a line across a wide measure, a thin line spanning 15+ note-widths with nothing on it looks like an engraving glitch or an *8va* spanner.

**Verdict:** Joining is not a hazard here, *especially* when paired with Rule D (whole-group reveal), which guarantees clean, rectangular bursts of the 3- or 4-line octave group rather than ragged single-line steps.

---

##### 2. If joined: the rules of breaking and spanning

If lines are joined, they should behave like a spotlight illuminating the local staff grid for consecutive columns.

* **Overhang (left and right padding):** At the start of a run (left of the first head) and end of a run (right of the last head), extend by the same margin as an unjoined line: **0.5 notehead widths** past the outer edge of the head (so a single isolated note has total length = $1.0 + 0.5 + 0.5 = 2.0$ head widths).
* **Must break at:**
  * **Any column that does not require that line** (under whichever reveal rule, B or D, is active).
  * **Rests:** Break at rests. A rest has no pitch; continuing a temporary staff across a rest implies the register remains active and forces you to decide whether the rest sits inside the temporary staff. Breaking at rests also naturally phrases the lines.
  * **Clefchanges, key changes, and system breaks:** Always break. At a system break, the line terminates after the last note on system 1 and starts fresh before the first note on system 2 (do not draw to the end-of-line margin).
* **Should NOT break at:**
  * **Barlines:** If the last note of bar 1 and the first note of bar 2 both need the line (e.g., tied notes or a cross-bar phrase), **join across the barline**. A staff line crossing a barline looks completely natural; stopping 1 mm before a barline and restarting 1 mm after it looks choked.
  * **Voices:** Merge at the staff level across voices. Two voices in the same register share the same physical pitch grid.
  * **Accidentals:** Do not break the line for an accidental between two joined notes; let the staff-thin line pass behind the accidental just as a main staff line does.
* **What about wide horizontal gaps?** Do not use a physical distance cutoff (which would make joining sensitive to page justification). Rely on musical column continuity: if two notes are in adjacent `NoteColumn`s (with no rest between them), join them, even across a whole note. (I am slightly unsure whether a whole note spanning a full bar needs a max-distance cap; testing one mock-up with slow whole notes will tell you immediately.)
* **Rule D continuity:** Yes, if Rule D is active, a line *must* join across any note that triggers that group. If Note 1 is at 27 and Note 2 is at 24 (which only needs line 33 by Rule D's whole-group logic), line 33 must stay continuous across both. Breaking line 33 while 27 and 30 continue would violate Rule D and re-introduce staircasing.

---

##### 3. Rule D vs. Rule B vs. Yesterday’s "Strictly Nearer"

**(Note on the prompt’s numbers:** Assuming the main staff is lines 15–21 and the upper gap is at 24, the prompt’s numbers 10–11 and 12–23 for 4-369 above the staff correspond to **22–23** and **24–35**.)

###### Is the "float or tie" trigger mathematically sound?
Yes, and it is much cleaner than it sounds. Let $L_0$ be the last drawn line (e.g., 21) and $L_1$ be the first line of the next group (e.g., 27).
* **Float condition:** The notehead no longer touches $L_0$. For a symmetrical head of height $H$ (half-height $H/2$), a note at $p$ floats when $p - L_0 > H/2$.
  * On **4-369** ($H=4, H/2=2$): $p=22$ touches 21 ($22-21 = 1 \le 2$). $p=23$ touching 21 at its very tip ($23-21 = 2$). $p=24$ floats clear ($24-21 = 3 > 2$).
  * On **3-48** (offset head, 2 semitones below pitch, 1 above): Above the staff ($L_0=20$), $p=22$ touches 20; $p=23$ floats ($23-2 > 20$). Below the staff ($L_0=4$), $p=3$ touches 4; $p=2$ floats ($2+1 < 4$). The 1-semitone asymmetry noted by the operator is the *exact* geometric consequence of an asymmetric head: visually, both notes float by the exact same 1-semitone margin of white space.
* **Tie/proximity condition:** $p - L_0 \ge L_1 - p$. Across a 6-semitone gap, this triggers at the midpoint ($p=24$). Because $H \le 4$, the float trigger always happens at or *before* the midpoint.

###### Weighing the rules for beginners vs. clutter
* **Rule D (Whole group on float/tie):** **Best for pattern recognition and visual cleanliness when joined.** In 4-369, the lines have distinct identities (bottom, middle, top of the triplet). If a note at 24 only reveals line 27 (Rule B), a beginner sees a single floating line and lacks the visual weight of the triplet that tells them "line 27 is the *bottom* of the next group." Drawing all three lines (27, 30, 33) immediately frames the gap at 24 just like the center gap at 12, and means a phrase living in that octave draws a stable, non-staircasing 3-line mini-staff.
  * *The cost:* Vertical bounding-box height. A melody peaking at 24 (the gap C) forces lines 27, 30, and 33 to be drawn—9 semitones above the highest note. In tight multi-system scores, this pushes systems apart. In the Trainer app or single-staff sheets, vertical space is plentiful and this cost is negligible.
* **Rule B (Always frame the gap with the next single line):** Frames the gap note between two lines (21 and 27) without spending the vertical height of 30 and 33. However, at $p=22$ (a note sitting squarely on the top edge of line 21), drawing line 27 five semitones above it is premature and noisy.
* **Yesterday’s "Strictly Nearer" + Float:** If the user chooses **not** to reveal whole groups ("by line groups: no"), Rule B works much better if it uses **Rule D’s trigger** (only reveal line 27 once the note *floats* clear of 21, at $p=24$, rather than at $p=22$). At $p=22$ and $23$, the head is still anchored directly to line 21 and needs no line above it.

---

##### 4. The Settings

The operator’s decomposition is orthogonal and clear. Every user choice maps to an obvious visual behavior. I suggest slightly more descriptive UI labels:

1. **Lines beyond the staff** (or **Octave extension**):
   * `Line by line` *(Rule B — or Rule B with the float trigger so $p=22$ doesn't pull in line 27)*
   * `Whole group at once` *(Rule D — recommended default for 4-369 and 3-3579)*
2. **Extension line style:**
   * Checkbox / Toggle: **`[x] Match staff lines (thin, joined across adjacent notes)`**
   * When unchecked, reveals (or defaults to) standard ledger styling: thickness (`0.2`), length (`1.5`), and `Join adjacent notes: [No / Yes]`.
3. **Gap guides** *(from yesterday)*: `None` / `Regular spacing` / `Custom…` (always drawn as unjoined, ledger-weight marks unless overridden).

---

##### 5. The LilyPond Engine Architecture

**Does joining change yesterday’s recommendation? No—it strongly validates it.**

You do **not** need to instantiate custom spanners per run or hook into LilyPond’s broken-spanner machinery. In fact, LilyPond’s native `LedgerLineSpanner` is *already* a single staff-level spanner whose stencil callback is invoked **once per system** (after line breaking is complete).

Inside a custom `LedgerLineSpanner.stencil` callback in Scheme:
1. LilyPond passes you the broken `grob` for that specific system.
2. From `grob`, you read the `note-heads` grob-array, which contains only the noteheads present on *that horizontal system*.
3. Group the noteheads by their parent `NoteColumn`, and also fetch all `PaperColumn`s (or `Rest` grobs) on that system to know the sequential column indices ($0, 1, 2, \dots, N$).
4. For each `NoteColumn` $i$, compute the set of line heights required (via Rule B or Rule D) and the column’s X-extent $[x_{\text{min}}(i), x_{\text{max}}(i)]$ (measured in the common coordinate system of the `System`).
5. **To join:** For a given line height $y$, any contiguous sequence of musical columns $i, i+1, \dots, k$ (with no rest column between them) that all require height $y$ is merged into a single horizontal segment from $x_{\text{min}}(i) - \text{pad}$ to $x_{\text{max}}(k) + \text{pad}$.
6. Draw each merged segment with `ly:round-filled-box` at staff-line thickness and combine them into one stencil.

Because `LedgerLineSpanner` is automatically broken across systems by LilyPond before its stencil callback runs, system breaks, horizontal justification, and cross-barline spanning within a system are handled for free.

## The brief

### Follow-up consult: should a chromatic staff's "group lines" beyond the staff join between neighbouring notes, and when should the next group appear?

You were consulted yesterday (with another model, independently) on ledger-line models for chromatic staves whose lines come in one group per octave. This is a follow-up. Please answer on the merits: you are free to disagree with yesterday's recommendations, including your own.

#### Context, briefly

Three staves are in play. Positions are in semitones; 12 is the staff's middle, and the pattern repeats every octave.

- **4-369** (Kite 4-369, Oval-4-369): staff lines at 3 6 9 · 15 18 21 (two groups of three, 3 semitones apart, with a 6-semitone gap at 12 between them). Heads are 4 semitones tall. Beyond the staff, the octave pattern continues: −3 −6 −9 below (with a gap at 0), 27 30 33 above (gap at 24).
- **3-3579**: lines 3 5 7 9 · 15 17 19 21 (2 semitones apart, a 6-semitone gap). Heads 3 semitones tall, with the pitch two-thirds of the way up the head.
- **3-48** (Clairnote's staff): lines 4 8 · 16 20 (4 apart, an 8-semitone gap). Its own convention adds a ledger at each C (0, 12, 24) as a gap guide.

The tool chain: a browser Configurator where a designer defines a notation (the config); a LilyPond engine that engraves any score in that notation from the Configurator's export; and a Trainer app that draws short passages in the notation for students (many of them beginners, some non-musicians) to read and play.

#### What was decided yesterday (after your two replies and mock-ups)

1. Beyond the staff, a note takes **group lines**: every line of the continued octave pattern it passes on its way from the staff, the one it is on, and the next one beyond it when it lies between two lines of a group. Across a gap, the next group's nearest line is revealed only when the note is **strictly nearer** that line than the last line before the gap (Sol's rule; a tie reveals nothing). Notes further out continue the same rule.
2. A group line is as thick as a **staff line** (0.1 staff spaces; a ledger is 0.2) and **2 notehead widths long** (a ledger is 1.5).
3. **Per note column only.** A chord's lines at one height are merged across its heads, but **neighbouring notes' lines are never joined**, "so a run of sixteenths draws no temporary staff". Where two neighbours' lines would touch, both are shortened, as LilyPond shortens neighbouring ledgers.
4. Two settings: *Gap guides* (None / Regular spacing / Custom…) and *Outside the staff* (Ordinary ledgers / Continue octave groups). A notation's own gap guides (3-48's C) stay ordinary ledgers.
5. The engine draws the lines itself, at staff level (not a notehead stencil), with LilyPond's native ledgers suppressed where it takes over.

Decision 3 rests on one sentence of Sol's reply, given in the engine-architecture section: *"Do not simply merge every nearby segment into one long line: that could accidentally create a temporary staff."* Argon, for its part, listed as a mock-up to build: *"Beamed 16th-note runs in the next group: tests whether longer/thinner group lines on adjacent sixteenth notes merge into a helpful continuous mini-staff or an awkward broken line."* The mock-ups that were built did not draw joined lines, so the joined form was never seen before decision 3.

#### The operator's view today

The operator is not a musician. They saw a new mock-up today that drew, on the same notes, (a) per-note ledgers of ordinary weight and (b) **staff-styled** lines: as thin as a staff line and **continuous between neighbouring notes that share the line**. Their words:

> "To me, as a non-musician, the continuous, staff-styled ledger lines look the cleanest by far and actually draw less attention to themselves. For 4-369 configurations, students don't need to understand ledger lines at all, just staff lines."

That is, on these staves the lines beyond the staff are not meant to be read as ledgers. They are meant to be read as *the staff itself, shown where it is needed*: a temporary staff is the point, not the hazard.

They also prefer a different rule for when the next group appears, and want both rules available:

- **Rule B (by line groups: no).** Every continued line between the staff and the note, the one it is on, and, for a note in a gap, the next continued line beyond it (always, not only when strictly nearer), so the note always sits between two lines as notes in the staff's own middle gap do. 4-369 above the staff: notes 22–24 take 15 18 21 27; notes 10–14 take 15.
- **Rule D (by line groups: yes).** For a note in the gap past the last drawn line: nothing while the head still touches that line. The **whole next group** is drawn once the head floats clear of it, or once the note is at least as close to the next group's first line as to the last line before the gap (ties reveal). Once a group is drawn for a note, all of its lines are drawn. 4-369 above the staff: notes 10–11 take nothing; 12–23 take 15 18 21; 24 takes 15 18 21 27 30 33. On 3-48, whose heads are offset, below the staff the group appears one semitone sooner than above.

And the line style becomes a setting: **staff-styled** (staff-line thickness, joined between neighbours sharing the line) or **ledger-styled** (per-note ledgers), or full control of each line style's thickness, length and joining, with a shortcut, *"Style ledgers like staff lines"*, in the spirit of "use the billing address for shipping".

#### What we ask

1. **Why not join?** What, concretely, goes wrong when neighbouring notes' group lines are joined into one staff-thin line? Please separate readability for a trained musician, readability for a beginner who has only ever learned "staff lines", and engraving mechanics. Is "it creates a temporary staff" a problem when, on these staves, the continued lines *are* the staff pattern?
2. **If joined, the rules.** Where must a joined line break: rests, bar lines, a note that does not need that line, a different group, a large horizontal gap, an accidental, a system break, a clef or key change, voices? How far past the first and last heads should it reach? Should a line join across a note that needs it only by Rule D's whole-group logic but not Rule B's?
3. **Rule D against yesterday's strictly-nearer rule.** Weigh the whole-group reveal (with its float-or-tie trigger) against revealing the nearest single line only when strictly nearer. Which gives a beginner a clearer answer to "where is this note in the pattern?", and at what cost in height and clutter? Is the float trigger sound, given heads of different heights and the 3-semitone ovals' offset pitch point?
4. **The settings.** Is "by line groups: yes/no" plus a style choice (staff-styled / ledger-styled / custom, with the shortcut) a sound way to offer this, alongside yesterday's *Gap guides*? Better names?
5. **The engine.** Does joining change yesterday's recommendation for LilyPond (a staff-level collector and renderer, replacing the `LedgerLineSpanner` stencil)? Can a replaced `LedgerLineSpanner` stencil draw one line across several columns, or does this need a spanner of its own (for instance one per run, between the first and last note columns, broken at system breaks)?

Please be concrete, and say where you are unsure. Keep it under about 1,500 words.
