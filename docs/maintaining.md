# Maintaining the Configurator

What the maintainer, and anyone changing the code, needs beyond the
[README](../README.md) and [`CONTRIBUTING.md`](../CONTRIBUTING.md).

- [Publishing the site](#publishing-the-site)
- [Running the tests and UAT](#running-the-tests-and-uat)
- [The reference notations' files](#the-reference-notations-files)
- [The preview and the export](#the-preview-and-the-export)
- [Architecture](#architecture)
- [Project structure](#project-structure)
- [The records of the work](#the-records-of-the-work)

## Publishing the site

The site is published by `.github/workflows/pages.yml` on each `v*` release
tag. It copies the app with `node cnb/site/assemble-site.mjs <outDir>`
(`index.html`, `src/`, `ui/`, `assets/`; no build), with the schemas, the
tutorial, the guide for an AI, the reference notations' configs beside the
gallery's, and [`llms.txt`](../cnb/site/llms.txt), which tells an AI where each
is.

## Running the tests and UAT

Two suites, the same two that [`dabbler.yaml`](../dabbler.yaml) declares as the
run of record.

**Unit suite (`cnb-unit`)** — every `cnb/tests/*-tests.js` file plus the
gallery gate (`cnb/tests/check-gallery-examples.js`), about 1,700 tests. It
needs Node.js 20+ and `npm install` once (the schemas' tests use `ajv`),
takes no arguments, and runs whole in seconds. With
`lilypond` on `PATH` and the engine cloned beside this repository (or where
`CNB_ENGINE_DIR` points), it also runs the engine round trips, which engrave
the fixtures and hold the engraving to the preview, and takes a few minutes;
without them those tests are skipped, saying why:

```bash
node cnb/tests/run-tests.js     # or: npm test
```

**Browser UAT (`cnb-uat`)** — the Playwright drivers under `cnb/uat/` drive
the real app. The root `package.json` declares only dev tooling
(`playwright-core`, and `ajv` for the unit suite); the app itself stays dependency-free. The prerequisites
are per machine and the suite does not install them. The drivers need Node.js 20+.
Once per clone:

```bash
npm install                                     # installs the locked playwright-core and ajv into node_modules/
npx playwright-core install chromium firefox    # its own installer: the Chromium and Firefox builds it was made for
```

Microsoft Edge is used from its normal installation (Playwright channel
`msedge`). Then:

```bash
npm run uat     # runs every cnb/uat/uat-*.mjs in turn; stops at the first failure
```

Most drivers run in Chromium; `uat-hostile-input.mjs` runs its checklist in
Chromium, Firefox and Edge. A driver whose prerequisites are missing exits 2
naming what is missing. A single driver runs on its own with
`node cnb/uat/uat-<name>.mjs`. `CNB_UAT_CHROMIUM` points the drivers at a
specific Chromium binary, and `CNB_UAT_PLAYWRIGHT` at another directory whose
`node_modules` holds `playwright-core`. Results are recorded in
[`docs/uat-status.md`](uat-status.md).

**The walk-through**, `cnb/uat/uat-tutorial.mjs`, is the stepped editor's
golden path. It builds the tutorial's notation one step at a time, in the
order of the step registry (`cnb/ui/steps.js`), through the controls a
reader uses: it types into fields, clicks, imports the tutorial's SVGs and
picks points. Each stage checks the page and the live config. Then it
compares the result with the tutorial's downloads in
`docs/playbook/tutorial/downloads/`:
- the saved config with `tutorial.json`, leaving out `meta.created` and
  `meta.modified`;
- the two exports with `tutorial.ly` and `tutorial-custom.ly`, byte for
  byte apart from their `%% Date:` line.

So a change that alters the tutorial's result fails it. Two variables
change what it writes:

```bash
CNB_UAT_TUTORIAL_SHOTS=docs/playbook/tutorial/shots node cnb/uat/uat-tutorial.mjs   # refresh the tutorial's screenshots (by default they go to a temporary directory)
CNB_UAT_TUTORIAL_UPDATE=1 node cnb/uat/uat-tutorial.mjs                             # regenerate the three downloads, on purpose, instead of comparing them
```

## The reference notations' files

The nine notations are described in the
[README](../README.md#a-worked-example-checked-in).

For each, `<id>` its name in lower case:

- `cnb/fixtures/<id>-config.json` — the complete design as a loadable config
- `cnb/fixtures/<id>-export-baseline.ly` — its export; tests keep it
  byte-identical
- `cnb/fixtures/joy-to-the-world-<id>.ly` — the Kite score through this
  export; a test engraves it at both stem places with the engine (1.14.0 or
  later) when `lilypond` is on `PATH`
- `cnb/fixtures/sheet-<id>.ly` — its sheet, a chromatic scale and thirds;
  `node cnb/fixtures/engrave-reference-sheets.mjs` writes the nine sheets and
  engraves them and the scores into `docs/reference-notations/`
- `cnb/fixtures/heads/` — the sixteen heads, from the Music Glyph Toolkit 1.2.0,
  each with its four named stem rects. Oval-4-369 and Oval-4-48 share
  `oval-4-narrow-split.svg` and `oval-4-narrow-backslash.svg`. The wide
  `oval-4-split.svg` and `oval-4-backslash.svg`, Oval-4-48's until 1.7.2, are
  in no notation now

**Kite 4-369, the golden one.** This is also the system reproduction used for
release-gate verification:

- `cnb/fixtures/export-kite-4-369.mjs` — its export driver
  (`node cnb/fixtures/export-kite-4-369.mjs out.ly`)
- `cnb/fixtures/joy-to-the-world-configurator.ly` — a score rendering the
  engine repo's golden music through the exported config
- `cnb/uat/uat-kite-pipeline.mjs` — browser driver that authors the same
  system through the editors and proves the UI download is byte-identical
  to the headless export

At 1.0.0 this export, rendered through the engine, passed the engine's golden
assertion suite (74/74) and was pixel-identical to the engine repo's
`joy-to-the-world` golden baseline. Since 1.5.0 it takes the operator's kites,
with stems for the middle and the side, starts its three colours from a black
C (they started from sky blue) and has the clef, the key signature and the
time signature the others have, so its engraving no longer matches that
baseline. The engine round trips in the unit suite hold its preview and its
engraving together.

Oval-4-369, Oval-3-3579, Oval-3-48 and Oval-4-48 had other ovals until 1.5.0.
Their earlier heads stay as `cnb/fixtures/45deg.svg` (the built-in shape
`ellipse-45deg`), `oval-3-3579.svg` and `oval-3-48.svg`, Kite 4-369's as
`kite-up.svg` and `kite-down.svg` (the built-in kites), and the [Oval-4-3579
investigation](planning/oval-4-3579-investigation.md) records how those
were designed.

## The preview and the export

No setting is for the preview alone (since 1.1.0, LY export spec 1.3.10):
the colour-blind preview toggle went with the palette. A notehead's colour is on its rules, and the
export registers the colours the noteheads use; a colour-blind version is a
second config. Off-key marks are kept in the file but neither drawn in the
preview nor exported yet.

Everything the preview shows is exported, or drawn as the engine engraves
it (LY export spec 1.3.9 onward):

- **Ledger rules export.** Every notehead the preview draws engraves the
  ledgers the preview draws for it, in-gap ledgers included (§5.7).
- **Notehead rules scoped to a key export.** The engraving applies them in
  the key the score is in (§6.4). Two keys with the same notes, such as C
  major and A minor, cannot be told apart, and validation says so when the
  rules draw them differently.
- **Every stem is drawn behind its notehead**, and only outside the
  noteheads it passes, solid or hollow, in the preview and by engine 1.13.0
  or later (LY export spec 1.3.31 §4.4d). There is no setting for it.
- **Stems, staff lines and ledgers are the engine's.** The preview draws
  them at LilyPond's sizes: stems 0.13 staff spaces thick and LilyPond's
  length, staff lines 0.1, ledgers 0.2 with rounded ends and 1.5 notehead
  widths long, all black and solid. They have no settings.
- **The key signature's spacing is the engine's**, and has no setting. Its
  gold stems have round caps and its ledgers the engraved length. With
  engine 1.4.1 and later a signature's noteheads take the notation's
  ledgers, as the preview draws them, and the signature is spaced by its
  ink, ledgers included.
- **Repeated heads are the engine's.** When longer durations repeat the
  notehead, the preview draws what the engine engraves: minim ×2 and
  semibreve ×4, each head overlapping the last by a share of its own width,
  1/3 by default (`durations.repeatOverlap`, set as a percentage in the
  Overlap field under **Repeated heads** in step 5, Noteheads; it replaced
  the multinote padding, `engine.multinotePadding`). A breve is two tied
  semibreves, 1 staff space apart, the tie black and below the heads, from
  the middle of the first group to the middle of the second. The export
  writes the overlap as `cnb:multinote-overlap`, which needs engine 1.7.0.
  A minim's stem stands on one of its two heads as a single head's does,
  on the last head when the stem is up and the first when it is down; the
  export asks for it with `cnb:multinote-stem-on-head`, which needs engine
  1.9.0. How many heads there are, the gap and the tie are not settings.
- **Hollows' breve is the engine's too.** Under Hollows, one head a note,
  the breve is two hollow heads: a double notehead, overlapping as a
  repeated minim's, or two tied semibreves, 1 staff space apart with the
  black tie below them from the first head's centre to the second's
  (`durations.breveStyle`). The export writes `cnb:breve-style`, with the
  overlap for a double notehead, which needs engine 1.10.0.

Configs saved by earlier versions still load. The retired settings of 1.0.x
(line thickness, colour and style, line overrides, ledger width and ends,
stem thickness and extension, the signature's gutter, repeat counts) and
1.4.0's `engine.stemsBehindHeads` are ignored.

The clef and the rest of the key signature export (LY export spec 1.3.7
§5.5, §5.6, and 1.3.13 §5.5a). A config with no clef shown engraves none,
and one showing the dozenal clef engraves the engine's own. A glyph clef,
imported or a treble, bass or alto clef, is registered and engraves over
the semitones the preview draws it over, its anchor on its pitch, and the
dozenal clef engraves at its size about the middle line (1.3.21, which
needs engine 1.8.0). A text clef (a register label written in the config
file; the Clef step lists one but does not make one) engraves in its font,
colour and size, but at the engine's own height rather than at its anchor. A key signature that is off engraves
none. One that is on engraves with its bar's colour, thickness and extent,
and with an explicit tonic octave. A signature that is not the scale stack
(other notes, stacks, looks or line sets) exports as a table of its marks
for the 105 keys the staff's key picker offers (LY export spec 1.3.15
§5.6a), which needs engine 1.4.0 or later; a key outside it engraves no
signature. Sharps or flats export through the same table (LY export spec
1.3.17), drawn by the engine from its music font in the optical size it
uses for the staff, as the preview draws them, each at its size (LY export
spec 1.3.18), which needs engine 1.5.0 or later. Since engine 1.5.0 a score
engraves at the config's own magnification (`engine.defaultMagnify`). The
signature's model exports through the same table too (LY export spec
1.3.19), which needs engine 1.6.0 or later: each mark's symbols in order (a
dot, then a tail added over it), a symbol placed by its reference point or
moved by an offset where the canvas places it, a symbol that takes no
ledger lines, and sharps and flats in a colour. The Clairnote SN and DN
gallery files use it for Clairnote's own signatures: a dot for each note,
solid on a line or ledger and hollow in a space, with a tail up on each flat
and down on each sharp.

Notehead height and width export too. A rule's size (`apply.heightSemis` /
`apply.widthSemis`, in semitones; step 1's height, the notehead panel's
Size, or the Size row of Advanced › Notehead rules) is engraved as a scaled copy of the shape, registered
under a name such as `crotchet-minim-h1p5-w3` (LY export spec 1.3.4
§4.1c). The gallery configs set no size, so they draw every notehead at its
shape's own size.

## Architecture

The Configurator is a set of independent JavaScript modules (ES modules, no
framework, no build step). Rendering modules are pure functions — config and
example data in, DOM nodes out:

### Foundation

| Module | Purpose |
|--------|---------|
| Config Schema | JSON config definition, validation, defaults, notehead rule resolution |
| Music Theory | Pitch class arithmetic, note naming, octave math |
| Pitch Axis | Sole owner of the pitch → staff-position mapping; identity when `pitchAxis` is off |
| Colour | Colour math and names: the nearest colour name, and the Scheme symbol the export registers for a hex |

### Rendering Stack (config in, DOM nodes out)

| Module | Purpose |
|--------|---------|
| Semitone Grid | Coordinate system (pitch ↔ pixel conversion) and debug overlay |
| Staff Line / Staff | Individual and complete staff rendering |
| Ledger Line / Ledger Set | Individual ledger rendering and display rule evaluation |
| Notehead / Double Notehead | Single and octave-pair notehead rendering |
| Stem | Stem rendering with 4-point anchor model |
| Octave Chord Card | Composite card: labels + staff + ledgers + noteheads + stem |
| Card Collection | Row/grid of cards for pitch range, duration, and key |
| Clef | The shown clef (dozenal, treble, bass, alto, imported or text) at the staff's start, placed on the grid |
| Key Signature | The selected key's signature marks after the clef; the mark table for all 105 keys and the touch check |
| Accidental Glyphs | LilyPond's own sharp and flat outlines (Emmentaler), in each optical size, for the signature |

### Export

| Module | Purpose |
|--------|---------|
| LilyPond Exporter | Generates the `.ly` file from the JSON config ([the export spec](CNB-LY-EXPORT-SPEC.md)) |
| Scheme Emitters | The only way config text reaches the `.ly` file: each value written as inert Scheme or refused |

### UI Components

| Module | Purpose |
|--------|---------|
| Steps | The twelve steps: their order and groups, which are open yet, the sidebar, Next and Back, and the step in the address |
| Preview Display | The staff canvas with its Show, key and size controls, and the clef steps' own preview |
| Notehead Panel | The design choice (conventional, hollows or repeated heads) and the selected noteheads' look: colour (and the suggested colour sets), fill, shape (with More ovals), size, nudge |
| Notehead Inference | The look table, one look per pitch class, written as notehead rules, and which design a notation is |
| Pitch Panel | The middle of the staff, the staff spacing and the nudges |
| SVG Shape Importer | Reads Music Glyph Toolkit SVGs and hand-drawn ones, extracts paths and anchors |
| Built-in Shapes and Clefs | The shapes and clefs offered without an import |
| Staff/Ledger Rule Editor | Staff pattern and ledger template configuration |
| Notehead Rule Editor | Shape/hollow/colour/size rules by pitch, duration, key (Advanced) |
| Common Properties Editor | Durations and engine settings (Advanced) |
| Clef Editor | The Clef dropdown, glyph import, a clef's anchor, height and the pitch it sits on |
| Key Signature Editor | The key signature's four steps: starting points, the 21 spelled notes' symbols, the magnified designer, every key's preview; and the key definitions |
| Pitch Axis Editor | Pitch-axis presets and the pitch-class → position map (Advanced) |
| Config Save/Load, Save File | JSON open and save, through the browser's save dialog where it has one |
| Config Export | The checks, and the validated LilyPond download with the notation's name, suffix, label and footnote |
| History, Kept Work | Undo and redo; the design in progress kept in the browser |

See [CNB-ARCHITECTURE-PLAN-v2.md](CNB-ARCHITECTURE-PLAN-v2.md) for the complete modular architecture plan.

## Project structure

```
├── cnb/
│   ├── index.html                   Application entry point
│   ├── src/                         Module source files
│   │   ├── cnb-config.js            Config defaults + validation
│   │   ├── cnb-config-keys.js       The config's known settings and their kinds
│   │   ├── cnb-music.js             Music theory utilities
│   │   ├── cnb-pitch-axis.js        Pitch axis (pitch → staff position)
│   │   ├── cnb-color.js             Colour math and names
│   │   ├── cnb-grid.js              Semitone grid coordinate system
│   │   ├── cnb-staff-line.js        Staff line renderer
│   │   ├── cnb-staff.js             Complete staff renderer
│   │   ├── cnb-ledger-line.js       Ledger line renderer
│   │   ├── cnb-ledger-set.js        Ledger display rule engine
│   │   ├── cnb-notehead.js          Notehead renderer
│   │   ├── cnb-double-notehead.js   Octave-pair renderer
│   │   ├── cnb-stem.js              Stem renderer
│   │   ├── cnb-card.js              Octave chord card
│   │   ├── cnb-collection.js        Card collection layout
│   │   ├── cnb-clef.js              Clef renderer
│   │   ├── cnb-key-signature.js     Key signature renderer
│   │   ├── cnb-accidental-glyphs.js The signature's sharp and flat
│   │   ├── cnb-lilypond.js          LilyPond exporter
│   │   └── cnb-scheme.js            Scheme emitters for the exporter
│   ├── ui/                          UI components (steps, panels, editors, importer, config IO, preview)
│   ├── cli/                         The command: validate, export, render (cnb.mjs)
│   ├── schemas/                     The config's JSON Schemas and their page
│   ├── assets/
│   │   ├── examples/                The examples' index, the gallery's configs (gallery/) and an AI's (ai/)
│   │   ├── shapes/                  Built-in noteheads' SVGs (conventional/, ovals/)
│   │   └── fonts/                   The Oswald label font and the font licences
│   ├── tests/
│   │   ├── run-tests.js             Test runner
│   │   └── cnb-*-tests.js           Per-module test files
│   ├── test-pages/
│   │   └── test-*.html              Visual test pages per module
│   ├── fixtures/                    Reference notations, export baselines and round-trip scores
│   ├── site/                        assemble-site.mjs, which copies the app into the GitHub Pages site, and llms.txt
│   └── uat/                         Browser UAT drivers (Playwright)
├── .github/
│   ├── ISSUE_TEMPLATE/              The forms for a fault and an idea
│   ├── pull_request_template.md     What a pull request says
│   └── workflows/                   pages.yml deploys the site on each release tag; tests.yml runs the unit suite
├── AGENTS.md, CLAUDE.md             Instructions for an AI working here
├── CONTRIBUTING.md                  How to contribute
├── CODE_OF_CONDUCT.md, SECURITY.md  How people are treated, and how a security fault is reported
├── CHANGELOG.md                     What changed in each release
├── dabbler.yaml                     Test suites of record
├── package.json                     Dev tooling only (playwright-core for the UAT, ajv for the unit suite, both for the command)
├── version.json                     Product version
└── docs/
    ├── CNB-ARCHITECTURE-PLAN-v2.md
    ├── CNB-LY-EXPORT-SPEC.md        What the LilyPond export holds, in one place
    ├── images/                      The README's screenshot
    ├── maintaining.md               This page
    ├── planning/                    Design documents, investigations and mock-ups
    ├── playbook/                    The tutorial, the notation-builder playbook and the guide for an AI
    ├── reference-notations/         The nine reference notations, engraved
    ├── research/                    Gallery survey and feasibility matrix
    ├── sessions/                    Dabbler session plan and records
    ├── trainer-contract.md          What the Chromatic Notation Trainer reads of a configuration
    └── session-sets/                Earlier session-set records (history)
```

## The records of the work

The monolithic predecessor the modules replaced is no longer in the tree; it is
preserved at git tag `legacy-monolith-final`.

The maintainer's own work runs as numbered Dabbler sessions under
[`docs/sessions/`](sessions/) (the plan is
[`docs/sessions/session-plan.md`](sessions/session-plan.md)).
`docs/session-sets/`, `docs/batons/` and `docs/checklists/` are historical
records of earlier workflows, kept for reference.
