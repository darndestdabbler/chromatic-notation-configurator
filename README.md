# Chromatic Notation Configurator

A web page for designing your own chromatic music notation. You choose the staff lines, the noteheads and their colours, the key signature and the clef, see the notation as you go, and save it as one file that LilyPond can engrave music from.

**Two ways to use it:**

* **In the browser,** by a person: open **<https://configurator.darndestdabbler.org/>** and work through its twelve steps. Nothing to install. Start with the [tutorial](docs/playbook/tutorial/index.html), one notation from a drawn notehead to an engraved score.
* **From the command line,** by a person with many files, a script, or an AI that writes the notation as text: one command checks a notation, exports it and draws it, with no page open. See [Making a notation with an AI](docs/playbook/ai-assisted-workflow.md) and [From a terminal](#from-a-terminal).

**Its three companions,** each in its own repository:

| Tool | What it does with this one's files |
|---|---|
| [Music Glyph Toolkit](https://github.com/darndestdabbler/inkscape-music-glyph-toolkit) | makes the shapes: an Inkscape extension. You draw a notehead or a clef and mark where its stems attach, and it writes the SVG this page imports, with the LilyPond path code and the false hollows (cut-outs filled with white, so a small hollow notehead stays visible on a thick staff line) |
| [LilyPond Chromatic Notation Base](https://github.com/darndestdabbler/lilypond-chromatic-notation-base) | the engine: given an exported configuration, LilyPond engraves any score in the notation it describes |
| [Chromatic Notation Trainer](https://github.com/darndestdabbler/chromatic-notation-trainer) | an app for the phone and the web that reads the same configuration ([which parts of it](docs/trainer-contract.md)) and teaches a student to play from the notation on their own instrument: each bar is heard and then played, with the fingering shown on a picture of the instrument |

[Make your own notation and lessons](https://notationtrainer.darndestdabbler.org/guide/make-your-own.html), on the Trainer's site, takes you through the four tools in order.

**On this page:** [What it does](#what-it-does) · [Four projects](#four-projects) · [Getting started](#getting-started) · [From a terminal](#from-a-terminal) · [From shape to score](#end-to-end-walkthrough-from-shape-to-rendered-score) · [The reference notations](#a-worked-example-checked-in) · [Guides](#designing-a-notation-system) · [Known limitations](#known-limitations) · [The configuration](#configuration-model) · [Status](#current-status) · [Contributing](#contributing) · [License](#license)

## What It Does

The Configurator is the design environment where notation creators make creative decisions:

- **Choose how noteheads show duration** — conventional noteheads, the
  crotchet, minim, semibreve and breve every musician reads with only the
  colour varying by pitch, or your own notehead, whose longer notes are
  hollow or repeated heads
- **Give each notehead its look** — click it on the staff (Shift+click or
  Ctrl+click to select several) and choose its colour, fill, shape and
  size, as the design lets them vary; the looks are kept as cumulative
  rules
- **Choose or import notehead shapes** — built-in shapes (ovals at five
  angles, kites, a 45° ellipse), or your own from an SVG, the Music Glyph
  Toolkit's or one drawn by hand in Inkscape
- **Configure staff geometry** — lines on any semitones of the octave,
  repeated in every octave
- **Configure ledger lines** — automatic, or your own rules for which notes get them
- **Colour noteheads directly**, or start from suggested colour sets
  (colour-blind-safe ones among them); a colour-blind version of a
  notation is simply a second config saved under another name
- **Nudge a notehead** up or down by dragging it on the staff
- **Add a key signature** — the key's scale as noteheads, traditional
  sharps and flats, or your own symbols, designed on a magnified canvas
  and checked across all 105 keys
- **Add a clef** — the dozenal, treble, bass or alto clef, or one imported
  from SVG
- **Preview your notation** on a staff of octave chords, as the engine engraves it
- **Export `.ly` config files** that the ChromaticNotationBase engine consumes
- **Save/load configurations** as JSON for iterative design, in the
  folder you choose
- **Undo and redo** every change to the design
- **Pick up where you left off** — the design in progress is kept in the
  browser, the browser's Back and Forward move between the steps you
  opened, and **New** starts afresh

![The Configurator with Kite 4-369 open at step 5, Noteheads: the twelve steps in the sidebar under their groups (The staff, Noteheads, Key signature, Clef, Finish); the top bar with the checks (1 warning), the Tutorial link, Undo, Redo, New, Open, Save and Export for LilyPond; the staff canvas with Show (Crotchets), the key (C major) and the size, and, after the dozenal clef and C major's key signature in kites, thirteen octave-chord cards from C to C on the 3-6-9 staff, kite noteheads in black, sky blue and puce, solid and hollow by turns, with the C♯, F and A cards selected; under it the notehead panel for C♯, F and A together, with a close-up of C♯, their colour, fill (Hollow) and shape (kite up) with More ovals below the shapes; and Back to step 4 and Next to step 6 at the bottom](docs/images/configurator.png)

## Four projects

Conventional notation is built around the diatonic scale. For a musician who
knows the scales that makes it compact: the key signature says once which
notes change, and the hands know the rest. For a casual player it makes
reading hard once the music leaves the key of C, because every sharp and
flat has to be worked out. A chromatic notation gives each of the twelve
notes its own place, or its own look, so a note reads the same in every key.
People have proposed such notations for a long time, and the
[Music Notation Project](https://musicnotation.org/) collects many of them.

Four projects make such a notation easier to design, to engrave and to
learn. None is tied to one notation: each works from a description of it.
The table at the top of this page says what each does.

```
Inkscape + Music Glyph Toolkit      (draw a notehead, mark its stems)
    ↓ SVG with the LilyPond paths and stem anchors in data- attributes
Chromatic Notation Configurator     (design the notation)  ← YOU ARE HERE
    ↓ the configuration: JSON, and the .ly export
    ├──────────────────────────────────────┐
    ↓                                      ↓
LilyPond + Chromatic Notation Base       Chromatic Notation Trainer
    (renders scores)                         (teaches the notation: hear a bar, then play it)
    ↓
PDF / SVG / PNG
```

## Getting Started

### Prerequisites

- A desktop web browser — see [Supported browsers](#supported-browsers)
- To run it from a clone, or to use the command, [Node.js](https://nodejs.org/) 18+; the tests
  need 20+ ([Contributing](CONTRIBUTING.md#setting-up))

### Usage

Use the configurator online at
**<https://configurator.darndestdabbler.org/>**. Nothing to install. The
site is updated at each release.

To run it from a clone: the application is `cnb/index.html`.
It uses ES modules, so serve the repository over HTTP rather than opening
the file directly:

```bash
# from the repository root — either of:
npx serve .
python -m http.server 8000
```

then open `http://localhost:8000/cnb/` (`npx serve` uses port 3000:
`http://localhost:3000/cnb/`). Keep the trailing slash: `npx serve`
rewrites `/cnb/index.html` to `/cnb`, where the page cannot find its
modules. No build step required. Opened from disk (`file://`), the browser blocks
the modules, and the page shows a notice saying so, with a link to the
live site and these commands.

### Supported browsers

The app is checked in these desktop browsers by the browser UAT
(`cnb/uat/uat-hostile-input.mjs` runs the same checklist in all three; the
other drivers run in Chromium). The Chromium is Playwright's own build
(Chrome for Testing, `chromium-1248`), not an installed Google Chrome:

| Browser | Version checked | Status |
|---|---|---|
| Chromium (Playwright's build) | 156 | Supported |
| Firefox | 157 | Supported |
| Microsoft Edge | 155 | Supported |

Safari and mobile browsers are untested; mobile layouts are not a goal.

## From a terminal

One command checks a config, exports it and draws it, without opening the
page. It needs Node.js 18+ and `npm install` once:

```bash
# is this config right? each error and warning, with its path
node cnb/cli/cnb.mjs validate cnb/assets/examples/gallery/clairnote-dn.json

# its LilyPond file, as the page's Export writes it
node cnb/cli/cnb.mjs export cnb/assets/examples/gallery/clairnote-dn.json clairnote-dn.ly

# the page's preview of it, as an SVG file
node cnb/cli/cnb.mjs render cnb/assets/examples/gallery/clairnote-dn.json clairnote-dn.svg
```

`npm run cnb -- validate …` is the same command, and `--help` after a verb
lists its options:

- `validate --part staff` checks a file that holds only some sections, and
  `--json` prints the findings for a program to read.
- `render --sample all` draws every duration. `--png` writes a PNG, through
  the Chromium that `npx playwright-core install chromium` installs.
- `render <config.json> <folder> --engrave` exports the config and engraves a
  sample sheet of it. It needs the engine, 1.15.0 or later, cloned beside this
  repository or where `CNB_ENGINE` points, with LilyPond and Python on
  `PATH`.

An unknown key is an error here, where the page only warns; `--lenient` makes
it a warning. The command exits 0 when done, 1 when the config is refused and
2 when it could not be carried out.

## End-to-End Walkthrough: From Shape to Rendered Score

This is the pipeline in practice, from a notehead drawn in Inkscape to an
engraved score, the path the 1.0.0 release gate verified (a
Configurator-designed system rendered through the engine). This section
covers the design half; the render half lives in the
[engine repository's README](https://github.com/darndestdabbler/lilypond-chromatic-notation-base).
The [tutorial](docs/playbook/tutorial/index.html) walks the same path with one
notation and a picture of each step.

### 1. Install the Inkscape extension and author a shape

1. Install the [Music Glyph Toolkit](https://github.com/darndestdabbler/inkscape-music-glyph-toolkit):
   copy its three files, `music_glyph_toolkit_notehead.inx`,
   `music_glyph_toolkit_glyph.inx` and `music_glyph_toolkit.py`, into your
   Inkscape user extensions folder (**Edit → Preferences → System** names
   it) and restart Inkscape. **Extensions → Music Typography** then has
   **Notehead Formatter…** for noteheads and **General Glyph Formatter…**
   for clefs and other symbols. These steps are for its 1.2.0 or later.
2. Draw your notehead (and an optional hollow cutout), convert everything
   to paths (`Ctrl+Shift+C`), give the head the ID `notehead` and the cutout
   the ID `hollow`, and apply the Notehead Formatter. It
   normalizes the SVG onto the 100-units-per-semitone grid and bakes in
   the metadata the Configurator reads: the height in semitones, a rect for
   each stem, and the LilyPond paths. The toolkit's
   [glyph SVG format](https://github.com/darndestdabbler/inkscape-music-glyph-toolkit/blob/main/docs/glyph-svg-format.md)
   is the full statement of what such a file holds and of what the
   Configurator's importer does with each part, and its `--check` command
   finds what is wrong with a file.
3. Choose where the stems go. A stem is drawn where its rect is, centred on
   it, in the preview and the engraving, and always behind its notehead: only
   the part outside the head shows, so none crosses a hollow. A notehead can
   carry stems for two places, in the middle of the head
   (`stem-up-middle`, `stem-down-middle`) and at its side
   (`stem-up-side`, `stem-down-side`), and **Stems to place** writes both
   pairs unless you choose one. The names say where the stems are; the
   Configurator does not judge it from their position. *One unnamed pair*
   writes `stem-up` and `stem-down` instead, which import with no place.
   Only beside that pair may you draw `stem-minim-up` and
   `stem-minim-down`, for minims that attach their stems elsewhere. When the
   notehead is repeated, a minim's stem attaches to one head as on a single
   one, so the rects are placed for one head.

### 2. Import the shape into the Configurator

Open the app (see Usage above), go to step 5, **Noteheads**, and choose
**Your own notehead** (conventional noteheads keep LilyPond's own shapes,
so their panel has no Shape row). Click a notehead on the staff, and use
**Import from SVG…** in the notehead panel's Shape row (click it, or drop
the `.svg` on it). The importer extracts the SVG paths, the LilyPond
paths, and the stem anchors, including the minim pair when present
(stored in semitone units; the exporter converts them to staff-space
units at export time). Warnings are shown for shapes missing
`data-lilypond-*` attributes — those fall back to automatic path
conversion at export. After the import the panel shows the shape enlarged:
click it at the height that should sit on the pitch (its reference point,
such as its centre of mass), or press **Done** to keep its middle. The
noteheads move to it and the staff lines and ledger lines stay where they
are, in the preview and the export alike; **Pick the point that sits on the
pitch** in the Shape row changes it later, and **Centre** puts it back. A
file with no notehead in it, or not an SVG at all, is refused with a message
saying so, and the configuration is left unchanged; so is a JSON file that
is not a configuration this version can open.

A file drawn by hand in Inkscape imports where it was drawn: the importer
reads the transforms of every group and layer, every path command
(relative ones, arcs and curves included) and rects, circles, ellipses,
polygons and polylines, and stores the result in the file's own units
(those of its page). The notehead still needs `id="notehead"` (and its
hollow `id="hollow"`); a clef needs nothing, every drawn path is its
glyph. Fit the page to the drawing (Edit > Resize Page to Selection) so
that the clef the canvas draws is the clef the engine engraves. What the
importer cannot read is refused, naming the element and what to do in
Inkscape: text (Path > Object to Path), a path with no fill, drawn by its
stroke (Path > Stroke to Path), a clone (Edit > Clone > Unlink Clone), a
bitmap (Path > Trace Bitmap), a nested SVG (Object > Ungroup), and a clip,
mask or filter (Object > Clip > Release, Object > Mask > Release, Filters >
Remove Filters). The tutorial's C clef,
[`docs/playbook/tutorial/downloads/c-clef.svg`](docs/playbook/tutorial/downloads/c-clef.svg),
is such a file: a layer moved by a transform, relative commands and arcs.

A shape with stems for two places is stored with the middle pair in use:
`anchors` holds it and `anchorsPlace` is `"middle"`, with the side pair
in `otherAnchors` (and, in semitones for the export, `lilypondAnchors` and
`lilypondOtherAnchors`). With one named pair, `anchors` is that pair and
`anchorsPlace` its place, `"middle"` or `"side"`. The notehead panel says
the place, and shows both pairs on the enlarged shape, the one in use solid
and the other outlined. A shape with `stem-up` and `stem-down` imports as
it always has, with no place.

### 3. Design the notation system

**What the canvas shows.** A chromatic staff gives each of the twelve notes
of the octave its own height: every semitone is a step up the staff, so C♯
sits higher than C, where conventional notation puts both on one line or
space and tells them apart with a sharp. The staff lines fall on chosen
semitones and repeat every octave (the default 4-8 staff has lines on E and
G♯), and ledger lines lead the eye from a note in a wide gap, or beyond the
staff, to a line. The canvas draws the staff once and, along it, one
**octave-chord card** for each note from C to the C an octave up: the note
twice, an octave apart (on one stem, for the durations that have one),
named above and below. An octave chord shows how a note
looks in two places on the staff, with its notehead, fill, colour, stem and
ledger lines, so the whole notation can be read along one row.

The page is the sidebar of steps, the staff canvas, and under it the
panel of the step open. Above
the staff, the canvas toolbar chooses what it shows: **Show**, the
crotchets, minims, semibreves or breves, or **All four**, a row a
duration (showing is all it does: how each duration looks is the
Noteheads step's design); and the
**Key**, a tonic and a mode (major,
minor and the church modes LilyPond's `\key` names), whose signature the
staff draws. While the signature is off, **Show the key signature** turns
it on, as the scale stack: the key's scale as stacked noteheads, as the
engine engraves it.

A notation is designed in twelve numbered steps, listed in the sidebar
under their groups (The staff, Noteheads, Key signature, Clef, Finish),
and the page opens on the first. **Next** and **Back**, at the bottom of
the window, take you through them in order, and any step can be opened
from the list at any time. A step with nothing to edit yet is greyed, and
says why: steps 8 and 9 until a key signature is shown, step 7 until it
uses symbols of its own (Custom marks in step 6), step 11 until a clef is.
A new notation, the page's first and each one **New** starts, has
conventional noteheads on the 4-8 staff.

**The staff**

1. **Notehead height** — how tall every notehead is, in semitones; each
   keeps its shape's proportions. Set it first: the staff, the ledger lines
   and each notehead's own size are judged against it.
2. **Core staff** — the lines always drawn: pick a staff pattern (which
   semitones within the octave carry lines, e.g. 4-8 or 3-6-9).
3. **Pitch** — the middle of the staff, the staff spacing, and nudges that
   move a note up to a semitone from its place: drag its notehead up or
   down on the staff, or type the nudge in its field. A nudge moves the
   pitch, not only its notehead, so a staff line on that pitch moves with it.
4. **Staff extensions and gap ledgers** — the lines a note takes where
   the core staff has none. **Gap ledgers**: None, Regular spacing, or
   Custom… rules for which notes get which ledgers in the staff's gaps.
   **Above and below the core staff**: ordinary ledger lines, or the staff
   extensions, the staff's own lines continued in their line groups, with
   how many show (a whole group or one line at a time), what a note
   floating in a gap does, whether a gap ledger it touches holds it, and
   the line style, each choice a small picture of the notation, and a
   strip showing how the engraving joins the lines across neighbouring
   notes.

**Noteheads**

5. **Noteheads** — first, how the noteheads show duration, two cards each
   drawing its crotchet, minim, semibreve and breve: **Conventional
   noteheads**, LilyPond's own heads (drawn from Emmentaler, SIL OFL) with
   only the colour and one height for every notehead to set; or **Your own
   notehead**, whose shape, colour and size vary by pitch, its longer notes
   shown by **Hollows** (crotchets solid, minims, semibreves and breves
   hollow; the breve two tied semibreves or a double notehead, as engine
   1.10.0 engraves them) or **Repeated heads** (as the
   engine engraves them: minim ×2, semibreve ×4, and a breve as two tied
   groups, with their **Overlap**). The card the notation is is
   highlighted, and a picked design that would replace looks asks first. A
   notation that fits none, as every gallery file does, says "Your own
   noteheads", keeps its rules, and offers every row. Then click a notehead
   on the staff (Shift+click or Ctrl+click selects several, and Esc clears
   the selection) to open the notehead panel, drawn at the duration shown:
   colour (with **Suggested colours** to start from), and, as the design
   lets them vary, fill, shape, size and nudge, for every selected notehead
   at once. A new shape keeps the notehead's height, at the new shape's
   proportions. The looks are kept as notehead rules, which Advanced ›
   Notehead rules shows and edits.

**Key signature** — steps 6 to 9 draw their own canvases in place of the
staff. One model draws every signature, for the key picked on the staff or
in the steps' own **Key** picker, which is the staff's too.

6. **Key signature symbol type** — **Show the key signature**, then three
   starting points, each a card: **Noteheads**, the key's scale as the
   notation's noteheads (the defaults); **Accidentals**, the key's sharps or
   flats only, LilyPond's own signs in the cycle of fifths, F C G D A E B
   (or B E A D G C F), one to a column at the pitch each makes, in an
   octave's window around the middle of the staff (or of its line set), so
   they zigzag as a treble signature's do; and **Custom marks**, which gives
   each of the 21 spelled notes (C♭ to B♯) a parallelogram, 2 semitones
   high and 4 wide, to replace with your own symbols in step 7, keeping the
   stacking and the rest. Each asks first and is one step of undo. The card
   the signature exactly is is highlighted; a signature of its own symbols
   (a gallery file's, or one made in step 7) highlights none, and the step
   says "Your own symbols". Beneath them the 21 spelled notes, sharps,
   naturals and flats under the 7 letters, each drawn with its look on its
   line or space; under Accidentals the naturals are dimmed. A config saved
   with the older sharps-or-flats style loads as this model and draws as it
   did, its signs climbing from the tonic.
7. **Custom key signature symbols** — open once the signature has symbols
   of its own. The 21 spelled notes again: a click selects one, Shift+click
   or Ctrl+click adds or removes one, and from the keyboard Tab moves
   between them and Enter or Space selects (with Shift or Ctrl, adds).
   The **Select** dropdown picks All, the Naturals, Flats or Sharps, or the
   notes On a line or ledger or In a space at once. The look card edits every
   selected note in every key: the symbol (the notehead's own, a shape,
   LilyPond's sharp or flat, or one imported from SVG, whose reference
   point you click and which takes ledger lines or not), fill, colour, size
   and offset, and up to two added symbols drawn over it. A field the
   selected notes disagree on says **mixed**. An imported symbol is added
   to the notation under its file's name; a name the notation already has
   is reused when it is the same drawing and refused, named, when it is
   not. The Clairnote SN and DN gallery files show Clairnote's own
   signatures this way: six symbols, a dot solid on a line and hollow in a
   space, plain on a natural, with a tail up on a flat and down on a sharp.
8. **Key signature designer** — the picked key's signature magnified: a
   click on a mark picks its naturals, flats or sharps, dragging it moves
   them, and its corner handle resizes them (for sharps and flats, their
   one size), snapped to tenths of a semitone, each drag one step of undo.
   Which **Notes** (the whole scale, the tonic
   and the half steps, or the sharps or flats only, with or without the
   tonic an octave up); the **Stacks** (stacked sevenths, odd semitones
   left and even right, a new stack at each change of odd and even, a
   zigzag, or the cycle of fifths with its heights in a window or
   climbing), which way they go, the **Space between stacks** in semitones
   (negative tightens them), also set by dragging the grip over the second
   stack on the canvas across, snapped to tenths and one step of undo, and
   the gold stem between them, its colour, its thickness in staff spaces
   and whether several stems share it; **Every second stack**, a look card
   for the marks of every second stack (symbol, fill, colour, offset and
   added symbols); and the **Place**, the middle of the staff or the
   bottom, top or every line set.
9. **Key signature preview** — every key and mode: a row for each of the 7
   modes, each its 15 keys as small signatures, sharp keys then flat keys.
   A key whose marks touch is outlined with its count, and a line above
   says in how many of the 105 keys they do and lists them (the checks warn
   too, without blocking the export). A click on a key, or on one in the
   list, opens it in step 8, which then shows **Back to every key** above
   its canvas (the browser's Back does the same).

**Clef**

Steps 10 and 11 draw the clef's own preview, on the right of their
options: the staff with its pitch names, the clef 0.75 staff spaces after
the staff's start, where the engine engraves it, and its anchor marked.

10. **Clef symbol import and sizing** — the **Clef** dropdown: No clef,
    the engine's dozenal clef (drawn as the engine engraves it, the numeral
    50 of the default treble register), LilyPond's own treble, bass and
    alto clefs, placed on the pitch each marks (G, F or C, nearest the
    middle of the staff), and the clefs you have imported, with **Import
    from SVG…** beside it. Then the clef's **Anchor**, the point that sits
    on its pitch: the Top, Middle or Bottom of the glyph, or a point on the
    clef you click on it enlarged (the treble clef's curl, the point between
    the bass clef's dots, the alto clef's middle; an imported glyph's centre
    until you pick one). Its **Height** is automatic, following the staff
    and its noteheads, or a number of semitones you set, and it grows and
    shrinks about its anchor. The dozenal clef sits on the middle of the
    staff, and its height is set the same way, about the middle line.
11. **Clef semitone/staff assignment** — **Sits on**: the pitch the clef's
    anchor sits on, one the canvas draws, named as its labels name it, or a
    semitone of your own. You can also drag the clef up or down in the
    preview, and drag its corner handle to make it taller or shorter about
    its anchor. The space after the clef is LilyPond's, so it has no
    setting.

**Finish**

12. **Export** — the notation's name, file suffix, label and footnote
    (see *Save and export* below).

**Advanced**, below the steps, holds rules for particular durations or
keys, **Keys for notehead rules** (the keys a notehead rule can be for, and
the switch that turns keys on), the duration list and engine settings, the
pitch axis map, the pitch range shown, and the file as JSON. When every
notehead shape in use has stems for both places, **Stem** under Durations and
engine, *Middle* or *Side*, moves every stem in the notation.

The canvas redraws live from the same JSON config the export reads.
**Undo** and **Redo** in the top bar (Ctrl+Z and Ctrl+Shift+Z, or Ctrl+Y;
Cmd on a Mac) step back and forward through the last 100 changes: an edit
in any step, on the canvas or in the notehead panel, an imported shape,
or an opened config. A value typed a key at a time, or a colour dragged, is
one step. The step shown, the selection, and the canvas's Size,
duration and key are not undone, and the undo history starts afresh on a
reload.

Each step opened is in the page's address (`…/cnb/#staff`), so the
browser's **Back** and **Forward** move between the steps you opened, and
an address with a step opens that step. The design in progress is kept in
the browser after every change, with its step: a page reloaded or opened
again restores it (in that browser only, so Save is still how to keep a
design). **New** in the top bar starts afresh, from conventional noteheads
on the default 4-8 staff, at step 1. New, and leaving the page, ask first while the design has
changes not saved to a file.

### 4. Save and export

- **Save** keeps an editable design as JSON (**Open…** loads it back any
  time).
- **Import this part…**, beside Next at each step that edits something and in
  Advanced › Durations and engine, takes a file holding that part of a
  notation alone: the noteheads, the staff, the key signature, the clef or
  the engine settings, such as one an AI wrote from
  [the guide's prompt](docs/playbook/ai-assisted-workflow.md). It says what the file would
  replace and waits for **Replace**, which is one step of Undo. Each section
  in the file replaces yours whole; one it leaves out stays. Shapes are
  added: one you have already is left alone, and a different one under the
  same name is refused. A file that is refused changes nothing, and the
  reasons can be copied. Open… is for whole notations, and names the step
  for a file that holds one part.
- **Export for LilyPond** produces the LilyPond configuration file,
  validated first; the checks in the top bar list what blocks it.
- Both open the browser's save dialog where it has one (Chrome and Edge),
  suggesting the file's usual name, so you choose the folder and the name;
  a browser without one (Firefox) downloads the file under that name. The
  top bar names the file as saved.
- The
  **Export** step (12) holds the notation's name, label and footnote. The
  export follows [the export spec](docs/CNB-LY-EXPORT-SPEC.md).

### 5. Render it with the engine

In a clone of
[lilypond-chromatic-notation-base](https://github.com/darndestdabbler/lilypond-chromatic-notation-base),
place the exported file next to a score that includes the engine and your
config:

```lilypond
\version "2.24.2"
\include "my-exported-config.ly"   % includes ChromaticNotationBase.ly itself

\score { ... your music ... }
```

then run `lilypond -dbackend=svg my-score.ly` with LilyPond 2.24.x or
2.26.x (the engine supports 2.26 from its 1.1.0; other versions are
untested). Use engine 1.14.0 or later, as each export's header says: it
engraves everything the Configurator exports, and an export that uses a
newer feature (repeated heads' overlap, a sized dozenal clef, a Hollows
breve, the staff extensions' continued lines, a sized or placed time
signature, stems for two places, a false hollow's colour, heads that share a
column from a set distance) stops an older
engine with an unbound variable. See the engine README for engine
installation, options, and its test tooling.

When every notehead shape has stems for both places, the export holds both,
and one line in it, `#(set! cnb:stem-place 'middle)`, sets which is
engraved: write `'side` there to move every stem.

### A worked example, checked in

Nine reference notations are checked in: six ovals, Kite 4-369, Heart-4-369
and Para-3-3579. All nine continue their staff beyond it
(`ledgers.beyondStaff` `"octave-pattern"`, from A0 to C8, the design in
`docs/planning/lines-beyond-the-staff-design.md`): a note beyond the staff
takes the staff's own lines, a whole group of them at a time, drawn like the
staff lines on the cards and engraved so by the engine, one line across the
neighbouring notes that take it; on 4-369 the C just below the staff takes the
group at A, F♯ and D♯. Any config exports headlessly with `node
cnb/fixtures/export-config.mjs <config.json> [out.ly]`.

**[See all nine engraved](docs/reference-notations/README.md)**: a sheet of
scales and thirds and Joy to the World for each, with the stems at the middle
and at the side.

The first number in a name is the interval, in semitones, at which two of the
heads just touch, or for the hearts nearly do; the rest is the staff's lines,
in semitones either side of the middle. Six are one tilted oval, drawn by the
operator, at three sizes on three staffs, and on Oval-4-369, Oval-3-3579 and
Oval-4-48 narrowed until it is as wide as it is tall; the last three show that a
head need not be an oval.

| Notation | Head | Staff | Ledgers in the gap |
|---|---|---|---|
| Oval-4-369 | 4.25 semitones tall and as wide | ±3, 6, 9 | none |
| Oval-3-369 | 3.19 tall, 4.5 wide | ±3, 6, 9 | C's, for B, C and C♯ |
| Oval-2-3579 | 2.13 tall, 3 wide | ±3, 5, 7, 9 | C's, for B, C and C♯ |
| Oval-3-3579 | 3.19 tall and as wide | ±3, 5, 7, 9 | B's for C, C♯'s for C♯ |
| Oval-3-48 | 3.19 tall, 4.5 wide | ±4, 8 | C's, for B, C, C♯ and D |
| Oval-4-48 | 4.25 tall and as wide | ±4, 8 | C's, for B, C and C♯ |
| Kite 4-369 | a kite, 4 tall and as wide | ±3, 6, 9 | none |
| Heart-4-369 | a heart, 4 tall, 4.5 wide | ±3, 6, 9 | none |
| Para-3-3579 | a parallelogram, 3 tall and as wide | ±3, 5, 7, 9 | B's for C, C♯'s for C♯ |

They share the rest, but for the differences named:

- **Four colours by three fills.** Black, sky blue, puce and violet repeat
  every 4 semitones from C, and solid and the head's two hollows every 3, so
  each of the twelve pitch classes has its own look. C is solid black. The
  hollows are split and backslash on the ovals and the parallelogram, and the
  left and the right half of the heart. Kite 4-369 has three colours (black,
  sky blue, puce, every 3 semitones), two fills (solid and hollow by turns) and
  two kites (down, up, up, down from C).
- **False hollows**, filled with the background's colour.
- **Stems for both places**, the middle and the side of the notehead. They are
  in the middle; Advanced › Durations and engine › Stem moves them all, and so
  does the `cnb:stem-place` line of an export.
- **Longer notes** as repeated heads, each overlapping the last by a third; the
  parallelograms by a tenth, which leaves a little white between them.
- **The dozenal clef**, a key signature of real noteheads in seventh chords,
  and a time signature an octave high with its bottom on the lowest line.

On Oval-3-369, Oval-3-3579, Oval-3-48 and Para-3-3579 the pitch sits half a
semitone above the head's centre: the operator's
[pitch point](docs/planning/pitch-point.md), for every notation whose heads are
3 semitones tall. A staff line then crosses the head at about 1/3 or 2/3 of its
height.

In a chord, two heads a minor third apart or more engrave in one column, and
closer ones side by side; on Oval-2-3579, a whole tone or more. Heads that far
apart just touch on Oval-3-369, Oval-3-3579, Oval-3-48, Para-3-3579 and
Oval-2-3579. On Oval-4-369, Oval-4-48, Kite 4-369 and Heart-4-369, whose heads
are 4 semitones tall, a minor third overlaps by a semitone, the higher head over
the lower as in the key signature. The distance is each config's `engine.collisionSemis`, which
the export writes as `cnb:collision-semitones` (LY export spec §5.9). Two hearts
a major third apart leave a gap of about half a semitone between them, the
upper one's point in the lower one's cleft.

The files behind each, its config, export, scores and heads, are listed in
[Maintaining](docs/maintaining.md#the-reference-notations-files).

**An oval's angle** matters because a notehead is held to its height. An oval turned steeper is scaled down to keep that
height, so it comes out narrower, with less ink and a smaller hole. One
turned flatter comes out wider. A wider head reads better when the music is
drawn small, and takes more room along the staff. At 45° an oval is exactly
as wide as it is tall, and heads in one column of a chord can come closest:
two heads stack when they are further apart than the head's vertical chord
through its centre, which is shortest at 45° and grows as the oval turns
flatter or steeper. The
[Oval-4-3579 investigation](docs/planning/oval-4-3579-investigation.md)
works through the trade.

To try the angle without drawing anything, open **More ovals** under the
notehead panel's Shape row: one oval (axes 1.42 : 1) at 20, 25, 30, 45 and
60 degrees, 4 semitones tall, each with its stems through the middle or on
its sides, where its outline is widest. Each is a built-in shape
(`ellipse-20deg` … `ellipse-60deg`, `ellipse-45deg-1p42` and the `-side`
five; their SVGs in `cnb/assets/shapes/ovals/`), sized by a rule's height
as any shape is. The side stems are placed for a staff of 3 semitones a
staff space at 4 semitones tall; on another staff or at another height a
stem's edge sits up to about a tenth of a semitone off the side. Another
angle is drawn in Inkscape (Object › Transform › Rotate) and imported.

## Designing a Notation System

Three guides under [`docs/playbook/`](docs/playbook/) cover the design
workflow:

- **[Tutorial](docs/playbook/tutorial/index.html)** — start here. One
  notation built from start to finish, a notehead drawn in Inkscape to an
  engraved score, one section per step of the Configurator with a picture of
  each (on the site at `/tutorial/`, linked from the app's header). A
  browser test builds it through the app at every change, so it stays
  current.
- **[Notation-builder playbook](docs/playbook/notation-builder-playbook.md)** —
  the platform model, what the platform can and cannot express (five
  architectural invariants, with exemplar systems and evidence), and how much
  of the published-systems gallery it reproduces.
- **[Making a notation with an AI](docs/playbook/ai-assisted-workflow.md)** —
  what to give an AI, how it checks what it wrote, a prompt for each part and
  one for a whole notation with an answer to each, and what an AI should not
  make up.
- **[The examples](cnb/assets/examples/README.md)** — every example config,
  with its staff, its noteheads and what is unusual in it.

## Known limitations

The Configurator reproduces most of the published chromatic-staff gallery, but
not all of it. Its limits are five architectural invariants, set out with
exemplar systems, evidence and redesign paths in
[Part 2 of the notation-builder playbook](docs/playbook/notation-builder-playbook.md#part-2--what-the-platform-can-and-cannot-do).
Four are hard limits:

- **I1 — Horizontal staff orientation.** Pitch runs up the page on a
  horizontal staff; vertically read systems (the Klavar family) are out of
  scope.
- **I3 — Duration lives in the notehead.** Duration is hollow/solid, a
  distinct shape per duration, or a repeat count; duration drawn as the
  horizontal extent of the glyph (Dodeka and other proportional systems) is
  not expressible. Reproduce such systems with traditional durations.
- **I4 — Per-octave staff periodicity.** The staff pattern repeats in every
  octave; a bounded staff whose pattern continues as ledger lines beyond a
  fixed span (Note for Note, the Express Stave family) renders as the
  continuous form.
- **I5 — Absolute pitch anchoring.** Lines and rules mean absolute pitch
  classes; a movable-tonic system (Thumline) needs one config per key.

The fifth, **I2 — one pitch per vertical grid position**, is relaxed: the
optional `pitchAxis` config section maps several pitch classes onto one staff
position, disambiguated by notehead shape or horizontal offset, which brings
the Twinline family within reach. With `pitchAxis` absent or disabled the
Configurator behaves exactly as a one-row-per-semitone staff. The re-tiering
is recorded in
[§9 of the feasibility matrix](docs/research/gallery-survey/feasibility-matrix.md#9-amendment-2026-10-31-set-014-twinline-family-re-tiered),
and the playbook's Part 2 follows it.

### Under a pitch axis

Two engine behaviours apply only when `pitchAxis` is enabled
([export spec §5.4e](docs/CNB-LY-EXPORT-SPEC.md)):

- **Collision analysis rounds axis positions to whole numbers**, so on a map
  with fractional positions the collision threshold compares rounded
  positions, not exact ones. *Heads share a column from*, in axis units,
  compares exact ones.
- **Dotted notes in two voices at one axis position lose a dot**: both
  noteheads are drawn, but LilyPond removes the dots of the down-stem head.

### What the export carries

Everything the preview shows is exported, or drawn as the engine engraves it:
each note's ledger lines, rules for one key, every size and colour, the clef and
the key signature. Three things to know:

- **Off-key marks** are kept in the file but neither drawn nor exported yet.
- **A text clef** (a register label written in the config file) engraves at the
  engine's own height rather than at its anchor.
- **Two keys with the same notes**, such as C major and A minor, cannot be told
  apart by a rule for one of them, and the checks say so.

Configs saved by earlier versions still load. [Maintaining](docs/maintaining.md#the-preview-and-the-export)
goes through it setting by setting, with the engine version each needs.

## Configuration Model

The Configurator's native format is a JSON configuration that defines a complete notation system:

- **Shapes** — Notehead geometries with SVG paths, LilyPond paths, and stem anchors, for one place or for both the middle and the side
- **Staff** — Semitone pattern, middle and staff spacing
- **Pitch Axis** (optional) — Maps pitch classes onto staff positions for compact staves
- **Ledgers** — Templates with proximity and override trigger rules
- **Notehead Rules** — Cumulative rules assigning shape, hollow, colour by pitch/duration/key (a notehead's colour lives here; there is no palette)
- **Durations** — Duration definitions, representation mode (shapes or repeated heads), the repeated heads' overlap and the Hollows breve
- **Keys** — Key definitions and key-signature settings
- **Clef** — The clefs (built-in, imported or text), the one shown, its anchor and size
- **Display** — Preview rendering settings (pixels per semitone, label styling)
- **Engine** — LilyPond-specific settings (not used in preview)

The same JSON config drives both the live preview and the LilyPond export.

**The schemas** say what a config may hold: every setting in a designer's
words, with its unit and its default, as
[JSON Schema](https://json-schema.org/) 2020-12. They are published at
[configurator.darndestdabbler.org/schemas/](https://configurator.darndestdabbler.org/schemas/),
with examples from the gallery, and kept in [`cnb/schemas/`](cnb/schemas/):
the whole config, and its parts (noteheads, staff, clef, key signature and
engraving settings). A config can be as short as what it changes; one that holds a single part's
sections is imported at that part's step (**Import this part…**), unless it
names the whole config's schema as below. To have an editor check one as you type it, name the schema at its top; the Configurator
keeps the line when it saves:

```json
{
  "$schema": "https://configurator.darndestdabbler.org/schemas/1.0/config.schema.json",
  "version": "1.0"
}
```

A schema refuses a setting it does not know. The Configurator opens the file
anyway, and its checks name the setting and the nearest one it knows, since
a misspelled setting is otherwise silently its default. A few rules span more
than one setting, such as a rule's shape being one the config has; only the
Configurator checks those, and each schema's description lists its own.

## Current Status

Version 1.7.2 is the latest release, and the site runs it. It narrows
Oval-4-48's noteheads. 1.7.1 corrected one fault in 1.7.0, which brought
[a schema for every setting](https://configurator.darndestdabbler.org/schemas/),
[a command](#from-a-terminal) that checks, exports and draws a config,
*Import this part…* for one part of a notation at a time, and
[a guide for an AI](docs/playbook/ai-assisted-workflow.md) that writes one.
Its exports need engine 1.14.0 or later, and `render --engrave` engine 1.15.0
or later.
All rendering, export and UI modules are built and covered by the unit suite
and the browser UAT, and engine round trips hold the engraving of the
reference notations and the tutorial's notation to the preview. What changed
in each release is in [`CHANGELOG.md`](CHANGELOG.md).

## Contributing

Contributions are welcome, and anyone may take the code elsewhere. The
maintainer strongly prefers, and does not require, that the work be done with
[dabbler-ai-orchestration](https://github.com/darndestdabbler/dabbler-ai-orchestration) or something
equivalent: cross-verified by another AI agent, covered by automated tests, and
documented. [`CONTRIBUTING.md`](CONTRIBUTING.md) says how to set up, run the
tests and open a pull request, and [Maintaining](docs/maintaining.md) how the
site is published, how the code is laid out and what the browser tests need.

## License

This work is dedicated to the public domain under the
[CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/)
license — see the [`LICENSE`](LICENSE) file for the full legal text. To the
extent possible under law, the author has waived all copyright and related
or neighboring rights to this work.

Two parts come from fonts under their own licences, kept in
`cnb/assets/fonts/`: the treble, bass and alto clefs are LilyPond's
Emmentaler glyphs, under the SIL Open Font License 1.1
(`OFL-Emmentaler.txt`), and the dozenal clef's digits are TeX Gyre Schola
Bold's, under the GUST Font License (`GUST-TeXGyreSchola.txt`). The Oswald
label font is under the SIL Open Font License too (`OFL.txt`).
