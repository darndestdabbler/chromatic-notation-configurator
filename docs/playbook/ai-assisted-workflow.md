# Making a notation with an AI

You describe a notation in your own words, an AI writes it as a file, and the
[Configurator](https://configurator.darndestdabbler.org/) checks the file,
draws it and exports it for LilyPond. This guide is for you and for the AI:
give it the whole page.

- [What to give the AI](#what-to-give-the-ai)
- [How a notation is written](#how-a-notation-is-written)
- [The loop](#the-loop)
- [An AI without a terminal](#an-ai-without-a-terminal)
- [A prompt for each part](#a-prompt-for-each-part)
- [A prompt for a whole notation](#a-prompt-for-a-whole-notation)
- [What not to invent](#what-not-to-invent)

## What to give the AI

| What | Address |
|---|---|
| This guide | <https://configurator.darndestdabbler.org/guide/ai-assisted-workflow.md> |
| The whole config's schema | <https://configurator.darndestdabbler.org/schemas/1.0/config.schema.json> |
| The schema of one part | its address is in the part's prompt below |
| The examples' index | <https://configurator.darndestdabbler.org/assets/examples/README.md> |

An AI that cannot open an address needs the files themselves: save the schema
and one example from your browser and attach them.

Starting from the nearest example is better than starting from nothing. The
index says what each one shows.

## How a notation is written

A notation is one JSON file, its **config**. Five parts of it can be written
and brought in alone. Each has its own schema, which says what every setting
means, its unit and its default.

| Part | Sections | Its name in the command |
|---|---|---|
| Staff | `staff`, `ledgers`, `pitchAxis` | `staff` |
| Noteheads | `shapes`, `noteheadRules`, `durations` | `noteheads` |
| Key signature | `keys` | `key-signature` |
| Clef and time signature | `clef`, `timeSignature` | `clef` |
| Engraving settings | `engine` | `engine` |

What the schemas say setting by setting is easier to follow with this in mind:

- **Pitches are semitones.** A pitch class counts from C = 0 to B = 11. On the
  staff, 0 is the lowest C drawn, 12 the C above it, and 12 is the usual
  middle.
- **Whatever is left out takes its default**, and the default is a notation of
  its own: lines on E and G♯, three ledger lines an octave, the sharps hollow.
  So a config for another staff writes `ledgers.templates` too, as `[]` when
  the staff has no ledger lines in its gaps, and a config whose sharps are not
  hollow writes `noteheadRules`.
- **A list is replaced whole**, and so is `shapes`. A config that writes
  `shapes` holds every shape its rules name.
- **`semitonesPerStaffSpace`** is the largest whole number of semitones that
  divides every distance between neighbouring lines, the one to the next
  octave included: 3 for lines on 3, 6, 9 (distances 3, 3, 6), and 2 for 3, 5,
  7, 9 (2, 2, 2, 6).
- **A ledger line leads to the staff.** It is drawn for a note only when no
  staff line stands between the two.
- **Rules add up.** They are read from the lowest `priority` to the highest,
  and each changes only what its `apply` sets. Write a first rule for every
  note, then the exceptions. Write all three of `match`: `pitchClasses`,
  `durations` and `keys`, each `"all"` or a list. `durations` or `keys` left
  out means `"all"`, but a rule that leaves out `pitchClasses` matches
  nothing; `validate` warns of it in a whole config, but not in a part.
- **Longer notes need telling apart.** Either a rule makes the minims,
  semibreves and breves hollow, or `durations.representationMode` is
  `"repeat"` and the notehead is repeated. Where hollow already tells pitches
  apart, use `"repeat"`.
- **A rule's `heightSemis` and `widthSemis` are set apart.** One alone
  stretches the notehead, so give both to keep its proportions. The
  Configurator's own oval, `crotchet-minim`, is 2.724 semitones tall and 3.449
  wide. A shape's own `semitoneHeight` is different: the width follows it.
- **A stem starts at its anchor** and is drawn only outside the notehead. For a
  stem at the middle of a head, x is 0 and y is a little inside the top of the
  outline for an up stem, and a little inside the bottom for a down stem:
  −180 and 180 for a diamond whose tips are at −200 and 200. In an SVG path, y
  goes down.
- **Two things are off until they are turned on.** A clef needs `clef.enabled`
  and its name in `clef.active`; a key signature needs both `keys.enabled` and
  `keys.keySignature.enabled`, and is then the key's scale in noteheads unless
  its settings say otherwise.

## The loop

The command runs from a clone of the
[repository](https://github.com/darndestdabbler/chromatic-notation-configurator#from-a-terminal),
with Node.js 18 or later:

```bash
git clone https://github.com/darndestdabbler/chromatic-notation-configurator.git
cd chromatic-notation-configurator
npm install
```

1. **Write** the config, or one part of it, with its schema's address as
   `$schema`.
2. **Validate** it. Each finding gives the setting's path and what is wrong
   with it, and the command exits 1 while the file is refused. An unknown
   setting is refused too, with the nearest known name.

   ```bash
   node cnb/cli/cnb.mjs validate cnb/assets/examples/ai/whole-notation.json
   node cnb/cli/cnb.mjs validate cnb/assets/examples/ai/staff.json --part staff
   ```

   `--json` prints the findings for a program to read.
3. **Correct** the file from the findings, and validate again until it is
   valid. A warning does not refuse the file, but read each one. That a shape
   has no `lilypondPath` is harmless: the path is made from `svgPath`.
4. **Look at it.** A valid file can still be an ugly or a wrong notation. An
   AI that can see pictures renders a PNG and looks; otherwise a person opens
   the SVG. `--sample all` draws every note length.

   ```bash
   node cnb/cli/cnb.mjs render cnb/assets/examples/ai/whole-notation.json whole-notation.svg
   node cnb/cli/cnb.mjs render cnb/assets/examples/ai/whole-notation.json whole-notation.png --png --sample all
   ```

   Each column is one note from C to C, drawn twice, an octave apart. Check it
   against the description, note by note. `--png` needs a browser, which
   `npx playwright-core install chromium` installs.

   A part is rendered inside a whole config: put its sections in one.

   Some of a notation is not in this picture. The key signature is C major's,
   so one that marks only sharps or flats is empty: open the file in the
   Configurator, whose step 9 shows every key. The time signature is at its
   step 10. The staff's lines are drawn here in every octave, whatever
   `beyondStaff` says: what a note beyond the staff takes is at step 4. And a
   hollow notehead is white inside here, while in the engraving a staff line
   shows through it unless `engine.falseHollow` is on. With LilyPond
   and the engine installed, `render` with `--engrave` engraves a sample
   sheet; `render --help` says what it needs.
5. **Export** it for LilyPond.

   ```bash
   node cnb/cli/cnb.mjs export cnb/assets/examples/ai/whole-notation.json whole-notation.ly
   ```

   It checks a little more than `validate` does, such as whether the marks of
   a key signature touch. With tall noteheads they often do: look at step 9,
   and leave it if the keys can be read.

Then the person opens the file in the Configurator, and decides. Whether a
notehead looks right, and whether two notes are easy to tell apart, is theirs
to say.

## An AI without a terminal

A chat assistant can write the file but not check it. The Configurator does:

1. The AI writes one part, or a whole notation, and the person saves the
   answer as a `.json` file.
2. For a part, the person goes to its step and presses **Import this part…**.
   The page says what the file would replace, and nothing changes until
   **Replace**, which one Undo takes back. A whole notation is opened with
   **Open…**.
3. When a part is refused, the page lists what is wrong, and **copies** the
   list. The person pastes it back to the AI, which corrects the file.
4. After **Open…**, the checks in the top bar list what is wrong or doubtful.

The AI should say that it has not checked the file, and not that the file is
valid.

## A prompt for each part

The parts are in the order of the Configurator's steps where they are set:
the staff from step 2, the noteheads at step 5, the key signature from step 6
and the clef from step 10. Only the noteheads' height comes earlier, at
step 1, because the staff is fitted to it. Each prompt is ready to paste:
change the description, and leave the rest. The file under each is what an AI
answered to the prompt as it stands here.

### Staff

Steps 2 to 4, *Core staff*, *Pitch* and *Staff extensions and gap ledgers*.
Import it at step 2.

Say which notes have a line, which notes take a ledger line in the gaps, and
what happens beyond the staff.

```text
Write the staff of a chromatic notation for the Chromatic Notation
Configurator.

Description: three staff lines in each octave, on D♯, F♯ and A. In the wide
gap between A and the next D♯, one ledger line on C, for the notes B, C and
C♯. Beyond the staff, its own lines continue, a whole group at a time.

Read https://configurator.darndestdabbler.org/guide/ai-assisted-workflow.md
and follow this schema, which is the whole of what the file may hold:
https://configurator.darndestdabbler.org/schemas/1.0/staff.schema.json

Answer with one JSON file that holds only this part, with that address as its
"$schema". Write ledgers.templates even if it is empty. If the description
leaves something open, take the default and tell me; if a setting for
something does not exist, say so and do not make one up.

If you can run commands, validate the file with --part staff and correct it
until it is valid. If you cannot, say that it is not checked.
```

The answer: <https://configurator.darndestdabbler.org/assets/examples/ai/staff.json>

### Noteheads

Step 1, *Notehead height*, and step 5, *Noteheads*. Import it at either.

Say what shape each note has, its colour and whether it is hollow, and how
the longer notes are told apart. A shape of your own is better drawn than
described: draw it in Inkscape and import it at step 5, and have the AI write
the rules. An AI can write a simple one, such as a diamond or a triangle.

```text
Write the noteheads of a chromatic notation for the Chromatic Notation
Configurator.

Description: every note is the Configurator's own slanted oval, "crotchet-minim",
3 semitones tall and 3.8 wide. The five sharps are blue (#1F6FB2) and the other notes
black. Crotchets are solid; minims, semibreves and breves are hollow, and a
breve is two noteheads joined by a tie.

Read https://configurator.darndestdabbler.org/guide/ai-assisted-workflow.md
and follow this schema, which is the whole of what the file may hold:
https://configurator.darndestdabbler.org/schemas/1.0/noteheads.schema.json

Answer with one JSON file that holds only this part, with that address as its
"$schema". Leave "shapes" out if every rule uses "crotchet-minim". Write
pitchClasses, durations and keys in every rule's match. If the description
leaves something open, take the default and tell me; if a setting for
something does not exist, say so and do not make one up.

If you can run commands, validate the file with --part noteheads and correct
it until it is valid. If you cannot, say that it is not checked.
```

The answer: <https://configurator.darndestdabbler.org/assets/examples/ai/noteheads.json>

### Key signature

Steps 6 to 8, *Key signature symbol type*, *Custom key signature symbols* and
*Key signature designer*. Import it at any of them. Step 9 then shows it in
every key.

Say which notes of the key are marked, what the marks are, and how they
stand.

```text
Write the key signature of a chromatic notation for the Chromatic Notation
Configurator.

Description: a traditional key signature. Only the key's sharps or flats are
marked, with LilyPond's own signs, one to a column in the cycle of fifths,
around the middle of the staff. The sharps are red (#C0392B) and the flats
blue (#1F6FB2).

Read https://configurator.darndestdabbler.org/guide/ai-assisted-workflow.md
and follow this schema, which is the whole of what the file may hold:
https://configurator.darndestdabbler.org/schemas/1.0/key-signature.schema.json

Answer with one JSON file that holds only this part, with that address as its
"$schema". Turn on both keys.enabled and keys.keySignature.enabled. If the
description leaves something open, take the default and tell me; if a setting
for something does not exist, say so and do not make one up.

If you can run commands, validate the file with --part key-signature and
correct it until it is valid. If you cannot, say that it is not checked.
```

The answer: <https://configurator.darndestdabbler.org/assets/examples/ai/key-signature.json>

### Clef and time signature

Step 10, *Clef symbol import and sizing*, and step 11, *Clef semitone/staff
assignment*. Import it at step 10.

Say what the clef is, which pitch it sits on and how tall it is. An AI can
write a letter or a number, or ask for the engine's dozenal clef. A drawn clef
is imported from its SVG at step 10, where LilyPond's treble, bass and alto
clefs are offered too.

A letter's height is its font size. A capital fills about 70% of it, standing
on the bottom edge, and `anchorSemi` is the top edge: a letter 5 semitones
tall needs a height of about 7, and a top edge about 0.65 of that height above
the letter's middle. The preview shows it there; LilyPond engraves
it at that size, but at a height on the staff that the engine chooses.

```text
Write the clef and the time signature of a chromatic notation for the
Chromatic Notation Configurator.

Description: the clef is the letter C. The letter itself is about 5 semitones
tall, and its middle is on the middle of the staff, semitone 12. The time
signature is 10 semitones tall, its bottom on semitone 4.

Read https://configurator.darndestdabbler.org/guide/ai-assisted-workflow.md
and follow this schema, which is the whole of what the file may hold:
https://configurator.darndestdabbler.org/schemas/1.0/clef.schema.json

Answer with one JSON file that holds only this part, with that address as its
"$schema". Turn on clef.enabled and name the clef shown in clef.active. If the
description leaves something open, take the default and tell me; if a setting
for something does not exist, say so and do not make one up.

If you can run commands, validate the file with --part clef and correct it
until it is valid. If you cannot, say that it is not checked.
```

The answer: <https://configurator.darndestdabbler.org/assets/examples/ai/clef.json>

### Engraving settings

*Advanced*, below the steps: *Durations and engine*. Import it there.

Say how large the music is printed, what fills a hollow notehead, and how far
apart two notes of a chord are when they share a column. Most of this shows
only in the engraving.

```text
Write the engraving settings of a chromatic notation for the Chromatic
Notation Configurator.

Description: the staff is printed at one and a half times LilyPond's own
size. Hollow noteheads are filled with the colour of the paper, cream
(#F4ECD8), so that no staff line shows through them. Notes of a chord 3
semitones apart or more stand in one column.

Read https://configurator.darndestdabbler.org/guide/ai-assisted-workflow.md
and follow this schema, which is the whole of what the file may hold:
https://configurator.darndestdabbler.org/schemas/1.0/engine.schema.json

Answer with one JSON file that holds only this part, with that address as its
"$schema". If the description leaves something open, take the default and
tell me; if a setting for something does not exist, say so and do not make
one up.

If you can run commands, validate the file with --part engine and correct it
until it is valid. If you cannot, say that it is not checked.
```

The answer: <https://configurator.darndestdabbler.org/assets/examples/ai/engine.json>

## A prompt for a whole notation

Open the answer with **Open…**. Describe what you care about, and let the
rest be the default.

```text
Write a chromatic notation for the Chromatic Notation Configurator.

Description: it is called "Diamond 3-6-9". The staff has lines on D♯, F♯ and
A in every octave, and no ledger lines in the gaps; beyond the staff its own
lines continue. Every notehead is a diamond, 4 semitones tall and 4 wide, with
the stem at its middle; a hollow one is cut out to half its size. Four colours repeat every 4 semitones from C: black,
sky blue (#50B4E9), puce (#CC79A7) and green (#1B9E77). The notes of the
whole-tone scale on C are solid and the others hollow. Longer notes repeat the
notehead. The clef is the dozenal clef, and the key signature is the key's
scale in noteheads.

Read https://configurator.darndestdabbler.org/guide/ai-assisted-workflow.md
and follow this schema, which is the whole of what the file may hold:
https://configurator.darndestdabbler.org/schemas/1.0/config.schema.json
Pick the nearest example to start from:
https://configurator.darndestdabbler.org/assets/examples/README.md

Answer with one JSON file, with the schema's address as its "$schema" and, in
"meta", a name, a label, a file suffix that begins with a hyphen, and a
description. If the description leaves something open, take the default and tell me; if a setting for something does
not exist, say so and do not make one up.

If you can run commands, validate the file, correct it until it is valid,
render it with --sample all and compare the picture with the description, note
by note. If you cannot, say that it is not checked.
```

The answer: <https://configurator.darndestdabbler.org/assets/examples/ai/whole-notation.json>

## What not to invent

- **A setting the schema lacks.** The schema is the whole list. What it has no
  setting for cannot be had by writing one: the file is refused, or the
  setting does nothing.
- **A palette.** There is none. A colour is on a notehead rule, as
  `apply.color`, and a version for colour-blind readers is a second config
  with other colours.
- **A style for the staff lines, the ledger lines or the stems.** They are
  drawn as LilyPond draws them, black and solid, and no line can be bold,
  dashed or coloured. Only the lines continued beyond the staff have a style.
- **A shape's outline copied from memory.** A path that is wrong is still
  valid. Take a shape from an example, or compute a simple one, and look at
  it.
- **A number nobody gave.** Say what the description leaves open.
- **What a notation here cannot be.** The staff is horizontal and its lines
  repeat in every octave; a note's length is shown by its notehead, and not by
  its width or its spacing; and a line means a fixed pitch, not a degree of
  the key. For a design that needs otherwise, say so and stop.
- **Someone else's work as your own.** A config that reproduces a published
  notation is written from its public description, not from its program code,
  and says whose it is in `meta`: `reproductionStudy`, `systemName`,
  `systemCreator`, `systemYear` and `sourceUrl`.
