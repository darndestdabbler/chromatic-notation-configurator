# Ledger models for staves whose line groups repeat by octave — cross-provider consult

**Date:** 2026-12-11 (asked after session 89, recorded in session 91).
**Subject:** the 4-369, 3-48 and 3-3579 staves, whose lines come in one
group per octave with a wider gap between groups. After session 89 the
4-369 staff (Kite 4-369 and Oval-4-369) had no ledger in the preview, but
the export's ledger table covered only the cards' pitches, semitones 0–24,
and LilyPond's own rule took every other pitch, with a ledger every staff
space beyond the staff. So C at 0 and 24, one staff space beyond the outer
lines, engraved no ledger, while B at −1 and C♯ at 25 engraved one at the C
position, where no group has a line. The operator asked whether a
notation's ledgers could follow a different model: "where we always
include a longer/thinner ledger line where the closest staff line would
exist when the notehead is closer to where that next staff line would be
than an existing visibly displayed staff line [...] we would try to show
just enough of the next group of staff lines that the musician would see
where the notehead falls in the next group" (the brief quotes it whole).

## How it was run

A script outside the tracked tree (`probe.mjs`, kept with the brief in
`.dabbler/scratch/ledger-models-consult/`) exported each reference
notation, engraved single notes from semitone −12 to 36 with the engine and
read each note's ledgers from the engraving (`cnb/tests/engine-probe.js`,
`measureLedgers`). Its tables are in the brief. One identical brief
(reproduced at the end) then went to two models, in one call each, at the
same time, with the API keys from the environment (`consult.mjs`):

- **Sol:** `gpt-6.1-sol` (OpenAI, reasoning effort high).
- **Argon:** `gemini-4-argon` (Google).

Both replies are reproduced verbatim below, their headings moved down two
levels to sit under this document's. The probe was run again in session 91,
after session 90, and its tables are under *What is engraved*.

## Synthesis

They agree on almost every point. Where they differ, the table says so.

| # | Question | Where they agree | Where they differ |
|---|---|---|---|
| 1 | The three options; is Option 3 sound? | The brief's reading is right. Option 3, the staff's line pattern continued by octave beyond the staff rather than a uniform grid, is sound for these staves and worth mock-ups, with ordinary ledgers kept as an alternative. Its risk is a "floating island": a line or two far from the staff that does not say which line of the group, or which octave, it is. | Precedent: Sol knows none for this exact rule and would not claim one without checking. Argon cites Clairnote and Twinline (ledgers that repeat the octave pattern), Klavarskribo (group fragments in extreme registers), and ossia staves and a widened `StaffSymbol` in traditional engraving. Argon's notation claims were not checked in this session. |
| 2 | Option 3's details | **Cumulative, not a window:** draw every group line the note passes on its way from the staff, the one it is on, and the line beyond it when it lies inside a group, so the reader always sees the connection to the staff; continue the same rule into the groups beyond; a passage far beyond is better as an 8va or an auxiliary staff. The gap beyond the staff follows the gap rule inside it. The lines are solid black, neither grey nor dashed, and the notehead is not drawn differently on a group line. | **Look:** Sol starts at 1.3–1.5 times a ledger's length and 0.8–1.0 times its thickness, but not thinner than a staff line; Argon gives them a staff line's thickness and an overhang of 0.4–0.5 notehead widths each side (a ledger's is 0.25). **Gap ledgers:** Sol keeps them local to the note, not stacked; Argon draws a gap ledger short (or dashed) beside the long group lines. Sol flags 3-48, where B at −1 could take its C gap ledger and a group line at −4 together. |
| 3 | The settings | Two independent choices: what the gaps between groups take, and what happens beyond the staff. | **Words:** Sol: *Gap guides* (None, Regular spacing, Custom…) and *Outside the staff* (Ordinary ledgers, Continue octave groups), with *Printed gaps only / All octave gaps* in an advanced control. Argon: *Between line groups* (No ledgers, Standard short ledger(s)) and *Beyond the staff* (Uniform ledger grid, Repeat staff-line groups with standard ledgers, Repeat staff-line groups with wide mini-staff lines). |
| 4 | The 4-369 edge inconsistency | The cause is the finite table, not an engraving principle. Interim: no ledger at a gap's centre in any octave, and beyond the staff ledgers only where the octave groups' lines would be, in today's ledger style, over the whole range a note can take. | Sol also names the strict alternative (restore the C ledgers at 0 and 24, C at 12 staying bare) and prefers periodic omission. |
| 5 | The mock-ups | A chromatic sweep across each edge; octave chords; close clusters in the next group; a run of short notes there; a leap from inside the staff to the far edge of the next group; two sizes (Sol: the intended size and about 75%; Argon: 16 pt and 20 pt staves). | Sol adds enlarged strips around 0, 12 and 24, melodies crossing each edge, chords across a gap, two voices, two staves close together, and the nearest-two-lines model "as a comparison, not as the presumed winner"; and would decide by timed reading of short passages. |
| 6 | The engine | Not a notehead stencil for production: neighbouring heads and chords would overdraw unmerged lines. The lines are drawn at the staff level, a chord's merged, each with its own thickness and length, with LilyPond's native ledgers suppressed wherever the new drawing takes over. | Sol: a staff-level ledger collector and renderer, a custom spanner or a substantial replacement of the native spanner's drawing, collision-aware. Argon: override `LedgerLineSpanner.stencil` with a Scheme callback that unions each column's positions and styles each line; and, if ordinary ledgers prove enough, the native `ledger-positions` alone. |

