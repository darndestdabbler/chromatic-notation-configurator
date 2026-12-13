# Lines beyond the staff: the third consult

**Date:** 2026-12-12 (session 93, during the operator's review).
**Follows:** [the first consult](ledger-models-consult.md) (session 91), [the
second](ledger-models-consult-2.md) (session 92), and the design under review,
[`lines-beyond-the-staff-design.md`](lines-beyond-the-staff-design.md).
**Asked because** the operator's review form
([`lines-beyond-the-staff-review.form.json`](lines-beyond-the-staff-review.form.json),
completed 2026-12-12) left four points open and asked for Sol and Argon on
"anything that still has questions or ambiguity".

Coordinates are the Configurator's semitones, **12 the staff's middle**.

## What the operator's review settled, and what it opened

Settled (design §10): one nominal head for a notation, the mean of its twelve
heads (point 2); the Staff step's strip (point 5); the export's names and that
*like ledgers* needs no new engine (point 6); key-signature marks keep their
ledgers (point 7); all four reference notations continue their line groups
with the defaults (point 8, where the operator's answer, "continuous staff
lines for each of them", is the proposal).

Opened:

1. **Gap guides and the reveal** (point 1): "I think that should be
   configurable", with illustrations; and, on point 2, "I'm not sure that the
   next-most-outer group of lines should show at all when the notehead touches
   a more internal group of lines."
2. **Floating** (point 3): the operator set aside the tolerance and put the
   question as whether notes can be **told apart**: "The more important
   consideration is distinguishing notes."
3. **Words and where the settings live** (point 4): the operator proposed new
   terms (*Staff Core*, *Staff Periphery*, *Run* or *Staff Group*, the
   *Continuous Staff*), and asked whether the settings should be split as the
   core staff and everything that is not.
4. **Illustrated settings.**

While the consult ran, the operator added: "lots of these things should be
configurations, rather than settled things. My default rules are really what
I regard as rules of thumb for my own notation guidance. Other notationists
may think differently."

## How it was run

One brief (reproduced at the end) went to two models at the same time, with
four images: `decision-guides.png`, `decision-float.png`,
`editor-staff-1440.png` and `editor-ledgers-1440.png` (in
[`lines-beyond-the-staff-mockups/shots/`](lines-beyond-the-staff-mockups/shots/)).
The script, `consult.mjs`, is kept untracked with the brief and the replies in
`.dabbler/scratch/lines-beyond-the-staff-consult/`.

- **Sol:** `gpt-6.1-sol` (OpenAI, reasoning effort high, background mode).
- **Argon:** `gemini-4-argon` (Google).

Both replies are reproduced verbatim below, their headings moved down to sit
under this document's.

## Synthesis

### Where they agree

- **A gap guide the notehead touches should hold back the next group, by
  default, on Oval-3-48 and Oval-3-3579, and it should be a setting.** On
  Oval-3-48, B to D (−1 to 2, and 23 to 26 above) take only their C guide; the
  group −4 −8 appears from A♯ at −2, and 28 32 from D♯ at 27. On Oval-3-3579,
  C and C♯ (0, 1, 24, 25) take only their guides; the groups appear from B at
  −1 and D at 26. The same rule above and below: the asymmetry in pitches is the
  heads' pitch point, not a second rule.
- **Drop the tolerance as a question.** Contact is judged in whole semitones
  (every head edge in these notations falls on one); a numerical tolerance
  stays inside the code only.
- **The operator's aim, telling notes apart, is right**, and both turn it into
  contact: whether the head touches (sits on, hangs from, is crossed by) a
  drawn line or guide, or touches none.
- **Words:** *line group* for a set of evenly spaced lines (not *run* or
  *sequence*, which read as melody); keep *gap guides*; keep the operator's
  *core* as the idea, without *independent*/*dependent* or *periphery*.
- **Where:** put the continued lines and the gap guides **together in one
  step**, since they interact, with the fixed staff in its own step.
  Argon puts gap guides first in it, since the reveal depends on them.
- **Pictures** for the guide choice (Oval-3-48 just past the staff), for the
  lone floater on 4-369 (C at 0 beside C at 12), for whole group against one
  line, and for joined against separate lines. Argon: inline side-by-side
  cards under the choice rather than a popup.

### Where they differ: 4-369's C at 0 and 24

On Kite 4-369 and Oval-4-369 (no gap guides), C at 0 is the one note in the
gap below the staff whose head touches no line, as C at 12 is in the staff's
own middle gap.

- **Sol: C at 0 takes nothing**, repeating the staff's own spelling at 12;
  the group −3 −6 −9 appears from B at −1, whose head reaches −3. Keep the
  geometric rule as a fallback for notations without a defined spelling.
- **Argon: C at 0 takes the group.** At 12 the note floats in an *enclosed*
  gap, between 9 and 15; at 0 the gap is open below, and a beginner cannot
  easily tell C from D, which hangs from the line at 3. Offer the bare floater
  as a toggle, not as the default.

The operator's review had written: "My 4-369 has an optional floating
notehead at 0 (or an optional ledger line), but it is perfectly OK because no
other notehead floats like that."

### One setting, three choices

Prototyped in `rule.js` and checked over semitones −26 to 50 on the four
notations, the two consultants' rules and the design's first trigger reduce
to one choice for a note in the gap past the last line drawn. The next group
(or line, under *one line at a time*) comes in when the notehead:

- **(a) leaves the last line**: the design's first trigger. Ignoring gap
  guides, a head that touches the last line waits, any other takes the group.
  (Its *at least as near the next line* test changes no pitch in the four
  notations once (c)'s *reaches* is part of every choice: a head that touches
  the last line is never nearer the next.)
- **(b) touches neither the last line nor a gap guide**: as (a), but a guide
  the head touches holds it back, as both consultants recommend for the ovals.
- **(c) reaches the next group**: its head touches the next group's first
  line. Sol's spelling for 4-369.

Every choice also brings in the group once the head reaches it. In the four
reference notations: (a) and (b) differ only on Oval-3-48 (B to D, −1 to 2
and 23 to 26) and Oval-3-3579 (C and C♯, 0, 1, 24, 25), in every octave;
(b) and (c) differ only on Kite 4-369 and Oval-4-369 (C at 0 and 24, in every
octave). `decision-trigger.png` draws them.

### What goes back to the operator

A second review form,
[`lines-beyond-the-staff-review-2.form.json`](lines-beyond-the-staff-review-2.form.json):
the three-way setting and its default, the words, the merged step
(`decision-steps.png`), the pictures under the choices, and which of the
decisions already made should become settings too, given the operator's note
that their defaults are rules of thumb.

## Sol's reply

#### 1. Let gap guides delay the next group—by default

For **3-48 and 3-3579, I favour the illustrated alternative**: use the notation’s established gap spellings without also adding an outer group. Those guides already provide deliberately designed pitch landmarks.

Make this configurable:

**When a note touches a gap guide**
- **Use the gap guide without extra staff lines**
- **Also show the continued staff lines**

Default: **Use the gap guide without extra staff lines**, for both notations.

Importantly, implement the first choice as an **exemption from both reveal tests**, until the head reaches the next staff group—not merely by substituting the guide into the distance calculation. On 3-48, pitch **26** touches guide **24**, but is equally distant from 24 and the next staff line, 28. Reapplying the midpoint rule would reveal the group at 26, contrary to the illustrated alternative.

##### Concrete results

Call the first continued groups:

| Notation | Below | Above |
|---|---|---|
| 4-369 | −3, −6, −9 | 27, 30, 33 |
| 3-48 | −4, −8 | 28, 32 |
| 3-3579 | −3, −5, −7, −9 | 27, 29, 31, 33 |

Moving outward through the first gap, these are the **first pitches requiring those whole groups**:

| Notation | Current geometric rule; guides ignored | Touched guides exempt the note |
|---|---:|---:|
| 4-369, without optional C guide | below **0**; above **24** | unchanged |
| 3-48 | below **2**; above **23** | below **−2**; above **27** |
| 3-3579 | below **1**; above **24** | below **−1**; above **26** |

Thus, under my recommended guide setting:

- **3-48:** −1, 0, 1, 2 take only guide **0**; 23, 24, 25, 26 take only guide **24**. Pitch −2 starts the lower group; 27 starts the upper.
- **3-3579:** 0 and 1 use their pictured guides **−1 and 1**; 24 and 25 use **23 and 25**. Pitch −1 starts the lower group; 26 starts the upper.
- Other pitches between these spellings and the fixed staff need no continued group.

Once a group has appeared, retain the intervening groups as the note moves farther outward, applying the rules again at later gaps.

The **principle should be identical above and below**. The numerical asymmetry follows from heads spanning pitch −2 to pitch +1; it is not a reason for separate settings.

#### 2. Distinguishing notes is the objective—not yet an algorithm

The operator is right about the objective. A head can be entirely clear of a line and still be easy to identify. Conversely, two ledgered notes can remain difficult to distinguish.

But “same relationship to the lines as a neighbour” is not a sufficient universal reveal rule.

##### Three difficulties

1. **The relationship needs defining.** Exact vertical distances distinguish almost every pitch, making the test unhelpful. Categories such as “through” and “touching none” collapse distinctions readers actually use.
2. **The decision is circular.** Without the lower group, 4-369’s 0 and −1 both float. After giving −1 its group, 0 becomes the unique floater. A rule must choose the spellings together, not independently ask whether each note resembles its neighbour.
3. **Adjacent pitches are insufficient.** Alternating hollow and solid heads distinguish consecutive pitches, but not pitches two semitones apart. The operator’s Muto example exposes precisely this weakness.

##### Applying a contact-only test

If guides are **ignored**, adding continued groups cannot solve all the supposed ambiguity:

- **3-48:** heads at **−1 through 2** touch neither line −4 nor line 4. Likewise **23 through 26** touch neither 20 nor 28. Even drawing both bordering groups leaves all four with “touching none.”
- **3-3579:** **0 and 1** touch neither −3 nor 3; **24 and 25** touch neither 21 nor 27. Again, adding groups does not distinguish them by contact alone.
- **4-369:** there is only one non-contact position between the bordering groups: **0**, or **24** above. This genuinely supports a unique-floater spelling.

If guides **count**, the intended distinctions become available:

- 3-48’s four heads meet the C guide at the top edge, at two different interior heights, and at the bottom edge.
- 3-3579’s C and C♯ meet their respective guides at different interior heights.

Therefore even “through” must distinguish those interior heights. This is a small visual vocabulary, not just a binary contact test.

##### My recommended rule

Use **notation-defined gap spellings**, validated against the notation’s internal octave gap:

> Preserve the notation’s ordinary spelling through an outer octave gap. Begin the next continued group when the head reaches that group. Permit explicitly approved guide-free gap positions.

For these three notations, that produces:

- **4-369:** **0 takes no line**; the lower group starts at **−1**. Above, **24 takes no line**; the upper group starts at **25**.
- **3-48:** guide-only spellings at **−1…2** and **23…26**; groups start at **−2 / 27**.
- **3-3579:** guide-only spellings at **0, 1** and **24, 25**; groups start at **−1 / 26**.

If 4-369 uses its optional C ledger, 0 and 24 take that guide instead of nothing.

**Yes: I would let C at 0 take nothing.** This repeats the established internal spelling at 12. “Nothing” means no line required by that note itself; joined extensions required by neighbouring notes may still be visible nearby.

This is a revision of the earlier geometric recommendation. Keep the float-or-midpoint rule as a **fallback for notations without defined gap spellings**. Approved gap spellings must override it; merely adding a distinguishability test alongside it would still make floating C reveal the group.

I would not expose a tiny floating-clearance threshold. Specify nominal contact consistently, with a numerical tolerance for implementation—not as a reader-facing preference.

The uncertainty is perceptual: a unique floater is logically identifiable, but beginners may still read it slowly. Trained readers may prefer more reference lines. Test isolated notes, melodies and octave identification. Fixed semitone geometry preserves vertical interval distances even when the surrounding reference lines change.

#### 3. Terminology

| Part | Recommended wording |
|---|---|
| Always-visible lines | **Fixed staff** |
| As-needed continuations outside it | **Staff extensions** |
| One evenly spaced set | **Line group** |
| Short ledgers within octave gaps | **Gap guides**, explained as “short ledger lines in the gaps” |

Of the operator’s proposals:

- **Staff core** is worth keeping as an explanatory synonym: “the fixed staff, or staff core.” It expresses the conceptual distinction well.
- **Staff group** is also sound; I slightly prefer *line group* because it names what is grouped.
- Avoid *independent/dependent*: readers must learn what the independence concerns.
- Avoid *sparse periphery*: accurate technically, opaque initially.
- Avoid *run* and *sequence*: both suggest notes or an ordering rather than a visible bundle.
- Use *split staff* only to describe the layout. It should not define the general object: a custom fixed staff need not contain exactly two evenly spaced groups.

The continuous-staff model is useful documentation for designers. Beginners need not learn it—or learn that staff extensions are “ledger lines.”

#### 4. Put the interacting settings together

I would **move the continuation controls out of the initial Staff step and combine them with gap guides**, rather than keep the proposed split across distant pages.

Keep everything under the broader **Staff** heading:

1. **Notehead height**
2. **Fixed staff** — line pitches, groups, fixed extent
3. **Pitch** — pitch point within the head
4. **Extra lines and gap guides**
   - **Gap guides:** None / Regular spacing / Custom; guide positions and triggering pitches
   - **Outside the fixed staff:** Ordinary ledger lines / Continue the staff pattern
   - **Add extensions:** Whole groups / One line at a time
   - **When extensions appear:** notation’s gap spellings, or geometric fallback; illustrate any approved guide-free position
   - **When a guide is touched:** guide alone / continued lines too
   - **Extension appearance:** Like staff lines / Like ledger lines / Custom

Use progressive disclosure so irrelevant controls disappear. The fixed staff and optional guides remain conceptually distinct, but their interaction is configured in one place. The exported policy should be shared by LilyPond and Trainer, not independently reinterpreted.

#### 5. Pictures that earn their space

Most important:

- **Guide alone versus guide plus group:** show 3-48 at **−2…3** and **22…27**, including **26**, where a naïve midpoint implementation differs. Also show 3-3579 at **−1…2** and **23…26**.
- **Unique floater versus early extension:** 4-369 at **−1, 0, 1**, alongside the internal **11, 12, 13**; likewise **23, 24, 25**.
- **Whole group versus one line:** use notes successively entering and crossing a continued group—not only notes deep outside the staff.
- **Joined staff extensions versus separate ledgers:** show the same short phrase, including one note that does not itself require the extension.

Show both upper and lower boundaries, at normal reading size. For reveal decisions, separate the note examples enough that joined extensions do not hide which note requires which lines. Label semitone numbers in designer help, and highlight only the lines that change.

I would replace the near-identical threshold panels with these actual spelling decisions. They demonstrate consequences the operator can meaningfully judge.

## Argon's reply

Here is my evaluation of the four open points.

---

#### 1. Gap guides and the reveal

**Yes, a gap guide that the head touches should count as the note’s landmark by default.** 

The operator’s second comment hits the exact visual issue in Image 1: *"I'm not sure that the next-most-outer group of lines should show at all when the notehead touches a more internal group of lines."* 

Inside the staff’s middle gap (around 12), a student learns to read B, C, C♯, and D on **3-48** solely by how the notehead sits on, crosses, or hangs from the C gap guide, without needing the lower staff lines (4, 8) to frame it from below when reading down from the upper lines, or vice versa. Drawing the outer continued group (−4, −8) while the note is still anchored to its C guide at 0 creates two competing visual systems at once: a local ledger landmark *and* a distant framing group. Letting the gap guide anchor the note is cleaner, saves ink, and makes the outer gap behave identically to the inner gap.

Because there is a real pedagogical trade-off—minimalist reading (anchored by the guide) versus strict octave-tunnel framing (always bounding the gap)—it is right to make this configurable.

* **Setting name:** *When a note in the gap has a gap guide* (only shown when both continued groups and gap guides are active).
* **Choices:** 
  1. **Wait until the note passes its gap guide** *(Default for 3-48 and 3-3579)* — The gap guide anchors the note; the next line group only appears once the note leaves the guide behind.
  2. **Show the next group anyway** — The next line group appears as soon as the note clears the staff, enclosing the gap guide between the two groups.
* **Above vs. below:** The rule does **not** differ above and below the staff, though the pitch triggers are asymmetric on 3-48 and 3-3579 because their 2/3 pitch point extends the head 2 semitones below the pitch and 1 semitone above. Applying the identical geometric rule ("does the head touch a line/guide, or has it cleared it toward the outside?") naturally handles both directions:
  * **3-48 below:** D (2) through B (−1) touch or use the guide at 0; A♯ (−2, head −4 to −1) reaches −4 and triggers the **−4, −8** group.
  * **3-48 above:** B (23) through C♯ (25) use the guide at 24; D (26) takes its guide at 24, and because its head (24 to 27) is past the guide and halfway between 24 and 28, it triggers the **28, 32** group (or at D♯ 27 if D's touch on 24 holds it back—see Question 2).
  * **3-3579 below:** C♯ (1) and C (0) touch the guide at 1; B (−1, head −3 to 0) touches **−3**, triggering **−3, −5, −7, −9**.
  * **3-3579 above:** C (24) and C♯ (25) touch their guides (23, 25); D (26, head 24 to 27) touches **27**, triggering **27, 29, 31, 33**.

---

#### 2. The operator’s principle: "distinguishing notes" vs. "floating"

The operator’s insight is fundamentally sound: **0.05 vs. 0.25 staff spaces is a continuous rendering artifact, whereas chromatic notation is a discrete grid of semitones.** In every notation here, notehead edges land on integer semitones. Therefore, a fine spatial threshold is the wrong mental model.

However, replacing the geometric contact test ("does the head touch an existing line?") with a pure **Distinguishability Rule** exposes a critical edge case on **4-369**.

##### Can it be stated as a computable rule?
Yes. Define each pitch’s **contact state** relative to the currently drawn lines and guides as an ordered tuple: `(nearest_line_id, relation)`, where `relation` is one of:
* `centred_on` (0 offset)
* `straddling_above` / `straddling_below` (line passes through the upper/lower third of the head)
* `sitting_on` / `hanging_from` (head edge touches the line’s semitone position)
* `floating` (no contact with any drawn line)

**The Distinguishability Rule:** Working outward from the staff one semitone at a time, a pitch triggers the next line group if and only if its contact state with the already-drawn lines is `floating` **and** an adjacent pitch (one semitone nearer the staff) is also `floating`, **or** when the notehead directly makes contact with the first line of the new group. (If you leave notehead fill/colour out of the state, the rule remains structural; if you include hollow/solid alternation, adjacent floating notes are technically distinct by colour alone, which the operator rightly notes is weaker).

##### Applying this across the three notations:

| Notation | Direction | Gap guides ignored | Gap guides count as landmarks |
| :--- | :--- | :--- | :--- |
| **4-369** *(head ±2)* | **Below** (last line 3) | D (2) hangs from 3.<br>**C (0, head −2..2) floats alone → NO LINES.**<br>B (−1, head −3..1) touches −3 → **triggers −3, −6, −9**. | *(Same — no gap guides by default)* |
| **4-369** *(head ±2)* | **Above** (last line 21) | A♯ (22) sits on 21.<br>**C (24, head 22..26) floats alone → NO LINES.**<br>C♯ (25, head 23..27) touches 27 → **triggers 27, 30, 33**. | *(Same)* |
| **3-48** *(head −2..+1)* | **Below** (last line 4, guide 0) | D♯ (3) hangs from 4.<br>D (2, head 0..3) floats; C♯ (1, head −1..2) would also float → **D (2) triggers −4, −8**. | D (2), C♯ (1), C (0), B (−1) each have a unique contact relation with the guide at 0.<br>A♯ (−2, head −4..−1) touches −4 → **triggers −4, −8**. |
| **3-48** *(head −2..+1)* | **Above** (last line 20, guide 24) | A (21) straddles 20; A♯ (22) sits on 20.<br>B (23, head 21..24) & C (24) both float → **B (23) triggers 28, 32**. | B (23), C (24), C♯ (25), D (26, sits on 24) each have unique contact with guide 24.<br>D♯ (27, head 25..28) touches 28 → **triggers 28, 32**. |
| **3-3579** *(head −2..+1)* | **Below** (last line 3, guides 1, −1) | D (2) hangs from 3.<br>C♯ (1) & C (0) both float → **C♯ (1) triggers −3, −5, −7, −9**. | C♯ (1) & C (0) contact guide 1.<br>B (−1, head −3..0) touches guide −1 *and* line −3 → **triggers −3, −5, −7, −9**. |
| **3-3579** *(head −2..+1)* | **Above** (last line 21, guides 23, 25) | A♯ (22) sits on 21.<br>B (23) touches 21 (21..24).<br>C (24) & C♯ (25) float → **C (24) triggers 27..33**. | B (23), C (24), C♯ (25) contact guides 23/25.<br>D (26, head 24..27) touches 27 → **triggers 27, 29, 31, 33**. |

##### Should C at 0 (and C at 24) on 4-369 take nothing? Where does it go wrong?
**No—leaving C at 0 and C at 24 with no lines on 4-369 is dangerous for both beginners and trained readers, for a simple perceptual reason:**
* **C at 12 is in an *enclosed* gap** (bounded by line 9 below and line 15 above). The eye effortlessly judges "dead centre between two walls" without touching either wall.
* **C at 0 is in an *open* gap** (bounded by line 3 above, and empty white paper below). Without line −3 below it to close the gap, a beginner cannot easily tell whether a note hovering in open space below the staff is D (hanging just on the underside of line 3) or C (floating 1 semitone lower), especially when sight-reading at speed or when stems/beams pull the eye.
* Furthermore, if C at 0 takes no lines, it looks different from C at 12 (which is framed on both sides by three-line groups). Bringing in the **−3, −6, −9** group at C (0) restores the exact 6-semitone enclosed corridor (between 3 and −3) that makes C at 12 instantly readable!

**Conclusion on Point 2:** Drop the 0.05 staff-space threshold talk altogether—the operator is right that it is over-engineered. Instead, frame the rule cleanly in integer semitones: **a note beyond the staff needs a landmark. So long as its head touches the last staff line or a gap guide, it is anchored; the moment a note clears them into open space (or reaches the next line group), the next line group appears to frame it.** If the operator still wants the option for C at 0 on 4-369 to float free in open space without triggering −3, −6, −9, offer that as a specific toggle (*"Allow a single unanchored floating note outside the staff"*), rather than the default.

---

#### 3. Terminology

The operator’s conceptual framework (*Core* vs. *Periphery* of a continuous grid) is brilliant for understanding *why* the system works, but words like *"Independent Core"* and *"Dependent/Sparse Periphery"* read like academic systems theory. A beginner or casual designer will not guess what they mean at first sight.

Here is the sweet spot—keeping the operator’s best structural nouns while making the modifiers self-explanatory:

1. **(a) The fixed staff:** Keep the operator’s **"Core staff"** (or simply **"The staff"** in the main heading, explained in subtext as *"the fixed lines that are always drawn"*). Avoid *"Independent Core"*. *"Split staff"* is great for describing a 2-group staff specifically, if needed.
2. **(b) The lines beyond it:** **"Outer line groups"** or **"Extended staff lines"** (with helper text: *"the staff's line groups, drawn beyond the core staff as notes need them"*). Avoid *"Periphery"*—in UI design, "periphery" sounds like margins, clefs, or page borders rather than musical pitch lines.
3. **(c) A group of evenly spaced lines:** Keep the operator’s **"Line group"** (or **"Staff group"**). *"Line group"* is already used in your prototype (`Continue the staff's line groups`), requires zero explanation, and works whether a group has 2, 3, or 4 lines. (*"Run"* and *"Sequence"* sound melodic/temporal rather than vertical).
4. **(d) The short in-gap ledgers:** Keep **"Gap guides"** (or **"Gap ledgers"**). It immediately tells the user *where* they live (in the gaps) and *what* they do (guide the eye).

---

#### 4. Where the settings live

**Yes, merge them into two consecutive steps: one for the Core Staff, and one for Everything Outside/Between It.**

The operator is completely right: once a designer thinks of the staff as a repeating octave pattern of line groups, **outer line groups** and **gap guides** are two halves of the exact same question: *"How do we guide the eye in the spaces where the core staff has no lines?"* Because they interact directly (Point 1), splitting them across Step 2 and Step 4 with "Pitch" sandwiched in between forces the designer to flip back and forth.

##### Recommended Step Order & Sketch:
* **Step 1: Notehead height**
* **Step 2: Core staff** *(Where the permanent staff lines are)*
  * **Pattern:** `4–8` | `3–6–9` | `3–5–7–9` | `2–4–6–8–10` | `Custom`
  * **Staff lines on:** `[C] [C#] [D]...`
* **Step 3: Pitch** *(Clef/middle of the staff—or place right after Core staff)*
* **Step 4: Beyond & between the groups** *(or **"Outer lines & gap guides"**)*
  * **Section A: Gap guides** *(Short ledger lines inside the gaps, in every octave)*
    * **Gap guides:** `None` | `Regular spacing` | `Custom…` *(with the "At [C] show a guide when..." builder)*
  * **Section B: Beyond the core staff** *(When notes go above or below the staff)*
    * **Lines beyond the staff:** `Continue the staff's line groups` | `Ordinary ledger lines`
    * **Show the next line group:** `A whole group at a time` | `One line at a time`
    * **When a note has a gap guide:** *(shown only if Gap guides ≠ None and "A whole group" is selected)*
      * `Wait until the note passes its gap guide` | `Show the next group anyway`
    * **Outer line style:** `Like the staff lines (joined)` | `Like ledger lines (short)` | `Custom…`

*(Putting **Gap guides** first in Step 4 is intentional: you define whether the notation has gap guides before you answer how the outer line groups interact with them.)*

---

#### 5. Illustrations

Three settings in Step 4 carry visual nuance that words alone cannot convey. Instead of popups that hide the choices, use **compact inline side-by-side cards** (or a hover/click `"See difference"` drawer right below the buttons) showing 3–4 notes:

1. **Lines beyond the staff (`Continue the staff's line groups` vs. `Ordinary ledger lines`):**
   * *Picture:* On **4-369**, show notes **C (0), A (−3), F♯ (−6)** below the staff. Left panel shows standard 2-semitone ledgers stacking up; right panel shows the clean 3-line group (−3, −6, −9) appearing together.
2. **Show the next line group (`A whole group at a time` vs. `One line at a time`) + Line style (`Like the staff lines` vs. `Like ledger lines`):**
   * *Picture:* The two beamed melodic strips you already have at the bottom of Image 3 (`editor-staff-1440.png`) are superb—keep them live-updating right under these controls so clicking `One line at a time` or `Like ledger lines` immediately updates that melodic passage.
3. **When a note has a gap guide (`Wait until the note passes its gap guide` vs. `Show the next group anyway`):**
   * *Picture:* Use the exact comparison from **Image 1 (Oval-3-48 below the staff)**, cropped to just 5 notes: **D♯ (3), D (2), C (0), B (−1), A♯ (−2)**. 
   * In the *"Wait"* card, D, C, and B show only their short C guide at 0, and the −4/−8 lines snap in at A♯ (−2). 
   * In the *"Show anyway"* card, the −4/−8 lines extend all the way under D, C, and B alongside the C guide. One glance makes the choice effortless.

## The brief

Sent verbatim to both, with the four images named in it.

### Third consult: lines beyond a chromatic staff — gap guides, "floating", and what to call the parts of the staff

You have been consulted twice before (with another model, independently) on the lines a note takes beyond chromatic staves whose lines come in one group per octave. This is the third round. The design is now drawn up and the operator has reviewed it; four points came back open, and the operator asked for your view on them. Please answer on the merits: you may disagree with anything decided so far, including your own earlier advice.

Four images are attached, described where they are used below.

#### Context

Positions are in semitones; **12 is the staff's middle**, and the pattern repeats every octave.

- **4-369** (Kite 4-369, Oval-4-369): staff lines 3 6 9 · 15 18 21 (3 semitones apart, a 6-semitone gap at 12). Heads 4 semitones tall, centred on the pitch. Beyond the staff the pattern continues: −3 −6 −9 below (gap at 0), 27 30 33 above (gap at 24).
- **3-3579** (Oval-3-3579): lines 3 5 7 9 · 15 17 19 21 (2 apart, a 6-semitone gap). Heads 3 semitones tall with the pitch two-thirds of the way up the head, so a head spans pitch −2 to pitch +1. Its own rules add short **gap guides** (ledgers) at B and C♯ (11 and 13, and every octave: −1 and 1, 23 and 25).
- **3-48** (Oval-3-48): lines 4 8 · 16 20 (4 apart, an 8-semitone gap). Same 3-semitone heads. Its own rules add a gap guide at every C (0, 12, 24), drawn for B, C, C♯ and D. Heads alternate hollow and solid by pitch.

The tool chain: a browser Configurator where a designer defines a notation; a LilyPond engine that engraves scores in it from the Configurator's export; a Trainer app drawing short passages for students, many beginners, some non-musicians.

#### What is decided (from the two earlier rounds)

- Beyond the staff, a note takes the staff's **own lines, continued** in their octave groups: every continued line between the staff and the note, the one it is on, and, between two lines of a group, the next one beyond it.
- **When the next group appears** (a note in the gap past the last line drawn): the **whole next group** appears once the note **triggers**: its head **floats** clear of the last line, or it is **at least as near the next line** as the last (a tie reveals). "Floats" measures one nominal head for the whole notation (the mean of its twelve heads), as the notation defines it, pitch point included. A line-by-line variant is kept as an option.
- The continued lines are drawn **like the staff lines** (thin, joined across neighbouring notes that need them) by default, with ledger-like and custom styles available.
- A notation's own **gap guides** stay ordinary ledgers beside the continued lines.
- The operator is not a musician, and said in the last round: *"For 4-369 configurations, students don't need to understand ledger lines at all, just staff lines."*

#### The four open points

##### 1. Do a notation's gap guides count when deciding whether the next group appears?

**Image 1** (`decision-guides.png`) draws, for Oval-3-48 below and above the staff and Oval-3-3579 below and above, the proposal ("gap guides do not enter the reveal") over the alternative ("a gap guide in the gap anchors the note").

The design said **no**: the trigger measures from the last *staff or continued* line, never a gap guide. So on Oval-3-48, B, C, C♯ and D just below the staff (−1 to 2) each take their C guide at 0 **and** the group −4 −8, because D's head (top at 3) already floats clear of the bottom staff line at 4. Under the alternative, a gap guide the head touches counts as its landmark: B to D take only their C guide, and the group appears from A♯ (−2) on. Above the staff likewise (B to D♯ at 23–27).

The operator's answers on this, verbatim:

> (on point 1) "I think that should be configurable. I sense enough ambiguity in the decision that I think that it should be configurable (with links to (or popups of) illustrations."

> (on the nominal head, which they approved) "one notehead for the notation (the average), but I'm not sure that the next-most-outer group of lines should show at all when the notehead touches a more internal group of lines."

##### 2. What should "floating" mean: a threshold, or whether notes can be told apart?

The design defined floating as the head's edge clearing the last line's ink by more than 0.05 staff spaces (any visible white). The operator rejected framing it as a threshold. **Image 2** (`decision-float.png`) is the picture they were shown (a close-up of a head at several distances from a line, and Oval-3-48's B to D♯ under two thresholds; they found the two panels too alike to tell apart). Their answer, verbatim:

> "I would rather define what it means to be floating in a less-than-optimal way. When any two pitches that do not touch a staff line are separated only by space and also have no ledger lines that can be used to distinguish them, then perhaps they are floating in less-than-optimal way. Note that would regard Muto's 3rd and 5th semitones (as well as its 9th and 11th semitones) as less-than-optimal because even though they all have ledgers, the ledgers make those pairs of notes look alike and you have to distinguish them only by their relative distance to the middle (vs. outer) staff line. My 4-369 has an optional floating notehead at 0 (or an optional ledger line), but it is perfectly OK because no other notehead floats like that. My 3-48 and 3-3579 configurations (with a 2/3 pitch point) has ledgers at different locations on consecutive noteheads that would otherwise float and look similar (although if they are alternating hollow and solid, the issue isn't as much a problem). So, until I see an example where having a specific threshold for floating really matters beyond what I said above, then I don't think that this is a consideration that we should worry about. The more important consideration is distinguishing notes. A more experienced musician might point out that having intervals always look the same could be helpful; however, most notations simply can't do that."

(Muto notation, in the operator's terms "2-06": staff lines at 0, solid, and 6, dashed or dotted, per octave; semitones 3, 4, 5, 9, 10 and 11 always take a ledger, inside the staff too. Inside 4-369's own staff, the note at 12 is the only one in the middle gap whose head touches no line; 11 and 13 touch 9 and 15.)

Note what this implies beyond the staff, which we would like you to test: on 4-369, C at 0 (head −2 to 2) floats below the bottom line at 3 as C at 12 floats in the staff's middle gap. If the next group is shown only where a note would otherwise be confused with a neighbour, C at 0 might take **no** line (the unique floater, as at 12), with the group −3 −6 −9 appearing from B at −1, whose head then touches −3. Today's design gives C at 0 the whole group −3 −6 −9.

##### 3. Names for the parts of the staff, and where the settings live

**Images 3 and 4** (`editor-staff-1440.png`, `editor-ledgers-1440.png`) are the proposed editor: the Staff step with a *Beyond the staff* section (*Outside the staff*: Ordinary ledger lines / Continue the staff's line groups; *Show the next lines*: A whole group at a time / One line at a time; *Line style*: Like the staff lines / Like ledger lines / Custom…; and a small engraved strip showing the joined lines), and the Ledger lines step, whose choice becomes *Gap guides*: None / Regular spacing / Custom…. The step list is: 1 Notehead height, 2 Staff, 3 Pitch, 4 Ledger lines, then noteheads, key signature, clef, export.

The operator's answer, verbatim:

> "Interesting. Let's consider that we might need a different kind of terminology altogether.
> 1. Let's call the staff lines that make up two groups of octave-parallel sets of lines each with even spacing the *Staff Core" or the "Independent Core". The Staff Core has a constant representation that is independent of the notes that are on that staff.
> 2. Let's call the partial staff lines that are beyond the Staff Core the "Staff Periphery" or the "Sparse Periphery" or the "As-Needed Periphery" or the "Dependent Periphery". So, the Staff Periphery is a partial rendering of the next set.
> 3. Let's give names to the group of staff lines that are separated by a space. We could call them each of them a "Run" or a "Sequence" or a "Staff Group". Then the Staff Core is made up of two Runs or staff groups separated by a space.
>
> Alternatively, we could describe the Core Staff as a Split-Staff configuration.
>
> Why spend all this time on terminology? Well, because we can regard as partial staffs, continuous lines beyond the Core Staff that sit on pitch classes occupied by the Core Staff. In effect they are a representation of the Continuous Staff, from which some portions of the Continuous Staff have been removed/omitted to make it clear where the Core Staff resides. And if we regard the configuration as a partial Continuous Staff, then it might make sense to have the configuration in the Staff Configuration section.
>
> All that said, the two configurations -- whether to have partial Continuous Staffing -- and how/when ledger lines are shown -- are not independent. Indeed, they are more a matter of how non-Core-Staff guides are represented. So, would it make better sense to break it up into Core Staff and non-Core-Staff. I think that we should get input from Sol and Argon on this."

##### 4. Illustrated settings

The operator wants settings whose meaning is ambiguous in words to come with illustrations (a link or a popup).

#### What we ask

1. **Gap guides and the reveal.** Should a gap guide that the head touches count as the note's landmark, so the next group waits? Is it right to make this a setting, and if so, its name, its two choices in plain words, and its default for 3-48 and 3-3579? Does the answer differ above and below the staff?
2. **The operator's principle.** Evaluate "the more important consideration is distinguishing notes" as the basis for when lines beyond the staff appear. Can it be stated as a rule a program can apply to any notation (for example: of the pitches beyond the staff, a pitch needs the next lines only if, without them, its head's relation to the lines drawn — on, through, hanging from, sitting on, or touching none — would be the same as a neighbour's)? Apply it to 4-369, 3-48 and 3-3579 below and above the staff, with and without gap guides counting, and say which pitches take which lines. Does it replace the float trigger and the at-least-as-near test, or sit beside them? Should C at 0 on 4-369 take nothing? Where does it go wrong for a reader, beginner or trained?
3. **Terminology.** Recommend words for (a) the fixed staff (the operator's "Staff Core" / "Independent Core" / "Split-Staff"), (b) the lines beyond it that appear as notes need them ("Staff Periphery" and variants), (c) a group of evenly spaced lines ("Run", "Sequence", "Staff Group"), and (d) the short in-gap ledgers (today "gap guides"). Prefer words a beginner reads correctly at first sight; say which of the operator's words you would keep and why.
4. **Where the settings live.** Should the settings be split as "the staff core" and "everything beyond or between it" (the continued lines and the gap guides together, since they interact), or as today (continued lines in the Staff step, gap guides in Ledger lines)? Sketch the sections and their choices in the order a designer would meet them, in a few lines.
5. **Illustrations.** Which of these settings most need a picture, and what should each picture show (a few notes beside the staff in each choice)?

Please be concrete, use the semitone numbers above, and say where you are unsure. Keep it under about 1,800 words.
