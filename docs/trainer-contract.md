# What the Trainer reads of a configuration

The [Chromatic Notation Trainer](https://github.com/darndestdabbler/chromatic-notation-trainer)
draws its exercises from the same JSON config that the Configurator saves. It
does not read the `.ly` export. This page says which parts of the config it
uses, which it refuses and which it ignores, so that a change to the config
can be judged for what it does to the Trainer.

- It describes the Trainer's **1.1.0**, and was checked against it on January
  1, 2027 (session 129).
- The reader is one function there, `loadNotation` in
  [`packages/core/src/pack/notation.ts`](https://github.com/darndestdabbler/chromatic-notation-trainer/blob/v1.1.0/packages/core/src/pack/notation.ts),
  and its test is `packages/core/test/pack/notation.test.ts`. A config opened
  from a file goes through `packFromFiles`, in `pack.ts` beside it, which also
  reads the notation's name.
- What each setting means is in the [JSON Schemas](../cnb/schemas/index.html)
  and the [architecture plan](CNB-ARCHITECTURE-PLAN-v2.md) §4.

The Trainer fills in few defaults. **Open a config in the Configurator and
save it before giving it to the Trainer**: a saved config has every setting,
and the settings that the Configurator has retired are gone.

## What it reads

*Required* means that the Trainer refuses a config without it. Otherwise the
default is given. The Trainer reads a `null` as absent, except where this
page says otherwise.

| Setting | Required, or its default |
|---|---|
| `version` | required, `"1.0"` |
| `shapes.<name>.svgPath`, `naturalWidth`, `naturalHeight`, `semitoneHeight` | required |
| `shapes.<name>.svgHollowPath` | none. A `null` is refused ([below](#what-it-refuses)) |
| `shapes.<name>.anchors.crotchetUp`, `crotchetDown` | required, each `{ x, y }` |
| `shapes.<name>.anchorsPlace` | none; `"middle"` or `"side"` |
| `shapes.<name>.otherAnchors.crotchetUp`, `crotchetDown` | none; needs `anchorsPlace` |
| `shapes.<name>.reference` | none: the head is centred on its pitch |
| `staff.semitonePattern`, `midpoint`, `semitonesPerStaffSpace` | required, at least one line |
| `ledgers.templates[]`: `semiWithinOctave`, `triggerPCs`, `triggerMode` | required |
| `ledgers.proximityRule` | required |
| `ledgers.beyondStaff` | `"ledgers"` |
| `ledgers.reveal` | `"group"` |
| `ledgers.floating` | `"next-group"` |
| `ledgers.gapLedgersHold` | `true` |
| `ledgers.lineStyle` | `"staff"`; a custom style needs its `thickness`, `color`, `length` and `join` |
| `noteheadRules[]`: `name`, `priority`, `match.pitchClasses`, `match.durations` | required |
| `noteheadRules[].apply`: `shape`, `hollow`, `color` | none; a `shape` must be one of `shapes` |
| `durations.definitions[]`: `name`, `defaultShape`, `defaultHollow`, `hasStem` | required, a `crotchet` among them |
| `durations.representationMode` | required, `"shape"` or `"repeat"` |
| `durations.repeatOverlap` | 1/3; from 0 up to 1 |
| `clef.enabled` | `false` |
| `clef.active` | none; required when the clef is on |
| `clef.glyphs.<active>.kind` | required when `active` is set, `"dozenal"` |
| `clef.glyphs.<active>.semitoneHeight` | automatic |
| `clef.gutter.paddingH` | 12 |
| `keys.enabled`, `keys.keySignature.enabled` | `false`; the signature is drawn when both are on |
| `keys.keySignature.placement.rule` | `"scale-from-tonic"` |
| `keys.keySignature.placement.tonicOctave` | automatic |
| `keys.keySignature.separator`: `enabled`, `color`, `thicknessPct`, `extentSemis` | `true`, `#ffd42a`, 160, 12 |
| `meta.notationLabel` | the file's name. It names a config opened from a file; in a pack, the pack's manifest names the notation |

It also reads two settings that the Configurator has retired and no longer
saves: `keys.keySignature.style`, where it takes only `"notehead-chords"`, and
`keys.keySignature.gutter.paddingH`, 12 when absent.

Where every shape that a notehead can take has `otherAnchors`, the student
chooses the stems' place, and until then the stems stand at the side, whatever
`anchorsPlace` says. Otherwise they stand where `anchors` puts them.

The Trainer draws repeated heads in the engine's counts: 2 for a minim, 4 for
a semibreve and two tied groups of 4 for a breve.

## What it refuses

The Trainer names the setting and loads nothing:

- **A pitch axis that is on** (`pitchAxis.enabled`).
- **A palette**, which only a config saved before the Configurator 1.1.0 has.
  Opening and saving it here moves its colours onto the notehead rules.
- **A shape with no stem anchors.** The Configurator saves a stemless shape
  with `anchors: null`. The Trainer wants anchors for every shape in the file,
  used or not. So it refuses **every notation with conventional noteheads**,
  which is what **New** starts from: their semibreve and breve have no stem.
- **A shape with no cut-out.** The Configurator saves `svgHollowPath: null`
  for one, and the Trainer takes only a path or nothing at all.
- **A glyph or text clef**, even when the clef is off, while `clef.active`
  names it. The dozenal clef is the one it draws.

## What it ignores

These change the Configurator's preview or the engraving, and nothing in the
Trainer. It neither refuses them nor says that they are there:

| Setting | So the Trainer draws |
|---|---|
| `noteheadRules[].apply.heightSemis`, `widthSemis` | the shape at its own size |
| `noteheadRules[].match.keys` | a rule for one key in every key |
| `noteheadRules[].apply.offKeyMark`, `xOffsetStaffSpaces` | no mark and no offset |
| `durations.breveStyle` | a breve in shape mode as one head |
| `shapes.<name>.anchors.minimUp`, `minimDown`, and in `otherAnchors` | a minim's stem where the crotchet's is |
| `keys.keySignature`: `notes`, `upperTonic`, `looks`, `signs`, `stacking`, `heights`, `window`, `columns`, `columnGap`, `alternate`, `placement.position`, `separator.shareThickness` | the key's scale and its upper tonic in two stacks, whatever the signature is |
| `shapes.<name>.ledgers` | nothing: it is for the key signature's marks |
| `keys.definitions` | the keys of the music |
| `timeSignature` | no time signature |
| `engine`, all of it | at its own size; it draws one note at a time, so no heads share a column |
| `shapes.<name>.lilypondPath` and every other `lilypond…` field | the SVG path |
| `clef.glyphs.<active>`: everything but `kind` and `semitoneHeight` | the dozenal clef |
| `display`, `$schema`, every `displayName`, and `meta` but for `notationLabel` | nothing: of a config opened from a file it keeps `meta.author` and `meta.description`, and shows neither |
| `staff.lineDefaults`, `ledgers.lineDefaults` and the other retired settings | lines as the engine draws them |

A setting that the Configurator does not know is ignored too.

## The shared fixture

[`cnb/fixtures/lines-beyond-the-staff.json`](../cnb/fixtures/lines-beyond-the-staff.json)
fixes the one rule that both projects compute for themselves: which lines a
note beyond the staff takes ([the design](planning/lines-beyond-the-staff-design.md)
§1 and §7). For each of the nine reference notations it holds:

- the notation's **nominal head**, its bottom and top in semitones from the
  pitch;
- for each of the 8 combinations of `reveal`, `floating` and
  `gapLedgersHold`, and each semitone from −39 (A0) to 48 (C8), the
  **continued lines** and the **gap ledgers** that the note takes, in
  semitones.

`cnb/fixtures/lines-beyond-the-staff.mjs` writes it from `CNBLedgerSet`, and
`cnb/tests/cnb-ledger-set-tests.js` holds it to that module. It does not fix
how the lines are drawn: the line style, and the joining of neighbouring
notes' lines, are each project's own.

The Trainer keeps a copy, `packages/core/fixtures/lines-beyond-the-staff.json`,
beside copies of the nine configs, and its `test/notation/scene.test.ts` holds
its own drawing to every pitch. Its `packages/core/fixtures/SOURCES.json`
names the Configurator release that the copies came from, which for 1.1.0 is
1.7.2.

## When the config changes

- **A new setting** is ignored by the Trainer until it reads it. Where it
  changes how a note looks, add it to the table above.
- **A setting removed or renamed** breaks the Trainer if it is marked
  *required* above.
- **A change to the lines beyond the staff** changes the fixture. The Trainer
  takes the new fixture and configs together, from one release.

## How this page was checked

- The Trainer's own tests of its loader and of the shared fixture pass.
- Its loader takes the nine reference configs, the default config and
  `sized-config.json` as they are in this repository. Each setting it read of
  them, and of the gallery's and the AI guide's examples, was recorded, and
  the tables above are that record and the code.
- Its drawing gives the lines of this repository's fixture, which is the one the
  Trainer holds, for all 6,336 pitches. Its copies of the nine configs are this
  repository's too.
- Of the 18 gallery files, saved from the Configurator, 6 load. The others
  are refused for what is listed above: a solid shape's `null` cut-out (4), a
  text clef (5), stemless shapes (2) and a pitch axis (1). A notation begun with
  **New** is refused while its noteheads are conventional, and loads with either
  of the other two designs.
- Of the AI guide's 6 examples, the whole notation loads once it is saved from
  the Configurator. The other 5 are one part of a config each, and are refused.