## The operator's decisions so far

- **2026-12-11, the interim rule (session 90).** For 4-369, as both
  consultants recommend: no ledger at a gap's centre in any octave, and
  beyond the staff ledgers only where the staff's octave groups' lines
  would be, in today's ledger style. Session 90 built it as
  `ledgers.beyondStaff` `"octave-groups"` (`CNBLedgerSet.octaveGroupLedgers`,
  LY spec 1.3.26 §5.7), set by the Kite 4-369 and Oval-4-369 fixtures and
  exported over the piano's range, engine semitones −39 to 48. The 3-48 and
  3-3579 staves keep LilyPond's ledgers until this session's mock-ups decide
  their model.
- **2026-12-11, the longer-term model.** A line drawn where a staff line
  would be is a **group line**, as thick as a staff line, not as a ledger
  (the staff line's thickness, 0.1 staff spaces, where a ledger is 0.2), and
  longer than a ledger. There is **one for every staff line the note passes**
  on its way from the staff: the cumulative model both consultants
  recommend, not a window of the nearest one or two lines, which the
  mock-ups show only for comparison.
- **Pictures, not a description.** The operator approves the model from
  mock-ups (`docs/planning/ledger-models-mockups/`), and this session
  records what they decide below.

## What is engraved

Ledgers by semitone (12 is middle C and the middle of the staff), single
notes, read from the engine's engraving by `probe.mjs`. **Before session
90** the 4-369 rows were the brief's (LilyPond's ledger every staff space
beyond the staff, the table empty for 0–24):

| Note | −12 | −9 | −6 | −3 | −2, −1 | 0 | 1…23 | 24 | 25, 26 | 27…29 | 30…32 | 36 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ledgers | −12 −9 −6 −3 0 | −9 −6 −3 0 | −6 −3 0 | −3 0 | 0 | none | none | none | 24 | 24 27 | 24 27 30 | 24 27 30 33 36 |

**After session 90** (probe run again on 2026-12-11, session 91):

4-369 (lines 3 6 9 · 15 18 21; the octave groups beyond the staff):

| Notes | −12 … −7 | −6 … −4 | −3 … −1 | 0 … 24 | 25 … 27 | 28 … 30 | 31 … 36 |
|---|---|---|---|---|---|---|---|
| Ledgers | −9 −6 −3 | −6 −3 | −3 | none | 27 | 27 30 | 27 30 33 |

3-48 (lines 4 8 · 16 20; the C ledger for B, C, C♯ and D on the cards,
LilyPond's ledger every staff space beyond them):

| Notes | −12, −11 | −10 … −7 | −6 … −3 | −2 … 2 | 3 … 10 | 11 … 14 | 15 … 22 | 23 … 26 | 27 … 30 | 31 … 34 | 35, 36 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Ledgers | −12 −8 −4 0 | −8 −4 0 | −4 0 | 0 | none | 12 | none | 24 | 24 28 | 24 28 32 | 24 28 32 36 |

3-3579 (lines 3 5 7 9 · 15 17 19 21; C takes the B ledger and C♯ its own on
the cards, LilyPond's ledger every staff space beyond them):

| Notes | −12, −11 | −10, −9 | −8, −7 | −6, −5 | −4, −3 | −2, −1 | 0 | 1 | 2 … 11 | 12 | 13 | 14 … 23 | 24 | 25, 26 | 27, 28 | 29, 30 | 31, 32 | 33, 34 | 35, 36 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ledgers | −11 −9 −7 −5 −3 −1 1 | −9 −7 −5 −3 −1 1 | −7 −5 −3 −1 1 | −5 −3 −1 1 | −3 −1 1 | −1 1 | −1 | 1 | none | 11 | 13 | none | 23 | 23 25 | 23 25 27 | 23 … 29 | 23 … 31 | 23 … 33 | 23 … 35 |

So beyond the staff, 3-48 and 3-3579 still draw a uniform grid. On 3-48
it falls on the next groups' lines (−4 −8, 28 32) but adds one at each C
between them (0, −12, 24, 36). On 3-3579 it is a ledger every 2 semitones,
through the 6-semitone gap where the staff itself has none (−1 and 1 below
it, 23 and 25 above it).

## The operator's decisions after the mock-ups

> **Note (2026-12-12, session 92).** Two of these decisions were changed
> the next day, after a follow-up consult and a mock-up that drew the lines
> joined: [`ledger-models-consult-2.md`](ledger-models-consult-2.md).
> **Decision 3 is reversed**: beyond the staff the lines are joined between
> neighbouring notes that need them, as thin as a staff line, by default.
> **Decision 1's strictly-nearer reveal is replaced**: a note in a gap takes
> the whole next group (the default) or the next line once its head floats
> clear of the last line, or it is at least as close to the next line. The
> rest of decision 1 and decisions 2, 4 and 5 stand. The text below is
> left as the record of session 91.

The operator looked at the mock-ups
([`ledger-models-mockups/`](ledger-models-mockups/), its `shots/`) and
decided on 2026-12-11 (session 91):

1. **The model: (c), group lines, on every staff whose line groups repeat
   by octave**: 4-369 (Kite 4-369, Oval-4-369), 3-48 and 3-3579 alike.
   Beyond the staff a note takes every line of the octave groups it passes
   on its way from the staff, the one it is on, the next one beyond it
   inside a group or, when strictly nearer it, across a gap (session 90's
   rule), and those lines are **group lines**: as thick as a staff line
   (0.1 staff spaces where a ledger is 0.2). A gap ledger of the notation's
   own (3-48's C, 3-3579's B and C♯) stays an ordinary ledger, in every
   octave; so on 3-48 B at −1 takes its C ledger at 0 and a group line at
   −4. The nearest-two model (d) and LilyPond's ledgers (a) are not used;
   (b), the same lines as ordinary ledgers, is what 4-369 engraves until
   group lines are built.
2. **The group line is 2 notehead widths long** (a ledger is 1.5): half a
   notehead width beyond the head on each side, where a ledger reaches a
   quarter. A chord's group line spans all its heads, the second's heads
   set beside the stem included, and reaches as far beyond them.
3. **Per column only.** A chord's lines at one height are one line, across
   its heads; neighbouring notes keep their own lines and are never joined
   into one (so a run of sixteenths draws no temporary staff, Sol's
   caution); where two neighbours' lines would touch they are shortened as
   LilyPond shortens neighbouring ledgers.
4. **How a designer chooses: two settings, in Sol's words.**
   - **Gap guides**: *None*, *Regular spacing* or *Custom…*: what a gap
     between line groups takes, in every octave (the notation's ledger
     rules, which Custom… edits).
   - **Outside the staff**: *Ordinary ledgers* (LilyPond's ledger every
     staff space) or *Continue octave groups* (the group lines above).
     The ledger-style octave groups of session 90 are the interim form of
     the second and are not offered as a third choice.
5. **The engine draws the lines.** LilyPond's ledger spanner draws every
   ledger of a staff at one thickness and length, so the engine draws the
   group lines itself: the brief is
   [`ledger-group-lines-brief.md`](ledger-group-lines-brief.md). The
   Configurator sessions that build the settings, the preview's group lines
   and their export are planned after this session.

## Sol (`gpt-6.1-sol`)

#### 1. Are the three readings right? Is Option 3 sound?

**Broadly yes, with two qualifications.**

- **Option 1 — continuous ledgers:** extend the within-group spacing through the gaps and beyond the staff. LilyPond’s present *external* behaviour is the reference; filling internal gaps would be an additional engine rule.
- **Option 2 — gap exceptions, ordinary extension:** omit or customise ledgers in specified gaps, but retain ordinary ledgers outside the staff. You must specify whether “gaps” means only those between **printed** groups or also the corresponding regions outside them.
- **Option 3 — reveal repeating groups:** extend the actual octave-periodic line pattern, rather than a uniformly spaced grid. The first new group line appears by proximity; subsequent lines establish the note’s position within that group.

Option 3 is a **sound candidate for mock-ups**, not yet a proven reading improvement.

Its strengths are octave-consistent landmarks and preservation of the notation’s distinctive grouping. Its main risks are:

- Readers must learn a different ledger grammar: a line can appear *beyond* the note to bracket its space.
- One isolated line does not identify which line of a group it represents.
- Small changes of pitch can introduce another line abruptly.
- Long excursions can produce substantial stacks of miniature groups.
- Length and thickness differences alone may not reliably distinguish line types at small sizes.

##### Precedent

Octave-repeating chromatic staves provide a relevant design precedent, but **I do not know an established precedent for this exact proximity-and-bracketing rule**. I would not attribute it to Clairnote, Express Stave, Twinline or 6–6 Tetragram without checking their published rules and actual scores. Klavarskribo’s keyboard-oriented layout is a more distant analogy, not evidence for this ledger mechanism.

Traditional engraving offers two useful comparisons:

- Ordinary ledger stacks preserve continuous positional reference.
- Ottava indications and temporary auxiliary staves avoid excessively large stacks.

Neither establishes Option 3’s particular activation rule. Cue-size or ossia staves also carry other meanings, so they should not be copied uncritically.

**Recommendation:** prototype Option 3, retaining a conventional-ledger alternative. Treat octave grouping—not the special line style—as its principal reading aid.

#### 2. What exactly should Option 3 do?

##### Prefer cumulative group context, not a sliding one-or-two-line window

Show the actual repeating group lines from the printed staff towards the note, adding the far bounding line when needed to identify an intragroup space.

A concrete rule would be:

1. Form the infinite line pattern by repeating the staff’s pitch classes every octave.
2. Outside the printed staff, show every actual group line passed on the way to the note.
3. If the note lies **between lines of one group**, include both bounding lines.
4. If it lies **between groups**, reveal the next group’s nearest line only when the note is nearer that line than the preceding group’s boundary. At an exact tie, reveal nothing further.
5. Apply any prescribed gap guides separately.

For 4-369 below the staff:

| Note | Revealed group lines |
|---|---|
| 0 | none |
| −1, −2, −3 | −3 |
| −4, −5, −6 | −3, −6 |
| −7 through −12 | −3, −6, −9 |
| −13, −14, −15 | −3, −6, −9, −15 |

Thus the group gap remains visible; no synthetic line appears at −12.

This answers “beyond the whole next group”: **continue the same rule into subsequent groups**. A moving window containing only the nearest one or two lines would discard the connection to the staff and make remote notes more ambiguous.

For sustained remote passages, prefer an octave displacement or auxiliary staff rather than unlimited stacks.

##### Exterior gaps

**Use the same gap-guide rule in every octave.** But distinguish:

- a **gap guide**, such as 3-48’s C ledger; and
- a **revealed group line**, such as the −3 line for 4-369’s B at −1.

“No gap guides” does not prohibit revealing an actual neighbouring group line.

I would keep optional gap guides **local to the note**, rather than automatically retaining every crossed gap guide in a cumulative stack. This is a specification choice that needs to be explicit.

For 3-48, the combination deserves particular attention: B at −1 could receive both its existing C guide at 0 and the newly revealed group line at −4. The settings are logically separable but can interact visually.

##### Appearance

Start with:

- solid black;
- total length about **1.3–1.5 times an ordinary ledger**;
- thickness about **0.8–1.0 times an ordinary ledger**, but not thinner than the printed staff lines.

These are mock-up starting values, not established engraving ratios. Avoid grey or dashes initially: they weaken reproduction and add another visual vocabulary. “Longer and thinner” should remain a secondary cue, not the sole carrier of meaning.

**Do not change the notehead according to whether it lies on a revealed line or in its space.** The geometry should communicate that, while the notation’s existing notehead meanings remain intact.

**Recommendation:** cumulative actual-group lines, explicit tie handling, local gap guides, and restrained black styling.

#### 3. Are these independent settings? How should they be named?

They are **two largely independent policies**, but not simply two Boolean switches.

Your current gap behaviours already include:

- none;
- one central guide with a specified activation range;
- selective guides at different positions.

A compact designer interface could be:

**Gap guides**
- None
- Regular spacing
- Custom…

**Outside the staff**
- Ordinary ledgers
- Continue octave groups

An advanced control could specify **Printed gaps only / All octave gaps**, though I would default new periodic designs to the latter.

Keep the detailed pitch-trigger patterns behind “Custom…” or notation presets. “Ledgers on/off” cannot describe 3-48 and 3-3579 adequately.

**Recommendation:** expose these two controls, with examples beside them. Call the experimental mode **“Continue octave groups”**, which describes its geometry more clearly than “next group.”

#### 4. What should happen to 4-369’s edge inconsistency?

The inconsistency is caused by the **finite override table**, not by an engraving principle. Extending that table merely moves the boundary unless a general rule replaces it.

There are two coherent immediate policies:

1. **Strict Option 2:** no internal gap ledgers, ordinary ledgers outside the printed staff.  
   Restore the C ledgers at **0 and 24**. C at 12 remains unledgered. That distinction is intentional: exterior versus interior.

2. **Periodic gap omission:** retain the designer’s decision that C positions in these gaps need no line.  
   Remove synthetic C-position ledgers **in every octave and throughout external ledger stacks**, not just for notes 0–24. For example, a note at −3 would get −3, not −3 plus 0. This is an explicit extension of the gap-omission policy, not unchanged LilyPond behaviour outside.

**My interim recommendation is the second**, because it preserves the stated design decision. Continue ordinary ledger triggering elsewhere, but filter out the periodic gap positions. Do not introduce Option 3’s anticipatory/bracketing lines until the mock-ups are approved.

Longer term, Option 3 is the more direct expression of the repeating-group idea, but its readability still needs testing.

#### 5. What should the mock-ups contain?

Use identical material under each policy, without pitch labels in the reading-test versions.

| Test | What it exposes |
|---|---|
| Chromatic single-note sweep, approximately −24…48 | Every threshold, multiple groups, and finite-table mistakes |
| Enlarged strips around 0, 12 and 24 | Internal versus external gap consistency |
| Complete next group and its following gap | Whether cumulative context remains intelligible |
| Ascending and descending melodies crossing boundaries | Sudden line appearances and reading continuity |
| Octaves, seconds and compact clusters | Ledger sharing, displaced heads and visual density |
| Chords straddling a gap | Interaction of gap guides and group lines |
| Nearby successive notes and two voices | Whether lines merge into misleading miniature staves |
| Two closely spaced staves | Intrusion into the other staff’s visual territory |

Specific checkpoints:

- **4-369:** 0/−1, −3/−4, −6/−7, −9…−15, and their upper counterparts.
- **3-48:** the B–D guide window, especially −1 and 25–26, where a gap guide and revealed group line can coexist.
- **3-3579:** C/C♯ and their neighbours, preserving the distinction between the B guide and C♯ guide.

Test at intended size and roughly **75% size**, both printed and on screen. Compare ordinary ledgers, periodic gap omission, and cumulative group revelation. Include one nearest-two-lines version as a comparison, not as the presumed winner.

**Recommendation:** decide primarily from timed reading and error patterns in short passages—not from which enlarged single-note diagram looks most elegant.

#### 6. How should the engine implement it?

##### Compute requests from a general rule

Replace the pitch-range table with a function of:

- absolute semitone;
- repeating line pattern;
- printed staff boundaries;
- gap-guide policy;
- exterior policy.

Use correct octave arithmetic for negative pitches. Convert the resulting semitone positions to LilyPond staff coordinates only after the musical geometry has been determined.

Each head should request line segments carrying at least:

- vertical position;
- ordinary-guide or group-line style;
- owning notehead/column;
- required horizontal coverage.

##### Prototype versus production

A **custom notehead stencil** is adequate for isolated-note prototypes. It is not a good production architecture: independently drawn lines will overlap, acquire inconsistent lengths, and ignore neighbouring heads and accidentals.

For production, use a **staff-level ledger collector and renderer**—either a dedicated custom spanner/grob or a substantial replacement for the native ledger spanner’s drawing logic.

The renderer should:

1. Collect requests from all relevant heads.
2. Resolve chord-head displacement and horizontal positions.
3. Combine compatible segments at the same height.
4. Share lines across chords and nearby notes where appropriate.
5. Preserve necessary breaks and shorten around accidentals.
6. Apply style consistently to each resulting segment.
7. Handle system breaks and spacing/extents deliberately.

Do not simply merge every nearby segment into one long line: that could accidentally create a temporary staff.

LilyPond’s stock `LedgerLineSpanner` does not offer a ready-made per-line style interface for this purpose. Its stencil can be replaced, but mixed styles plus collision-aware segmentation amount to custom ledger layout, not just another property assignment.

**Recommendation:** reuse native ledgers for the interim omission policy; prototype Option 3 independently; then implement its production version as a coordinated staff-level ledger layer. Suppress native lines wherever that layer takes responsibility, so the two systems cannot double-draw or disagree.

## Argon (`gemini-4-argon`)

Here is an evaluation and set of recommendations for your ledger-line models.

---

##### 1. Evaluation of the Three Options & Precedent

**Your reading of the options is exact.** However, they are best understood not as three separate modes, but as two orthogonal rules: how to handle the *inter-group gap* (C-ledgers vs. none) and how to handle *extrapolated groups* beyond the staff (uniform grid vs. octave-repeating pattern).

**Is Option 3 sound?**
Yes, because **uniform ledgers break octave-equivalence**. In 4-369, inside the staff, C (12) is in an open gap and D♯ (15) is on a line. Under LilyPond’s default rule (Options 1 & 2), high C (24) is suddenly *on a ledger line*, and high D♯ (27) is on the *second* ledger line. The visual grammar inverts outside the staff. Option 3 preserves octave-periodic reading everywhere.

*   **Strengths:** Preserves pitch-class visual identity across all octaves; eliminates ledger-counting by chunking lines into familiar groups.
*   **Risks:** **The "floating island" effect.** If you *only* draw the two lines sandwiching a remote note without connecting back to the staff, the eye cannot easily judge *which* octave the island belongs to, nor which part of the group those two lines represent (e.g., is a 2-line fragment the bottom two or top two lines of 4-369?).
*   **Precedent:** Very strong in alternative notations (see [Music Notation Project](https://musicnotation.org/)):
    *   **Clairnote & Twinline:** Ledger lines explicitly repeat the octave line-skipping pattern rather than continuing a uniform grid.
    *   **Klavarskribo:** Uses local "on-demand" 2- and 3-line group fragments for extreme registers, distinguishing C with a short tick or dashed line.
    *   **Traditional engraving:** Analogous to **ossia staves** or temporarily widening the `StaffSymbol` (via `\stopStaff` / `\startStaff`) for extreme passages rather than stacking 6+ ledger lines.

**Recommendation:** Adopt the octave-repeating logic of Option 3, but refine how many lines are shown (see Q2).

---

##### 2. Option 3’s Details

*   **How many lines to show?** 
    *   *Rule:* Fill in all lines of the next group **from the side nearest the staff out to the note, plus the line immediately beyond the note if the note sits in an internal space of that group.**
    *   *Why:* In 4-369, if a note is at −4 (between −3 and −6), drawing −3 and −6 works because −3 is the group's top edge. If the note is at −7 (between −6 and −9), drawing *only* −6 and −9 creates an ambiguous 2-line island; you must draw −3, −6, and −9 so the reader sees the complete 3-line group and knows the note is in the bottom space.
*   **Notes beyond the whole next group (2+ octaves out):** 
    *   Draw all lines of the skipped intermediate group(s) completely, then apply the rule above to the target group. (In practice, anything beyond one full extra group should use an $8^{va}$ bracket, just as in standard notation).
*   **The gap beyond the staff:** 
    *   **Must match the internal gap rule.** The spaces around semitones 0 and 24 are geometrically identical to the middle-C gap around 12.
*   **Visual styling:**
    *   **Thickness:** Matches normal staff lines (`1.0 × staff-line-thickness`), which is naturally thinner than LilyPond’s default ledger lines (`1.3–1.5×`).
    *   **Length:** Slightly wider than a standard ledger (`0.4` to `0.5` notehead widths overhang on each side, vs. standard `0.25`), so they read as "mini-staff fragments."
    *   **Dashed/Grey?** Keep **group lines solid black** for crisp sight-reading. If a notation *does* use a gap ledger (like C in 3-48), make the **gap ledger** standard-short (or dashed) and the **group lines** long-and-thin, visually separating C-markers from structural group lines.
*   **Note on a line vs. in a space:** 
    *   No difference in notehead style. If a note is at −1 or −2 (in the gap, leaning against −3), draw −3. If at −3 (on the line), draw −3. If at −4 (in the space), draw −3 and −6.

---

##### 3. The Settings (UI Presentation)

Yes, treat them as **two independent, orthogonal settings**. Any staff pattern is defined over one octave (12 semitones): some pitch classes have **group lines**, some are in the **gap**. Every octave above and below the staff simply repeats this 12-semitone template.

Present them to the designer in two short controls:

1.  **Between line groups (C gaps):**
    *   `No ledgers` *(for tall noteheads like 4-369)*
    *   `Standard short ledger(s)` *(for 3-48 and 3-3579)*
2.  **Beyond the staff:**
    *   `Uniform ledger grid` *(LilyPond default: ledgers every staff space)*
    *   `Repeat staff-line groups (standard ledgers)` *(octave-periodic, standard length)*
    *   `Repeat staff-line groups (wide mini-staff lines)` *(Option 3)*

---

##### 4. Resolving the 4-369 Edge Inconsistency

**Why it happened:** Your lookup table currently stops at 0 and 24, handing control at −1 and 25 back to LilyPond’s uniform grid, which assumes position 0 and 24 are valid ledger positions.

**How to fix it immediately:**
In 4-369, **positions $12k$ (..., −12, 0, 12, 24, 36, ...) are gap centers and must never receive a ledger line.** 
*   **In the meantime (before building custom stencils):** Do not fall back to LilyPond's default rule outside 0–24. Instead, generate your `ledger-positions` table programmatically for all pitches (e.g., −24 to 48) by filtering out all $12k$ positions.
*   Under that clean periodic rule (Option 2/3 hybrid with standard ledgers):
    *   **0, 1, 2 (C, C♯, D) and 22, 23, 24 (A♯, B, C):** `none`
    *   **−1, −2, −3 (B, A♯, A):** `(-3)`
    *   **25, 26, 27 (C♯, D, D♯):** `(27)` (or `(27 30)` for 28/29 under Option 3).

---

##### 5. Mock-ups to Build

Generate a single comparison sheet across **4-369** and **3-48** at two staff sizes (`16pt` ensemble and `20pt` standard) showing five test phrases:

1.  **Chromatic scale across the bottom edge (semitones 4 down to −10):** Tests the visual handoff from the bottom line (3), through the gap (2, 1, 0, −1, −2), onto the first line of the lower group (−3), and through its internal spaces (−4 to −9).
2.  **Arpeggiated octave chords (C-major and A-major across 4 octaves, −12 to 36):** Tests whether pitch classes look identical in every octave.
3.  **Close cluster chords in the lower group (e.g., [−2, −4] and [−3, −7]):** Tests whether extra sandwiching lines (−6, −9) collide or look cluttered on a shared stem.
4.  **Beamed 16th-note runs in the next group (−3 to −9):** Tests whether longer/thinner "group lines" on adjacent sixteenth notes merge into a helpful continuous mini-staff or an awkward broken line.
5.  **Unaccompanied leap from inside the staff to the far edge of the next group (e.g., 15 leap to 32):** Tests the "floating island" risk at a glance.

---

##### 6. LilyPond Engine Implementation

**Do not use a custom `NoteHead.stencil`**, because chords and tightly spaced neighboring notes will overdraw ledgers at different horizontal offsets without merging them.

**Recommended approach: Override `Staff.LedgerLineSpanner.stencil` with a custom Scheme callback.**

LilyPond’s `LedgerLineSpanner` already collects all `note-heads` in the system and knows their horizontal positions and columns. By replacing its stencil callback, you keep chord and neighbor merging intact while gaining full control over each individual line's length, thickness, and style:

1.  **Store the pitch/position table in a custom context or grob property** (e.g., mapping each `staff-position` to a list of `(ledger-pos . style)` pairs, where `style` is `'gap-ledger` or `'group-line`).
2.  **In the custom `LedgerLineSpanner` stencil callback:**
    *   Extract the `note-heads` grob array from the spanner (`(ly:grob-object spanner 'note-heads)`).
    *   Group noteheads by `NoteColumn` (or horizontal X-extent overlap for adjacent notes).
    *   For each column, take the **union** of the required ledger positions across all noteheads in that chord.
    *   For each required ledger position, look up its style:
        *   If `'gap-ledger`: draw with `ledger-line-thickness` and standard `length-fraction` (0.25 overhang).
        *   If `'group-line`: draw with `staff-line-thickness` (1.0) and wide `length-fraction` (0.45–0.5 overhang). If adjacent note columns both require the same `'group-line` and are closer than a threshold (e.g., `1.5` staff spaces), optionally bridge their X-extents into a single continuous segment.

*(Alternative quick path: If you find in mock-ups that standard ledger thickness/length is actually sufficient once the positions themselves are octave-periodic, you don't even need a custom spanner—LilyPond’s native `StaffSymbol.ledger-positions` accepts an arbitrary list of positions along with a custom `StaffSymbol.ledger-extra` function).*

## The brief

### Consult: ledger-line models for chromatic staves whose line groups repeat by octave

#### Context

A browser tool designs chromatic staff notations (one staff position per
semitone) and exports them to LilyPond through a LilyPond extension (the
"engine"). Semitone 12 is middle C and the middle of the staff. A staff is
a set of pitch classes that carry a line, and its engraved staff is that
pattern over the two octaves centred on the middle, so the lines come in
**groups**, one group per octave, with a wider **gap** between groups:

| Notation | Lines (semitones) | Spacing within a group | Gap between groups | Notehead |
|---|---|---|---|---|
| 4-369 (kites, or ovals tilted 45°) | 3 6 9 · 15 18 21 | 3 (one staff space) | 9 → 15, 6 semitones (2 staff spaces) | 4 semitones tall |
| 3-48 (ovals) | 4 8 · 16 20 | 4 (one staff space) | 8 → 16, 8 semitones (2 staff spaces) | 3 semitones tall |
| 3-3579 (ovals) | 3 5 7 9 · 15 17 19 21 | 2 (one staff space) | 9 → 15, 6 semitones (3 staff spaces) | 3 semitones tall |

Below the staff the next group down would be the same pattern an octave
lower (4-369: −9 −6 −3; 3-48: −8 −4; 3-3579: −9 −7 −5 −3), and above it an
octave higher (4-369: 27 30 33; 3-48: 28 32; 3-3579: 27 29 31 33).

**What the tool does today.** The tool's preview draws octave chords for
semitones 0–24. For those pitches the export writes a table giving each
semitone exactly the ledgers the preview draws (overriding LilyPond's
`NoteHead.ledger-positions` per head, keyed by pitch). Any other pitch keeps
LilyPond's own rule: a ledger at every staff space beyond the outer line,
out to the note. The per-notation ledger settings today:

- 4-369 (since yesterday): no ledgers at all in the preview, so the table
  is empty for 0–24, because the designer judges that a 4-semitone
  notehead in the 6-semitone gap between the groups needs no ledger (it
  is always within 3 semitones of a line, and the gap reads at a glance).
- 3-48: one ledger at C (semitone 0, 12, 24), for B, C, C♯ and D: the
  gap's middle line.
- 3-3579: the B ledger (11) for C, and the C♯ ledger (13) for C♯.

**What is engraved (measured from LilyPond, single notes):**

4-369 (ledger semitones):

| Note | −12 | −9 | −6 | −3 | −2, −1 | 0 | 1…23 | 24 | 25, 26 | 27…29 | 30…32 | 36 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Ledgers | −12 −9 −6 −3 0 | −9 −6 −3 0 | −6 −3 0 | −3 0 | 0 | none | none | none | 24 | 24 27 | 24 27 30 | 24 27 30 33 36 |

So yesterday's change left an inconsistency at the table's edges: C one
staff space below the bottom line (0) and above the top line (24) gets no
ledger, while the B just below it (−1) and the C♯ just above (25) get a
ledger at the C position from LilyPond's rule.

3-48: B C C♯ D (−1…2, 11…14, 23…26) take the C ledger; 27…30 take 24 28;
31…34 take 24 28 32; below, −3…−6 take 0 −4, −7…−10 take 0 −4 −8.

3-3579: C takes the B ledger and C♯ its own, in every octave; below the
staff −2 and −1 take −1 1, −4 and −3 take −3 −1 1, and so on, a ledger every
2 semitones; above, 25 takes 23 25, 27 takes 23 25 27, and so on.

#### The operator's thinking

"I thought that we might need multiple options here: one option would have
ledgers according to the default rule. Another option would allow ledgers
to sometimes be omitted in certain situations (like when in between staffs
for 4-369). For now, I think that's the way to go, but I am also mindful
that our notehead/staffing models (including 4-369, 3-48, and 3-3579) could
also have a different kind of model for ledger lines: where we always
include a longer/thinner ledger line where the closest staff line would
exist when the notehead is closer to where that next staff line would be
than an existing visibly displayed staff line. And we would show two
longer/thinner ledger lines if the notehead happens to be between that
first staff line and a second staff line. In other words, we would try to
show just enough of the next group of staff lines that the musician would
see where the notehead falls in the next group."

The tool's reading of that, to check:

- **Option 1, the default rule:** ledgers continue the staff's spacing,
  in the gap between groups and beyond the staff (what LilyPond does
  beyond the staff today).
- **Option 2, the default rule with ledgers omitted in the gaps between
  groups** (4-369's choice), and the default rule beyond the staff.
- **Option 3, "the next group":** treat the staff as repeating every
  octave. Inside a gap, the gap's own rule (ledgers or none). Beyond the
  outer line, when a note is closer to where the next group's nearest line
  would be than to the last drawn line, draw that line, distinctively
  (longer and thinner than an ordinary ledger); when the note lies between
  that line and the next one of the group, draw both, so the reader sees
  which space of the group the note is in. Example, 4-369 below the staff:
  C at 0 lies midway between the line at 3 and the would-be line at −3, so
  it takes nothing (or a gap ledger); B at −1 takes a "group line" at −3;
  G♯ at −4 takes group lines at −3 and −6.

The operator expects mock-ups before anything is built, and suspects the
engine needs work: LilyPond draws all ledgers of a staff with one
thickness and length (its LedgerLineSpanner), so lines of another style
would need the engine to draw them itself.

#### Questions

1. **Is the reading of the three options right**, and is Option 3 a sound
   idea for these notations? What are its strengths and its risks for a
   reader (sight-reading speed, telling a group line from a staff line or
   an ordinary ledger, notes far beyond the staff)? Is there precedent in
   chromatic notations (Klavarskribo, Clairnote, Express Stave, Twinline,
   6-6 Tetragram or others), or in traditional engraving (e.g. 8va-style
   alternatives, cue staves), that bears on it?
2. **Option 3's details.** Should it show only the nearest one or two
   lines of the next group, or every line from the staff out to the note
   (the next group's lines, and the group after that's)? When the note is
   beyond the whole next group, what then? Does the gap beyond the staff
   (between the staff's outer group and the next group) follow the same
   gap rule as the gaps inside the staff? How should the group lines look
   (how much longer and thinner than a ledger; dashed or grey?), and should
   a note on a group line be drawn differently from one in its space?
3. **The settings.** Are these independent choices (a gap rule: ledgers or
   none; a beyond-the-staff rule: ordinary ledgers or the next group), and
   how would you present them to a notation designer in a few words?
4. **The edge inconsistency** in 4-369 today (C at 0 and 24 with no ledger,
   B at −1 and C♯ at 25 with a ledger at the C position): which option
   resolves it best, and what should 4-369 do in the meantime?
5. **Mock-ups.** What cases should the mock-ups show to decide between the
   options (which notes, chords, staves, sizes)?
6. **The engine.** How would you implement Option 3's lines in LilyPond
   (a custom stencil on the note head, a separate grob, the ledger spanner
   with per-line properties), keeping ledgers of chords and neighbouring
   notes coherent?

Please answer each question in turn, concisely, with a recommendation.
