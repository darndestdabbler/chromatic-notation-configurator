# CNB LilyPond Export Format Specification — v1.3 (Pitch Axis)

**Version:** 1.3.33 (Pitch axis / I2 relaxation; engine-handoff reconciliation; path units; preview-only settings; sized shape variants; the staff's range follows its middle; engine behaviours under an axis; the clef and the key signature; stem attachment units; ledger lines and key-scoped rules; colours on the noteheads; stems where the notehead's SVG puts them; the breve as tied semibreves; clefs to choose from; the breve's tie below the noteheads; the key signature's mark table; the signature's ledgers; sharps and flats; sharps and flats sized in semitones; the key signature's placed, coloured and layered symbols; the repeated heads' overlap and the breve's tie between its groups; clefs sized about an anchor; noteheads placed by their shape's reference point; a repeated minim's stem on one of its noteheads; the breve in shape mode, a double notehead or two tied semibreves; the preview's clef where the engine engraves it; the 4-369 ledgers beyond the staff; the staff extensions; the staff extensions' continued lines; stems behind the noteheads; the time signature's size and placement; every stem behind its noteheads; the stems' two places, the false hollow's colour and the engine an export needs; heads that touch, in one column)
**Date:** December 24, 2026 (1.3.33); December 23, 2026 (1.3.31, 1.3.32); December 20, 2026 (1.3.30); December 19, 2026 (1.3.29); December 13, 2026 (1.3.28); December 12, 2026 (1.3.27); December 11, 2026 (1.3.26); November 18, 2026 (1.3.25); November 17, 2026 (1.3.24); November 15, 2026 (1.3.23); November 13, 2026 (1.3.20, 1.3.21, 1.3.22); November 12, 2026 (1.3.19); November 11, 2026 (1.3.14, 1.3.15, 1.3.16, 1.3.17, 1.3.18); November 10, 2026 (1.3.12, 1.3.13); November 9, 2026 (1.3.11); November 8, 2026 (1.3.10); November 7, 2026 (1.3.5, 1.3.6, 1.3.7, 1.3.8, 1.3.9); November 6, 2026 (1.3.4); November 3, 2026 (1.3.2, 1.3.3); October 31, 2026 (1.3.1); July 12, 2026 (1.3 adopted; drafted July 10, 2026)
**Status:** **CANONICAL.** Drafted by
`docs/session-sets/013-pitch-axis-engine-discovery/` session 2 as
`docs/planning/CNB-LY-EXPORT-SPEC-v1_3-draft.md`; adopted (renamed into
`docs/`) by session 1 of `docs/session-sets/014-pitch-axis-implementation/`
under set 013's session-1 GO and the operator's implementation
authorization (013 s2 UAT). The v1.2.1 spec
[`CNB-LY-EXPORT-SPEC-v1_2.md`](CNB-LY-EXPORT-SPEC-v1_2.md) stays in place
for history and remains the base this delta amends.
**The §8a fail-loud gate is LIFTED (1.3.1):** the engine repo's set
`008-pitch-axis-hook` closed on 2026-07-13, and its
`docs/session-sets/008-pitch-axis-hook/configurator-handoff.md` records
E13-1 and E13-2 as shipped with the golden baseline byte-identical. Set 014
session 3 removed the gate in the same change that first emitted §5.4/§6.3,
with an engine round-trip as evidence
([`sessions/session-003/roundtrip/`](sessions/session-003/roundtrip/)).
1.3.1 also reconciles the spec with what the engine actually landed (§5.4a,
§5.4d, §6.3).
**Delta spec:** this document specifies **only the v1.3 additions and
substitutions**. Everything in v1.2.1 not mentioned here is unchanged.
**Companion design:** [`planning/pitch-axis-design.md`](planning/pitch-axis-design.md)
(schema, unit contract, consumer changes, program plan).
**Fixture names:** the reference notation Oval-4-369 (its config, export
baseline and round-trip score in `cnb/fixtures/`) was named 45deg-369 until
session 83 (2026-11-29). The change log below keeps the old name.
**Engine dependency:** engine-repo work items **E13-1** (the
`cnb:get-pitch-staff-position` hook) and **E13-2** (the `x-offset` notehead
field), per
[`session-sets/013-pitch-axis-engine-discovery/s1-engine-coordination.md`](session-sets/013-pitch-axis-engine-discovery/s1-engine-coordination.md)
§6. **Until both ship, the exporter must refuse to export a pitch-axis
config (§8a) — no silent linear `.ly` for a compact system.**

---

## 1. PURPOSE AND CHANGES FROM v1.2.1

v1.3 adds the export surface for the optional `pitchAxis` config section
(an explicit, versioned pitch-class → axis-position map; design §1) and the
notehead-rule `xOffsetStaffSpaces` disambiguation field (design §3).

**The governing compatibility rule:** when `pitchAxis` is absent or
`enabled: false`, the generated `.ly` is **byte-identical to v1.2.1
output** — no new lines, no reordered lines, no changed values. Every v1.3
emission below is gated on `pitchAxis.enabled`, and the disabled code path
in `cnb/src/cnb-lilypond.js` is the literal v1.2.1 code, not an equivalent
re-derivation (design §1.3). The Kite 4-369 round-trip and export-baseline
pins enforce this. *(1.3.2 exception: path data, for linear and axis configs
alike — §4.1b. 1.3.4 addition, also for both: sized shape variants for
rules that set `heightSemis` / `widthSemis`, §4.1c. A config that sets no
size is unaffected. 1.3.5, for both: the staff's range follows its middle,
§5.1a. A config whose `staff.midpoint` is 12 is unaffected. 1.3.7, for
both: the clef and the key signature, §5.5 and §5.6. Every config's export
gains at least `cnb:clef-style`, and every config whose signature is off
gains `cnb:keysig-style 'none`. 1.3.8, for both: stem attachments in
LilyPond's relative units, §4.4b. Every config with stems exports new
attachment values. 1.3.9, for both: the ledger lines, §5.7, which every
config's export gains, and the key dispatch, §6.4, which only a config with
keys on and a key-scoped rule gains. 1.3.10, for both: colours on the
noteheads, §4.5a. Every config's header loses its palette lines, and a
config with colours registers them without the accessible branch. 1.3.11,
for both: an anchor is the stem's centre, §4.4c. Every config with stems
exports new attachment values. 1.3.12, for both: the breve as tied
semibreves, §4.1d. The export text is unchanged; engine 1.3.0 engraves a
repeat-mode breve differently. 1.3.13, for both: clefs to choose from,
§5.5a. Only a config showing the dozenal clef exports anything new,
`'dozenal`. 1.3.14, for both: the breve's tie below the heads, §4.1d. The
export text is unchanged; engine 1.3.1 engraves the tie differently.
1.3.15, for both: the key signature's mark table, §5.6a. Only a config
whose signature is on and is not the engine's scale stack exports anything
new; it needs engine 1.4.0. 1.3.16, for both: the signature's ledgers,
§5.6a and §5.7. Only a config exporting the mark table with marks beyond
the cards' pitches gains ledger entries; the five export baselines are
byte-identical. 1.3.17, for both: sharps and flats, §5.6a. Only a config
whose signature draws sharps or flats exports anything new, through the
mark table; the five export baselines are byte-identical. 1.3.18, for
both: sharps and flats sized in semitones, §5.6a. Only a config whose
signature draws sharps or flats exports anything new, each sign's scale
and the columns laid out for it; it needs engine 1.5.0. The five export
baselines are byte-identical. 1.3.19, for both: the key signature's
placed, coloured and layered symbols, §5.6a. Only a mark-table signature
using the model's placements, added symbols, symbols without ledgers or
coloured signs exports anything new; it needs engine 1.6.0. Every table
that uses none of them, and the five export baselines, are byte-identical.
1.3.20, for both: the repeated heads' overlap and the breve's tie, §4.1d.
Every config in repeat mode writes `cnb:multinote-overlap`, which needs
engine 1.7.0; the Kite 4-369 and Oval-4-369 baselines, in repeat mode, gain
that line, and the default, sized and Twinline baselines are
byte-identical. 1.3.21, for both: clefs sized about an anchor, §5.5 and
§5.5a. A glyph clef with an anchor point registers its top as drawn from
it, at an automatic or a set height, and the dozenal clef writes
`cnb:clef-size-semitones`, which needs engine 1.8.0 to keep the numeral on
the middle line. Only a config showing such a clef exports anything new;
the five export baselines are byte-identical. 1.3.22, for both: noteheads
placed by their shape's reference point, §4.1e. A notehead whose shape's
reference point is above or below its origin registers a `-ref` variant,
moved so the point is on the pitch. Only a config with such a shape exports
anything new; the five export baselines are byte-identical, and no engine
change is needed. 1.3.23, for both: a repeated minim's stem on one of its
noteheads, §4.4c. Every config in repeat mode writes
`cnb:multinote-stem-on-head #t`, which needs engine 1.9.0; the Kite 4-369
and Oval-4-369 baselines, in repeat mode, gain that line, Kite's with its
minim attachments centred as its crotchet's, and the default, sized and
Twinline baselines are byte-identical. 1.3.24, for both: the breve in shape
mode, §4.1d. A config in shape mode whose `durations.breveStyle` is
`"double"` or `"tied"` writes `cnb:breve-style`, and `"double"` the
overlap, which needs engine 1.10.0; the five export baselines are
byte-identical. 1.3.26, for both: the 4-369 ledgers beyond the staff, §5.7.
A config whose `ledgers.beyondStaff` is `"octave-groups"` writes its ledger
table over the piano's range, engine semitones −39 to 48, the ledgers beyond
the staff continuing its octave groups; no engine change is needed. Only the
Kite 4-369 and Oval-4-369 baselines change; the default, sized and Twinline
baselines are byte-identical. 1.3.27, for both: the staff extensions, §5.7.
`"octave-groups"` is replaced by `"octave-pattern"`, the staff's own lines
continued beyond it, written as ledgers to the same table over the same
range; no engine change is needed. The four reference notations set it, so
the Kite 4-369, Oval-4-369, Oval-3-3579 and Oval-3-48 baselines change; the
default, sized and Twinline baselines are byte-identical. 1.3.28, for both:
the staff extensions' continued lines, §5.7. With `"octave-pattern"` drawn
like the staff lines or in a custom style, the export splits each pitch's
lines: the gap ledgers stay in `cnb:ledgers-by-semitone` and the continued
lines go to `cnb:continued-lines-by-semitone`, with a custom style's
`cnb:continued-line-*` settings, which needs engine 1.11.0. The four
reference baselines change again; the default, sized and Twinline
baselines are byte-identical. 1.3.29, for both: stems behind the noteheads,
§4.4d. A config whose `engine.stemsBehindHeads` is set writes
`cnb:stems-behind-heads #t`, which needs engine 1.12.0; no fixture sets it,
so the seven export baselines are byte-identical. 1.3.30, for both: the time
signature's size and placement, §5.8. A config whose `timeSignature` sets a
size or a pitch for its anchor writes `cnb:time-signature-size-semitones` or
`cnb:time-signature-centre-semitones`, which needs engine 1.12.0; the
default sets neither, so the seven export baselines are byte-identical.
1.3.31, for both: every stem behind its noteheads, §4.4d.
`engine.stemsBehindHeads` is retired and `cnb:stems-behind-heads` is never
written; only the Oval-4-48 baseline, whose config set it, changes, by that
line. 1.3.32, for both: the stems' two places, §4.4e, the false hollow's
colour, §4.4d, and the header's engine line, §3a. Every config's header
gains one line naming engine 1.13.0; a shape that names its stems' place
writes it, one with stems for both places the other place's points too, and
a notation whose shapes all have both `cnb:stem-place`; a false hollow
whose colour is not white writes `cnb:false-hollow-color`. The eight export
baselines change by the header's line alone. 1.3.33, for both: heads that
touch, in one column, §5.9. A config whose `engine.collisionSemis` is a
number writes `cnb:collision-semitones`, and not `cnb:collision-threshold`,
which needs engine 1.14.0, the engine every header now names. The nine
reference notations' baselines gain that line, and the two that had a
`cnb:collision-threshold` lose it; the default, sized and Twinline baselines
change by the header's line alone.)*

Summary of additions:

| Area | v1.2.1 | v1.3 (only when `pitchAxis.enabled`) |
|---|---|---|
| Section B staff geometry | linear `cnb:staff-line-positions` formula | axis formula (§5.4a) + the compiled pitch-axis procedure (§5.4b) |
| Section A4 attachments | ÷ `staff.semitonesPerStaffSpace` | ÷ `pitchAxis.axisUnitsPerStaffSpace` (§4.4a); since 1.3.8 relative to the notehead's extent, linear and axis alike (§4.4b); since 1.3.11 half a stem outward of the anchor, the stem's centre (§4.4c) |
| Section B staff-line thickness | `(pct/100) × (1/sps)` | `(pct/100) × (1/axisUnitsPerStaffSpace)` (§5.3a) |
| Section C alist | — | optional `(x-offset . N)` field (§6.3) |
| Clef and key signature (1.3.7, linear and axis alike) | nothing written | `cnb:clef-*`, A6 `cnb:register-clef!`, `cnb:keysig-*` (§5.5, §5.6) |
| Ledger lines and key-scoped rules (1.3.9, linear and axis alike) | the engine's own ledgers; Section C resolved with no key | `cnb:ledgers-by-semitone` and NoteHead overrides (§5.7); Section C dispatch on the key (§6.4) |
| Section A5 colours (1.3.10, linear and axis alike) | palette colours, with a `cnb:use-accessible-colors` branch | each colour the noteheads use, once, named from its hex; no branch (§4.5a) |
| The breve in repeat mode (1.3.12, linear and axis alike) | 4 heads, as a semibreve | two semibreve groups, tied, as engine 1.3.0 engraves it; since 1.3.14 one tie below the heads, first head's centre to the last's, as engine 1.3.1 engraves it; export text unchanged (§4.1d) |
| Clefs to choose from (1.3.13, linear and axis alike) | glyph and text clefs | the dozenal clef as `cnb:clef-style 'dozenal`; treble, bass and alto as registered glyphs (§5.5a) |
| The key signature's mark table (1.3.15, linear and axis alike) | `'chord`, the engine's scale stack | any other signature as `cnb:keysig-style 'marks` and `cnb:keysig-marks`, 105 keys (§5.6a) |
| The signature's ledgers (1.3.16, linear and axis alike) | the engine's own rule for signature heads | the notation's, through `cnb:ledgers-by-semitone`, as engine 1.4.1 reads it; an entry for each mark beyond the cards' pitches (§5.6a, §5.7) |
| Sharps and flats (1.3.17, linear and axis alike) | a signature of noteheads only | the traditional signature, each sign `(semi column sharp)` or `(semi column flat)` in the mark table (§5.6a) |
| Sharps and flats sized in semitones (1.3.18, linear and axis alike) | LilyPond's size, a sharp 3 staff spaces tall | each sign's scale as its fourth element, `(semi column sharp 0.6473)`, left out at 1, as engine 1.5.0 reads it (§5.6a) |
| The key signature's model (1.3.19, linear and axis alike) | one mark a head or a sign, its box centred on its column, signs black | each mark its symbols in order, layered at one semitone and column; `(at dx . dy)` placing a symbol's origin; the `symbol` kind, with no ledgers; a sign's colour, as engine 1.6.0 reads them (§5.6a) |
| The repeated heads' overlap (1.3.20, linear and axis alike) | `cnb:multinote-padding` from `engine.multinotePadding`, staff spaces, written when changed | `cnb:multinote-overlap`, a share of the head's width, written in repeat mode; the breve's tie between its groups' centres, as engine 1.7.0 engraves it (§4.1d) |
| Clefs sized about an anchor (1.3.21, linear and axis alike) | a glyph clef's top (`anchorSemi`) and height (`semitoneHeight`) as stored; the dozenal clef at the engine's 3 staff spaces | a glyph clef's top as drawn from its anchor point, at an automatic or a set height; the dozenal clef's `cnb:clef-size-semitones`, scaled about the middle line as engine 1.8.0 engraves it (§5.5, §5.5a) |
| Noteheads placed by their shape's reference point (1.3.22, linear and axis alike) | a notehead's shape centred on its pitch by its origin | a shape whose reference point is off its origin vertically registered for the noteheads as `<registration>-ref`, its path and cutout moved so the point is on the pitch, its attachments unchanged; the key signature's marks keep the unmoved shape (§4.1e) |
| A repeated minim's stem (1.3.23, linear and axis alike) | the minim's attachment point read across the whole group of heads | the stem on one head of the group, the last when up and the first when down, as a single head's: `cnb:multinote-stem-on-head #t`, written in repeat mode, as engine 1.9.0 engraves it (§4.4c) |
| The breve in shape mode (1.3.24, linear and axis alike) | one head | as `durations.breveStyle` says: two heads overlapping, or two heads 1 staff space apart, tied; `cnb:breve-style 'double` (with `cnb:multinote-overlap`) or `'tied`, as engine 1.10.0 engraves it (§4.1d) |
| The 4-369 ledgers beyond the staff (1.3.26, linear staves) | the table for the cards' pitches, 0–24; LilyPond's ledger every staff space beyond them | with `ledgers.beyondStaff` `"octave-groups"`, the table over the piano's range, engine semitones −39 to 48, the ledgers beyond the staff where the octave groups' lines would be (§5.7); replaced in 1.3.27 |
| The staff extensions (1.3.27, linear staves) | `"octave-groups"`, the interim rule | with `ledgers.beyondStaff` `"octave-pattern"`, the table over the piano's range, every pitch its staff extensions and gap ledgers (`CNBLedgerSet.noteLedgers`), as ledgers (§5.7) |
| The continued lines (1.3.28, linear staves) | the staff extensions as LilyPond's ledgers | like the staff lines or custom: the gap ledgers in `cnb:ledgers-by-semitone`, the continued lines in `cnb:continued-lines-by-semitone`, joined across neighbouring notes as engine 1.11.0 draws them, with a custom style's `cnb:continued-line-*`; a key signature's marks keep theirs as ledgers, the notes then reading `cnb:note-ledgers-by-semitone` (§5.7) |
| Stems behind the noteheads (1.3.29, linear and axis alike) | each stem engraved over its noteheads | with `engine.stemsBehindHeads`, `cnb:stems-behind-heads #t`: each stem under its noteheads and a false hollow's overlay, as engine 1.12.0 layers it (§4.4d); retired in 1.3.31 |
| The time signature (1.3.30, linear and axis alike) | LilyPond's own: its two digits 4 staff spaces high, centered on the staff's middle | `timeSignature`'s size, `cnb:time-signature-size-semitones`, and its anchor on a pitch, written as the center above the middle, `cnb:time-signature-centre-semitones`, each only when set, as engine 1.12.0 engraves them (§5.8) |
| Every stem behind its noteheads (1.3.31, linear and axis alike) | `cnb:stems-behind-heads #t` with `engine.stemsBehindHeads` | nothing written, the setting retired: engine 1.13.0 engraves every stem behind its noteheads and only outside their outlines, and the preview draws the same (§4.4d) |
| The stems' two places (1.3.32, linear and axis alike) | four points in every attachment record | the record's `place` and, for a shape with stems for both, the `other` place's points; a minim point the config leaves out is left out; `cnb:stem-place`, the one line that moves every stem, where every shape in use has both, as engine 1.13.0 reads them (§4.4e) |
| The false hollow's colour (1.3.32, linear and axis alike) | white | `engine.falseHollowColor` as `cnb:false-hollow-color`, when false hollows are on and it is not white (§4.4d) |
| The engine an export needs (1.3.32, linear and axis alike) | not named | the header names it, 1.14.0 since 1.3.33 (§3a) |
| Heads that touch (1.3.33, linear and axis alike) | `cnb:collision-threshold`, whole half staff spaces | `engine.collisionSemis` as `cnb:collision-semitones`: a chord's heads that many semitones apart or more share a column, closer ones part, as engine 1.14.0 compares them; the threshold is then not written (§5.9) |
| Validation | v1.2.1 §8 | pitch-axis checks + the fail-loud gate (§8a) |

---

### 3a The engine an export needs (new in 1.3.32, linear and axis configs alike)

The header names the least engine the export needs, after the
Configurator's version:

```lilypond
%% Configurator version: 1.0
%% Needs the Chromatic Notation Base engine 1.14.0 or later.
```

It is one version for every export, the first engine to read everything the
Configurator writes (1.13.0 in 1.3.32; 1.14.0 since 1.3.33, for §5.9) and to
draw every stem as the preview does (§4.4d). An
earlier engine stops with an unbound variable at a setting it lacks, or
draws the stems over the noteheads. It is a comment: nothing checks it.

---

## 4. SECTION A — ADDITIONS

### 4.1b Path data units (new in 1.3.2 — linear and axis configs alike)

Amends v1.2.1 §4.1, which said a pre-baked `data-lilypond-notehead` path is
"emitted verbatim" (audit 2026-11-02, H2 and H3). The engine draws
registered paths in **staff-space units** and does no division of its own
(`cnb/stencils.ly`). The exporter therefore converts every path, from
either source, through one conversion:

- **Pre-baked paths** (`lilypondPath` / `lilypondHollowPath`, read from the
  toolkit's `data-lilypond-*` attributes): the toolkit writes them in
  **semitone units, Y up**: SVG coordinates ÷ 100 (its 100 units per
  semitone), Y negated. The exporter parses them, divides every coordinate
  by `staff.semitonesPerStaffSpace` (`pitchAxis.axisUnitsPerStaffSpace`
  under an axis, the same divisor as the §4.4 / §4.4a attachments), and
  re-emits them from their numbers.
- **Fallback** (`svgPathToLilypond`, for a shape without pre-baked data): the
  SVG `d` path, in the shape's native units with Y down, is converted with
  the toolkit's normalisation. Every coordinate is divided by the shape's
  SVG units per semitone (`naturalHeight / semitoneHeight`, which is 100 for
  toolkit output), Y is negated, and then the same division as above is
  applied. The shape's coordinate origin is its centre, as in the toolkit's
  output, the preview and the stored stem anchors.

```
staff-space coordinate = semitone coordinate / sps            (pre-baked)
staff-space coordinate = (x, −y) / (naturalHeight / semitoneHeight) / sps   (fallback)
```

Worked check: the Kite (up) notehead, 4 semitones tall at sps 3. The toolkit
writes `(moveto 0 2)`, and the export emits `(moveto 0 0.6667)`, the size
the engine's golden Kite score draws.

Before 1.3.2 the pre-baked path was emitted sps× too large and the fallback
emitted raw SVG coordinates (about 100 × sps too large, and mirrored), so
**1.0.0 exports of shapes with toolkit or fallback paths were mis-scaled and
should be regenerated.** Configs whose stored pre-baked paths had been
hand-divided by sps to compensate (the old Kite and Twinline fixtures) must
store semitone-unit paths instead.

### 4.1c Sized shape variants (new in 1.3.4 — linear and axis configs alike)

A notehead rule's `apply` block may set `heightSemis` and `widthSemis`,
the notehead's absolute size in semitones (architecture plan §4.5). The
engine has no size field. It builds each stencil from the registered path's
numbers, so the exporter carries a size by registering a scaled copy of the
shape.

**When a variant is registered.** The exporter resolves every pitch class
× duration. A size that no matching rule sets takes the shape's own value:
`semitoneHeight` for the height, and the natural width
`naturalWidth × semitoneHeight / naturalHeight` for the width. Each
distinct resolved (shape, height, width) that differs from the shape's own
size gets one variant. Section A registers the shape itself only when some
notehead uses it at its own size.

**Naming.** `<shape>-h<height>-w<width>`. The sizes are in semitones,
formatted with the exporter's standard number formatting (integers bare,
otherwise up to 4 decimals), with the decimal point written `p`. Examples:
`crotchet-minim-h1p5-w3`, and `crotchet-minim-h2p724-w4` for a width-only
rule, where the height is the shape's own 2.724. The cutout and attachment
follow the usual pattern: `<variant>-cutout`, `<variant>-attach`.

**Scaling.** With

```
scale.x = width  / natural width
scale.y = height / semitoneHeight
```

the variant's path and its hollow cutout are the shape's, with every x
multiplied by `scale.x` and every y by `scale.y`. Everything else stays the
same: the §4.1b path conversion (pre-baked or fallback, ÷
`semitonesPerStaffSpace` or ÷ `axisUnitsPerStaffSpace`). *(1.3.8: the
variant's four attachment points are the shape's own. They are written
relative to the registered path's extent (§4.4b), and the scale moves the
anchor and the extent alike, so it cancels. In 1.3.4–1.3.7 they were scaled
with the path. 1.3.11: the half stem added to each point's x does not scale,
so a variant's points are computed at its scale, §4.4c.)* In Section A a comment line names each variant's size, and
its definitions follow the shape's in A1–A4.

**Section C.** A pitch class resolved to a sized variant names the variant
in `shape`, `hollow` and `attachment`. Grouping runs on those symbols, so
the size joins the grouping key beside shape, colour, hollow, attachment
and x-offset. Two pitch classes that differ only in size get separate
clauses.

**Compatibility.** Configs that set no size export byte-identically to
1.3.3. The default, Kite 4-369, Oval-4-369 and Twinline compact baselines
are unchanged. `cnb/fixtures/sized-export-baseline.ly` pins a sized export.
An engine render of that fixture measures every pitch class at its resolved
height and width, within 5% (`cnb/tests/cnb-lilypond-tests.js`).

### 4.1d The breve as tied semibreves (new in 1.3.12 — linear and axis configs alike)

In repeat mode (a resolved `(repeat . #t)`, `durations.representationMode
"repeat"`) the engine engraves a minim as 2 heads and a semibreve as 4,
each overlapping the last by `cnb:multinote-overlap` of the head's width
(since 1.3.20; see *The overlap* below). Before
engine 1.3.0 a breve was the semibreve's 4 heads. Since engine 1.3.0
(engine session 25, its `configurator-handoff.md` in
`docs/session-sets/025-breve-tied-semibreves/`) a breve is **two semibreve
groups, tied**, and the preview draws the same (session 44):

- **Groups.** Each is the semibreve's stencil, unchanged: 4 heads, each
  overlapping the last as the overlap below says.
- **Gap.** The second group starts 1 staff space after the first group's
  right edge (stencil extents). The breve is therefore
  `2 × semibreve width + 1` staff spaces wide.
- **Tie (1.3.14, 1.3.20).** One for the whole breve, below the heads:
  LilyPond's `(make-tie-stencil (cons xa y0) (cons xb y0) 0.12 DOWN)`, xa
  the centre of the first group, xb the centre of the second (since engine
  1.7.0, 1.3.20: it joins the groups as a tie joins two notes; engine 1.3.1
  to 1.6.0 ran it from the first head's centre to the last's), and y0 the
  heads' bottom (the group's lower Y edge), so
  it curves down below them as LilyPond's ties under a note do, with
  LilyPond's default height limit 1.0 and ratio 0.33. Its bow is
  (2/π)·atan(π·0.33·span/2) staff spaces below y0, a bézier sandwich 0.12
  staff spaces thick (angularity 0.5), filled and outlined with a 0.1 line
  (`CNBCard.tiePath`). It is on each notehead of the card's octave pair,
  and a breve row's grid reaches low enough to hold it
  (`CNBCard.tieBottom`, `CNBCollection.gridRange`). Since engine 1.3.1
  (engine session 28, its handoff in
  `docs/session-sets/028-breve-tie-below/`); engine 1.3.0 drew the tie in
  the gap between the groups, on the head's centre line (1.3.12).
- **The tie is black**, whatever the notehead's colour: the engine adds it
  after colouring the head, so it takes LilyPond's default colour (or a
  score's own `NoteHead.color`). The preview draws it black.
- **The breve stays one note**: one NoteHead grob, no Tie grobs, so dots,
  spacing and the per-pitch `repeat` field behave as for any notehead.
  Section C still gets duration category 0 for a breve. With
  `(repeat . #f)` a breve is one head, as before. The ledgers are 1.5
  times the whole width, in the preview and the engraving alike.
- **Durations.** The Configurator's stop at the breve. The engine also
  engraves a longa as 4 tied groups and a maxima as 8; the Configurator
  has no such duration.

**The overlap (1.3.20).** Since session 58 (engine session 39, engine
1.7.0, its handoff in `docs/session-sets/039-repeat-overlap/`) the copies
overlap by a share of each head's own width, one fraction for every shape,
`durations.repeatOverlap`, 1/3 by default (validated as a number from 0 up
to, not including, 1). Each copy starts (1 − overlap) × the head's width
after the last, so at 1/3 a minim is 1 + 2/3 head widths and a semibreve 3.
In repeat mode Section B writes it among the engine settings:

```lilypond
%% Engine settings (non-default)
#(set! cnb:multinote-overlap 0.3333)
```

The engine's default, `#f`, keeps its `cnb:multinote-padding` (−0.5 staff
spaces, which was 58% of the default notehead's width and 37–38% of the
Kite and Oval-4-369 heads), so the Configurator writes the overlap whenever
it is in repeat mode, and never in shape mode. `engine.multinotePadding` is
retired (§5.2a): `cnb:multinote-padding` is never written. The preview
(`CNBCard.repeatLayout`) and the engraving space the copies alike. The
canvas sets the overlap beside the repeat choice, as a percentage.

**The export text.** 1.3.12 and 1.3.14 added nothing to the export: they
changed how engine 1.3.0 and 1.3.1 engrave what was always exported. 1.3.20
writes `cnb:multinote-overlap` in repeat mode, **which needs engine 1.7.0**:
on an earlier engine the variable is unbound and LilyPond stops. **An
export engraved with an engine before 1.3.0 draws a repeat-mode breve as 4
heads, one engraved with engine 1.3.0 ties the gap, and one engraved with
engines 1.3.1 to 1.6.0 ties the first head to the last**, none of which the
preview draws now.

**Verified** by an engine round trip (`cnb/tests/cnb-card-tests.js`,
measured through `cnb/tests/engine-probe.js`): for the Kite 4-369 and
Oval-4-369 fixtures, in repeat mode, every pitch class's engraved breve is
within 0.001 staff spaces of the preview's, in width and in height. The
width is compared with the preview's layout of the engraved head, since
each engraved head is about 0.0002 staff spaces wider than the preview's
(the export writes path coordinates to 4 places) and a breve has 8 heads:
Kite 8.6680 engraved against 8.6683, Oval-4-369 8.6681 against 8.6682;
the preview's own heads give 8.6667 and 8.6674. Since 1.3.14 the round
trip also reads each engraved tie from the stencil (`measureTies`) and
holds it to 0.001 staff spaces, every pitch class, against engine 1.3.1:
its ends half a head in from each edge of the breve and at the heads'
bottom (Kite −0.6667, Oval-4-369 −0.6668, against the preview's −0.6667),
its lowest ink (−1.5530 against −1.5529 for both) and the breve's height
from the heads' top to it (Kite 2.2198, Oval-4-369 2.2197, against
2.2196). The engraved span, 7.3345 and 7.3346, is the preview's 7.3333
and 7.3340 widened by the engraved heads. *(Those figures are engine
1.3.1's, at the old padding.)* Since 1.3.20 the round trip runs against
engine 1.7.0 at overlaps of 1/3 and 0.25 and holds every pitch class's
minim, semibreve and breve width (the minim and semibreve to 0.001 now,
not 5%), the tie's ends at the two groups' centres, each half a group in
from its edge of the stencil, and at the heads' bottom, its lowest ink and
the breve's height, all to 0.001 staff spaces, each head-proportional
length scaled by the engraved head's width over the preview's (the 1 staff
space between the groups does not scale). Kite at 1/3, for example: the
minim 2.2225 engraved against 2.2222, the semibreve 4.0006 against
4.0000.

**The breve in shape mode (1.3.24).** In shape mode (`(repeat . #f)`) a
breve is one head, unless `durations.breveStyle` says otherwise: the
Noteheads step's *Hollows* design (Configurator session 75) lets the
designer choose a **double notehead** or **two tied semibreves**. Since
engine 1.10.0 (its brief,
[`planning/shape-mode-breve-brief.md`](planning/shape-mode-breve-brief.md))
the engine draws them, and the preview draws the same (session 76,
`CNBCard.repeatLayout`):

- **`"double"`**: two copies of the notehead's stencil, cutout and colour
  included, each (1 − overlap) × its width after the last, as a repeated
  minim's two heads; no tie.
- **`"tied"`**: two copies, the second's left edge 1 staff space after the
  first's right edge, and one tie below them as the repeat-mode breve's
  (black, LilyPond's `make-tie-stencil`, at the heads' bottom), from the
  first head's centre to the second's.
- **`"single"`, or none**: one head, as before. Repeat mode's breve stays
  two tied groups of four whatever `breveStyle` says.

The breve stays one note, so its ledgers are 1.5 times the whole width,
and a shape's reference point (§4.1e) moves both heads, the tie running
below them. Section B writes, among the engine settings, in shape mode
only:

```lilypond
%% Engine settings (non-default)
#(set! cnb:breve-style 'double)
#(set! cnb:multinote-overlap 0.3333)
```

or `#(set! cnb:breve-style 'tied)` alone. The overlap is
`durations.repeatOverlap`, 1/3 when unset. **It needs engine 1.10.0**: on
an earlier engine `cnb:breve-style` is unbound and LilyPond stops. A
config with no `breveStyle`, or `"single"`, exports as in 1.3.23; the five
export baselines are byte-identical, and the tutorial's downloads (a
Hollows notation with two tied semibreves) gain the line.

**Verified** by an engine round trip (`cnb/tests/cnb-card-tests.js`,
through `cnb/tests/engine-probe.js`), against engine 1.10.0: on the
default notehead and the tutorial's diamond, at overlaps 1/3 and 0.25,
every card's breve, double and tied, its width, its height and its tie
(its ends and lowest ink) are within 0.001 staff spaces of the preview's,
each head-proportional length scaled by the engraved head's width over the
preview's.

### 4.1e Noteheads placed by their shape's reference point (new in 1.3.22 — linear and axis configs alike)

A shape may carry `reference: { x, y }`, a point in its native SVG units
(Y down), which the key signature has placed on a mark's pitch since session
54 (§5.6a). Since session 60 a notehead puts the same point's **height** on
its pitch, so a shape better placed by its centre of mass than by its middle
sits where it reads best. Its x is not applied to noteheads: the head stays
centred on its column. The notehead panel sets the height by a click on the
shape enlarged, after an import or later.

**The variant.** For each resolved notehead (every pitch class × duration,
and each key branch of §6.4) whose shape has a nonzero `reference.y`, the
registration it would draw with, the shape or its sized variant (§4.1c), is
registered again as `<registration>-ref`: `crotchet-minim-ref`,
`crotchet-minim-h1p5-w3-ref`. Its path and cutout are the registration's,
converted as §4.1b says, with every y moved up by

```
shift = reference.y ÷ (naturalHeight ÷ semitoneHeight) × scale.y   semitones
      ÷ sps                                                       staff spaces
```

(`scale.y` 1 at the shape's own size, `sps` as in §4.1b), so the reference
point lands on the stencil's origin, which the engine puts on the pitch. Its
attachment points are the registration's: they are relative to the path's
extent (§4.4b), which moves with it. A comment line in A1 names the shift.
Section C names the variant in `shape`, `hollow` and `attachment`, so the
reference joins the grouping key through those symbols.

- **The stem** starts at the moved head's attachment point and ends where
  it did, LilyPond's length from the far notehead's pitch; the preview draws
  it so.
- **Ledgers and dots** stay at the pitch: the ledgers are §5.7's by pitch,
  and LilyPond places dots by staff position.
- **Repeated heads** move as a group, and a breve's tie runs below the moved
  heads (§4.1d).
- **The key signature applies it once.** A mark's symbol keeps the unmoved
  registration and its `(at dx . dy)`, which already places the reference
  point (§5.6a), so a shape the noteheads and the marks share is registered
  both ways. A `'chord` signature's heads are drawn by Section C, as
  `-ref`, which carries the height alone, so a notation with a shape whose
  reference is off its origin across (x ≠ 0) exports its signature as the
  mark table instead (`CNBKeySignature.isScaleStack`), each mark placed by
  x and y as the canvas places it. A reference with x 0, as the notehead
  panel picks it, keeps `'chord`, whose heads then sit as the canvas draws
  them.

**Compatibility.** A shape without a reference, or with `reference.y` 0
(every shape in the fixtures and gallery files), exports byte for byte as
in 1.3.21; the five export baselines are unchanged. No engine change is
needed: the variant is ordinary path data.

**Verified** by an engine round trip (`cnb/tests/cnb-card-tests.js`, through
`cnb/tests/engine-probe.js`'s `measureHeads`): with every shape's reference
point 0.3 of its height below its centre, on the default config (in shape
and repeat mode) and Kite 4-369, every card's engraved heads (crotchet,
minim, semibreve and breve, a repeat-mode breve down to its tie), their
tops and bottoms, and their stems' x and both ends,
are within 0.001 staff spaces of the preview's; the dots of dotted
crotchets are where the config without the reference engraves them; and in
repeat mode each breve's tie ends, lowest ink and top follow the moved heads
within 0.001.

### 4.4a Stem Attachment Registrations under a pitch axis

v1.2.1 §4.4 emits attachment points in staff-space units, converted from the
shape's canonical semitone-unit `lilypondAnchors` by dividing by
`staff.semitonesPerStaffSpace` at export time (the 007-s1 D5 rule).

Under a pitch axis, the divisor is **`pitchAxis.axisUnitsPerStaffSpace`**
instead. This is one instance of the design's single substitution rule
(design §1.2): the axis unit takes over the semitone's role in every
semitone→staff-space conversion, so the shape's engraved size relative to
the staff space matches what the preview shows.

Format and 4-point model are unchanged.

*(1.3.8: superseded. Attachments are no longer in staff spaces, so neither
divisor enters; see §4.4b.)*

### 4.4b Stem attachment units (new in 1.3.8, linear and axis configs alike)

This amends v1.2.1 §4.4 and §4.4a (session 33). The engine passes each
`cnb:register-attachment!` point unchanged to LilyPond's
`NoteHead.stem-attachment` (`cnb/stems.ly`). LilyPond reads that point
**relative to the notehead stencil's extent**: −1 is the left (bottom)
edge, 1 the right (top) edge and 0 the extent's centre. The exporter wrote
staff spaces, so every exported stem engraved nearer the notehead's centre
than the preview drew it. The default crotchet's up stem, for example,
engraved 0.105 staff spaces right of centre instead of 0.393.

The exporter now writes each anchor in those units:

```
relative = (2a − (min + max)) / (max − min)        per axis
```

- `a` is the anchor in semitone units, Y up: `lilypondAnchors` as stored,
  or else `anchors` (native SVG units) ÷ SVG units per semitone, Y negated.
- `[min, max]` is the exact extent of the path Section A registers for the
  shape, in the same units. That is the pre-baked `lilypondPath`, or else
  `svgPath` through the §4.1b fallback normalisation. The extent counts
  every segment's end points and each curve's true extremes, not its
  control points, as LilyPond's `make-path-stencil` measures it.
- Values are rounded to 4 places.

The staff-space divisor (§4.4, §4.4a) and a sized variant's scale (§4.1c)
change the path and the anchor alike, so they cancel. A sized variant
registers its shape's points, and an axis config writes the same points as
a linear one. `lilypondAnchors` stay semitone units in the config. In repeat
mode the engine's stencil is the group of repeated heads, and LilyPond reads
the same relative point across the group, as the preview draws it. *(1.3.23:
a repeated minim's stem stands on one head of the group instead, §4.4c.)*

LilyPond puts the stem's **edge** on the attachment point: an up stem's
right edge and a down stem's left edge. Since 1.3.8 the preview does the
same (`CNBStem.geometry`), so the two stems' anchored edges coincide even
though their widths differ (the preview's stem thickness is preview-only,
§5.2a). *(1.3.11: the anchor became the stem's centre and the point is
written half a stem outward of it, §4.4c. The two stems are the same
width since 1.3.9.)*

**Kite worked check.** The kite path spans ±2 semitones on each axis. Its
anchors, 1.8 semitones up and the minim's ∓0.73 across, export as the
engine golden file's `(0 . 0.9)` and `(-0.365 . 0.9)`. The fixture's stem
rects had been placed so that the old ÷ sps conversion produced those
numbers. Session 33 moved them to the true anchors, and the export is
byte-identical. *(1.3.11: the crotchet stems are centred, §4.4c, so the
export no longer matches the golden file's x.)*

**Verified** by an engine round trip (`cnb/tests/cnb-card-tests.js`): the
default shape in repeat mode, crotchet and minim, stem up and down. Each
engraved stem's anchored edge lands within 0.001 staff spaces of the
preview's.

**1.0.0 exports with stems engraved them too near the notehead's centre
and should be regenerated.**

### 4.4c The anchor is the stem's centre (new in 1.3.11, linear and axis configs alike)

This amends §4.4b (session 40). A shape's stem anchor is where the
**stem's centre** goes, as the SVG's stem rect draws it: the importer reads
each anchor at the rect's end-centre, unchanged, so a rect drawn centred on
the notehead centres the stem. In 1.3.8–1.3.10 the anchor was the stem's
edge, so a centred rect (Kite 4-369, Oval-4-369) previewed and engraved half
a stem off centre.

LilyPond still puts the stem's edge on the attachment point, so the
exporter writes each point half the engine's stem outward of the anchor:

```
x = relative(a.x × scale.x + side × 0.065 × sps)       side +1 up, −1 down
y = relative(a.y)
```

- `relative` is §4.4b's, against the extent of the path Section A
  registers, a sized variant's included.
- 0.065 staff spaces is half the engine's 0.13-staff-space stem
  (`CNBStem.THICKNESS`), in semitones by `sps`: `staff.semitonesPerStaffSpace`,
  or `pitchAxis.axisUnitsPerStaffSpace` under a pitch axis. The staff space
  therefore no longer cancels from x.
- The half stem does not scale with a sized variant (§4.1c), so a variant's
  points are computed at its `scale.x` rather than copied from its shape.
  Y is the anchor's alone, as in §4.4b.

The preview draws a one-head stem centred on its anchor. *(1.3.11–1.3.22:
across a repeated group, LilyPond read the attachment across the group's
extent, so the preview placed the anchored edge at the same scaled point and
the centre half a stem inward of it. Since 1.3.23 a repeated minim's stem
stands on one head, below.)*

**The default notehead's stems sit on its sides.** Its anchors are
x ±146.426 SVG units (the path's extent is ±172.426): on its staff of 4
semitones per staff space, the up stem's right edge is on the notehead's
right edge and the down stem's left edge on its left, crotchet and minim.
The default export writes `(1 . 0.3157)` / `(-1 . -0.3157)`. The half stem
is measured in staff spaces, so a staff with other spacing needs other
anchors: each gallery file that carries the default notehead sets them for
its own staff (its semitones, or axis units, per staff space), so every one
exports `(±1 . …)` and draws the stems' outer edges on the notehead's sides
(Schoenberg's slashed ovals on the oval's sides). A config made from the
default that changes the staff's spacing keeps the default's anchors, and
its stems' edges sit a little outside (wider spaces) or inside (narrower)
the sides.

**Exports that change:** every config with stems. Kite 4-369 writes
`(0.0975 . 0.9)` and the minim's `(-0.2675 . 0.9)`, so its crotchet stems
are centred and its export no longer matches the engine golden file's x;
Oval-4-369 writes `(0.0975 . 0.8246)`. The five export baselines were
regenerated. **1.0.0 exports with stems, and exports made while 1.1.0 was in
development, should be regenerated.**

**Verified** by an engine round trip (`cnb/tests/cnb-card-tests.js`): for
every card's octave chord, crotchet and minim, on the default, Kite 4-369
and Oval-4-369 fixtures, the engraved stem's centre lands within 0.001 staff
spaces of the preview's, as do its width and ends.

**A repeated minim's stem on one of its noteheads (1.3.23).** In repeat
mode a minim is two copies of its head, and LilyPond read its attachment
point across the whole group, so the point landed at the same share of the
group as of one head: a centred stem, as on the tutorial's diamonds, stood
in the notch where the two heads meet, in the air (session 69). Since
session 72 (engine session 43, engine 1.9.0, its handoff in
`docs/session-sets/043-repeat-minim-stem/configurator-handoff.md`) the stem
attaches to **one head of the group as a single head's stem does: the last
head when the stem is up, the first when it is down**, a centred stem on
that head's centre (the operator's rule, confirmed from the mock-up in
`docs/planning/repeat-minim-stem-mockups/`; the brief is
`docs/planning/repeat-minim-stem-brief.md`). In repeat mode Section B writes,
after the overlap (§4.1d):

```lilypond
#(set! cnb:multinote-overlap 0.3333)
#(set! cnb:multinote-stem-on-head #t)
```

- **The attachment points are unchanged**: the minim's point, written as
  above, relative to one head. The engine places it on the chosen head and
  rewrites it relative to the group. A point at the head's outer edge stays
  at the group's, so a side stem (the default notehead's) lands where it
  did; a centred one stands on its head's centre, as the crotchet's.
- **The preview** (`CNBStem.geometry`, given the card's repeated heads'
  offsets) draws the stem as a single head's, centred on its anchor, on the
  last head when up and the first when down. Its ends are unchanged.
- **The stem attaches at the same place on a notehead however the minim is
  drawn** (operator, 2026-11-15), so a shape's minim point is not set to
  suit the group. The Kite 4-369 fixture's minim points, 0.73 semitones off
  centre to suit the old placement, are centred as its crotchet's, and its
  export writes `(0.0975 . 0.9)` for both.
- **Unchanged:** crotchets, a single head (shape mode), the stem's length,
  thickness and far end, the overlap; semibreves and longer have no stem.
- **It needs engine 1.9.0**: on an earlier engine the variable is unbound
  and LilyPond stops. Shape-mode exports do not write it.

**Verified** by the engine round trips already in `cnb/tests/cnb-card-tests.js`
(the default notehead in repeat mode, crotchet and minim, up and down; every
card's stem on the default, Kite 4-369 and Oval-4-369 fixtures), run against
engine 1.9.0, each engraved stem within 0.001 staff spaces of the preview's.
Session 73 adds the round trip of the engine's measured figures (the default
notehead, Kite 4-369 and the tutorial's diamonds).

### 4.4d Stems behind the noteheads (1.3.29; every stem since 1.3.31, linear and axis configs alike)

**Every stem is drawn behind its noteheads and clipped to them.** Since
engine 1.13.0 the engine layers every Stem at 997, under the noteheads at
999 and a false hollow's overlay and still over the staff lines, and draws
it only outside its noteheads' outlines, so no part of a stem shows inside
a hollow, true or false. A chord's, a beamed note's and a repeated minim's
stem follow it; flags and beams keep their own layers.

- **Nothing is exported for it.** `engine.stemsBehindHeads` is retired
  (session 105): it is not a default, validated or edited, a config that
  carries it, `true` or `false`, loads without it and without a warning,
  and `cnb:stems-behind-heads` is never written. Engine 1.13.0 still binds
  the variable, so an export made with 1.3.29 or 1.3.30 compiles, and does
  not read it.
- **The preview** draws the same: the cards and step 4's passage draw each
  stem before its noteheads, through a mask that leaves out their outlines
  (`CNBStem.render`), so a stem anchored at a notehead's middle shows from
  its edge outward.
- **Unchanged:** where a stem attaches, its length and its thickness, and
  the key signature's marks.
- **On an engine before 1.13.0** an export of 1.3.31 compiles, with every
  stem over its noteheads.

*(1.3.29 and 1.3.30: LilyPond's own order, each stem over its noteheads,
with `cnb:stems-behind-heads #t`, engine 1.12.0's, written right after
`cnb:false-hollow` when `engine.stemsBehindHeads` was set, for a stem
anchored at a notehead's edge; one anchored at its centre was then hidden.)*

**The false hollow's fill.** The preview fills a hollow drawn as an overlay
with its own background. The engraved page's is `engine.falseHollowColor`,
a `#RRGGBB` colour, white by default, chosen under *False hollow* while it
is on (session 105). Since 1.3.32 (session 106) it is written right after
`cnb:false-hollow`, when false hollows are on and it is not white:

```lilypond
#(set! cnb:false-hollow #t)
#(set! cnb:false-hollow-color "#f4ecd8")
```

White, in either case, writes nothing: it is engine 1.13.0's default. **A
colour needs engine 1.13.0**: on an earlier one the variable is unbound and
LilyPond stops. An engine round trip reads each overlay's colour from the
page, white and tinted, and finds none on a true hollow.

**Verified** by an engine round trip (`cnb/tests/cnb-lilypond-tests.js`,
through `cnb/tests/engine-probe.js`'s `measureDrawingOrder`, which prints
the page as SVG with each Stem and NoteHead tagged), against engine 1.13.0:
the default notation's solid C and hollow C♯, stem up and stem down, in
true-hollow and false-hollow mode, with the retired field `true`, `false`
and absent, engrave every stem before every notehead, the order the cards
draw. Since 1.3.32 another (`measureDrawnShapes`, which reads each stem's
and head's drawn outlines) holds the clipping itself: a chord of two solid
and two hollow default noteheads, its stem through their middles and at
their sides, up and down, true and false hollow. Along seven vertical lines
across the stem's width, each piece LilyPond draws starts and ends within
0.001 staff spaces of what the preview's mask leaves.

### 4.4e The stems' two places (new in 1.3.32, linear and axis configs alike)

A shape may carry stems for two places, the **middle** of the notehead and
its **side** (architecture plan §4.2): `anchorsPlace` names where its
`anchors` are, and `otherAnchors` holds the points at the other place. The
designer picks one place for the whole notation, and since session 106
(engine sessions 53 to 55, the handoff in the engine repository's
`docs/session-sets/053-stem-place/configurator-handoff.md`) the export
carries both, so whoever engraves the file can change the place in one line.

**Section A4** writes the place, and the other place's points under `other`:

```lilypond
#(cnb:register-attachment! 'oval-attach
   (list
     (cons 'place 'middle)
     (cons 'crotchet-up   '(0.1508 . 0.3157))
     (cons 'crotchet-down '(-0.1508 . -0.3157))
     (cons 'other
       (list
         (cons 'crotchet-up   '(1 . 0.3157))
         (cons 'crotchet-down '(-1 . -0.3157))))))
```

- Both sets are converted alike: relative to the registered path's extent
  (§4.4b), half a stem outward of the anchor (§4.4c), at a sized variant's
  scale (§4.1c). The other set is `lilypondOtherAnchors`, or else
  `otherAnchors`.
- **A minim point the config leaves out is left out**, in either set, and
  the engine reads it as the crotchet's. Before 1.3.32 the crotchet's was
  written in its place.
- A shape with one named set writes `place` and no `other`. A shape that
  names no place writes its points as before.

**Section B** writes the place in use, under a comment that names the other
value, where every shape a notehead rule names has both sets
(`CNBConfig.stemChoice`):

```lilypond
%% Every stem's place on its notehead: 'middle or 'side. For the other, write 'side.
#(set! cnb:stem-place 'middle)
```

- It is written although the records' own points are at that place already:
  the line is there to be changed.
- Where some shape in use has one set, or the shapes are at different
  places, nothing is written, and each keeps its own points, the engine's
  default (`#f`).
- **It needs engine 1.13.0**: on an earlier engine the variable is unbound
  and LilyPond stops.

**Verified** by an engine round trip (`cnb/tests/cnb-card-tests.js`),
against engine 1.13.0: the default notehead with stems for both places, one
set with minim points of its own and one without. At each place, crotchet
and minim, up and down, at `cnb:default-magnify` 1, 7/4 and 5/2, in repeat
mode, and in an export made at the other place with its one line changed,
every card's stem is within 0.001 staff spaces of the preview's.

### 4.5a Colours on the noteheads (new in 1.3.10, linear and axis configs alike)

This amends v1.2.1 §4.5 (session 37). A config has no palette: a
notehead's colour is its rules' `apply.color`, and `null` (or no rule
setting one) is none, drawn and exported black. A colour-blind version of
a notation is a second config, the same one saved under another name with
other colours, so the export has no accessible branch.

**Section A5** registers each distinct colour the resolved noteheads use
(every pitch class × duration, and with keys on each key branch of §6.4),
once, in first-use order, compared without regard to case, and black when
some notehead is black:

```lilypond
%% --- Register colors ---
#(cnb:register-color! 'sky-blue-50b4e9 "#50b4e9")
#(cnb:register-color! 'puce-cc79a7 "#cc79a7")
#(cnb:register-color! 'black-000000 "#000000")
```

- **The symbol is named from the hex**, the nearest colour name and the
  hex (`nearestColorName` → `toSchemeSymbol`, `cnb/src/cnb-color.js`):
  `#1b9e77` → `shamrock-1b9e77`. `palette.schemeSymbols` is gone, so a
  colour has one name in every export. Section C's `(color . …)` names
  the same symbol.
- **No `#(if (and (defined? 'cnb:use-accessible-colors) …))` block.** The
  exporter never writes or reads `cnb:use-accessible-colors`, and nothing
  changes in the engine: the variable simply stays unset.
- **A palette in a saved config** is moved onto the noteheads when the
  config loads (`CNBConfig.paletteToRules`, called by
  `CNBConfigIO.mergeLoaded`). Each distinct non-black colour of
  `palette.colors` becomes a rule for its pitch classes, below every
  existing rule, so an explicit rule colour still wins, and rules' explicit
  `color: null` ("use the palette") is dropped. The primary colours are
  the ones carried, because they are what the export engraved by default.
  The colour-blind set, `useCBSafe` and `schemeSymbols` are dropped. The
  config previews and exports the same colours as before.
- **Retired settings:** `palette` and `engine.useAccessibleColors`. A
  config that carries them still loads, and neither is read or emitted.

**Baselines.** The five export baselines (default, Kite 4-369, Oval-4-369,
sized, Twinline compact) were regenerated, and the three fixture configs
with palettes were converted. The colours are the same. What changes is the
header (§5.2a), the A5 block above, and Kite's symbol names (its palette
had named them `skyblue-50b4e9` and `rose-cc79a7`; they are now
`sky-blue-50b4e9` and `puce-cc79a7`).

---

## 5. SECTION B — ADDITIONS

### 5.1a The staff's range follows its middle (new in 1.3.5, linear and axis configs alike)

This amends v1.2.1 §5.1, which expanded `staff.semitonePattern` over the
two-octave card range, semitones 0–23, whatever the midpoint (session 28;
design `docs/planning/notehead-first-editor-design.md` §11). The exporter
now expands the pattern over the **24 semitones centred on the middle of
the staff**:

```
staff.midpoint − 12  ≤  S  <  staff.midpoint + 12
```

Each such `S` converts as before: `2 × (S − midpoint) / sps` on the linear
path, and the §5.4a axis formula, deduplicated, under a pitch axis.

Why: the editor moves the pitch by rewriting `staff.midpoint` and the
pattern together (design §3.1). With a fixed 0–23 range, a shift that
carried a line past one edge brought it back at the other, so renaming C to
F♯ on the default 4-8 staff exported `'(-2 2 4 8)` instead of
`'(-4 -2 2 4)`. With the range centred, the exported staff is the same set
of lines relative to its middle for every shift.

Compatibility: at midpoint 12 the range is 0–23, so the default, Kite
4-369, Oval-4-369, the sized fixture and every gallery file except Twinline
export byte-identically. Twinline (midpoint 7) exports
`'(-6 -3 -1 1 4 6)` instead of `'(-3 -1 1 4 6 8)`, three lines either side
of G instead of two below and four above, and its baseline
(`cnb/fixtures/twinline-compact-export-baseline.ly`) was regenerated.

### 5.2a Settings not emitted (new in 1.3.3, linear and axis configs alike)

This amends the v1.2.1 §5.2/§5.3 emit-if-changed tables (audit 2026-11-02,
M1 and M2). The exporter emits only what the engine engraves. These settings
are never emitted:

- **`cnb:stem-thickness`** (from `engine.stemThickness`). The engine defines
  no such variable, so setting it is an "Unbound variable" error that stops
  LilyPond.
- **`cnb:default-staff-line-thickness` and `cnb:default-staff-line-color`**
  (from `staff.lineDefaults`). The engine reads them only in advanced mode
  (`cnb:staff-and-ledger-lines`), which the Configurator does not emit, so
  they were no-ops. §5.3a below therefore describes a conversion that is no
  longer emitted.

**Since 1.3.10 nothing is preview-only.** The last such setting,
`palette.useCBSafe` (the colour-blind preview toggle of 1.3.9), went with
the palette (§4.5a), and the header no longer lists preview-only settings.
The rest of the old list (session 34) is either exported or no longer a
setting:

- **Exported:** ledger rules (§5.7) and key-scoped notehead rules (§6.4).
- **Drawn by the preview as the engine engraves them, and retired as
  settings:** stems (0.13 staff spaces thick, LilyPond's length, the edge
  on the anchor, §4.4b), staff lines (0.1 staff spaces, black, solid),
  ledgers (0.2 staff spaces, rounded, 1.5 notehead widths long), the key
  signature's spacing (0.75 staff spaces after the staff's start or 3.5
  after a clef's left edge, the first notehead centred 4.8636 after it) and
  the repeat counts (fixed, minim ×2, semibreve ×4, and since 1.3.12 a
  breve as two tied semibreves, §4.1d).
  `display.stemThicknessPct`, `display.stemExtension`,
  `engine.stemThickness`, `staff.lineDefaults`, `staff.lineOverrides`,
  `ledgers.lineDefaults`, `ledgers.lineOverrides`,
  `keys.keySignature.gutter` and `durations.repeatCounts` are no longer
  defaults, validated or edited. A config that carries them still loads,
  and none is read or emitted. Validation check 10 (§8) went with the line
  overrides.
- **Replaced (1.3.20):** `engine.multinotePadding`, in staff spaces, by
  `durations.repeatOverlap`, a share of the head's width (§4.1d). It is no
  longer a default, validated or edited; a config that carries it still
  loads, it is not read, and `cnb:multinote-padding` is never emitted.

Since 1.3.10 the header has no color-palette line (1.3.3–1.3.9 named the
palette there when Section A registered its colours, and otherwise wrote
`none (no palette colors are exported)`), and no comment names
`cnb:use-accessible-colors`.

### 5.3a Staff/Ledger Line Thickness under a pitch axis

*(Not emitted since 1.3.3; see §5.2a.)*

The v1.2.1 §5.3 conversion

```
absolute_thickness = (percentage / 100) × (1 / semitonesPerStaffSpace)
```

becomes, when `pitchAxis.enabled`:

```
absolute_thickness = (percentage / 100) × (1 / axisUnitsPerStaffSpace)
```

(thicknessPct remains canonical, expressed against the grid unit — one axis
unit under a pitch axis, one semitone otherwise. Emit-if-changed is still
judged at the pct level.)

### 5.4 Pitch axis (new — emitted only when `pitchAxis.enabled`)

#### 5.4a `cnb:staff-line-positions` through the axis

LilyPond staff positions are half-staff-spaces from center (v1.2.1 §5.1).
Under a pitch axis, each expanded absolute staff semitone `S` converts as:

```
lyPosition = 2 × (positionOfSemi(S) − positionOfSemi(staff.midpoint))
               / axisUnitsPerStaffSpace
```

where `positionOfSemi(s) = pitchClasses[pc(s)].position
+ octave(s) × octaveStride` (design §1.1). The emitted list is
**deduplicated** (two pattern semitones may collapse onto one axis
position; conflicting style overrides for collapsing lines are a validation
error, design PA-6) and sorted.

Degeneracy: with the identity map (position(pc) = pc, stride 12) and
`axisUnitsPerStaffSpace = semitonesPerStaffSpace` this is exactly the
v1.2.1 formula `2 × (S − midpoint) / sps`.

`cnb:semitones-per-staff-space` is still emitted (Always), but **under a
pitch axis its value is `pitchAxis.axisUnitsPerStaffSpace`** (1.3.1,
engine handoff 008 §4.1). The engine's placement consumers moved to the
hook (E13-3/E13-4), but its LENGTH consumers — `cnb:clef-size-semitones`,
`cnb:clef-gutter-semitones`, custom-clef `height-semitones`,
`cnb:keysig-bar-extent-semis` — still divide by this setting, by design:
an absolute-pitch hook cannot map an interval on a non-uniform axis.
Emitting the axis unit makes those settings read "grid units", the same
substitution rule as §4.4a and §5.3a; emitting the linear
`staff.semitonesPerStaffSpace` would mis-size clefs, clef gutters and the
key-signature bar. Linear configs are unaffected.

*(1.3 said the remaining consumers "migrate to the hook"; that was true of
placement only.)*

#### 5.4b The compiled pitch-axis procedure

The exported JSON map compiles to the engine hook proposed by the design
consult and validated by session 1's spike — a procedure from absolute
semitone to LilyPond staff position (half-staff-spaces, the same unit as
`cnb:staff-line-positions`), with the octave anchor **baked in** so that
`staff.midpoint` lands at staff position 0 regardless of clef
(`middleCPosition` does not enter; design §1.2 anchor rule):

```lilypond
%% Pitch axis (pitch-class-map-v1) — 12 pitch classes on 7 positions/octave
%% map [0 0 1 2 2 3 3 4 5 5 6 6] · octave stride 7
%% axis units per staff space: 2 · midpoint semi 7 → axis position 4
#(set! cnb:get-pitch-staff-position
   (lambda (semitone)
     (let* ((pc (modulo semitone 12))
            (oct (/ (- semitone pc) 12))
            (pos (+ (vector-ref #(0 0 1 2 2 3 3 4 5 5 6 6) pc)
                    (* oct 7))))
       (/ (* 2 (- pos 4)) 2))))
```

Generation rules:

- The positions vector is `pitchClasses` sorted by `pc`, values formatted
  with the exporter's standard number formatting (integers bare, floats to
  4 decimals); fractional positions are legal.
- The octave-stride multiplier is `pitchAxis.octaveStride`.
- The subtracted anchor is `positionOfSemi(staff.midpoint)` computed at
  export time and inlined as a literal.
- The divisor is `pitchAxis.axisUnitsPerStaffSpace`, inlined.
- Scheme's `modulo` is floored for a positive modulus, so
  `(modulo -1 12)` = 11 and `oct` is an exact integer for every semitone —
  the same euclidean arithmetic as `CNBMusic.pitchClass` /
  `CNBMusic.octave`, verified into negative octaves by the session-1 render
  (s1 record §3.1).
- Emitted in Section B immediately after the staff-geometry block, before
  the emit-if-changed settings.

**Worked check (the session-1 spike geometry):** `staff.semitonePattern
[2, 5, 8]` (D, F, G♯ → axis positions 1, 3, 5), `midpoint 7` (G → axis 4),
stride 7, axis-units-per-staff-space 2, over the two-octave card range:
§5.4a yields `'(-3 -1 1 4 6 8)` and the procedure sends middle C (semitone
0) to −4 — byte-for-byte the staff and anchor the session-1 spike rendered
and measured (s1 record §2.1, §3.1). *(Since 1.3.5 the range is centred on
the midpoint, semitones −5…18 here (§5.1a), so the same geometry exports
`'(-6 -3 -1 1 4 6)`. The anchor and the procedure are unchanged.)* The stem-direction flip the engine
showed at staff position 0 (s1 §3.3) falls on the midpoint by construction.

#### 5.4c Engine defaults

`cnb:get-pitch-staff-position` defaults to `#f` in the engine (E13-1): the
engine keeps its literal v1.2.1 linear formula on the `#f` path, so an
engine with the hook renders all existing exports byte-identically. The
Configurator emits the setting **only** when a pitch axis is enabled —
emit-if-changed at the section level.

**Semitone numbering under the hook (1.3.1).** The compiled procedure reads
its argument — the engine's `ly:pitch-semitones`, middle C = 0 — directly
as a Configurator semitone: `staff.midpoint` and the map are applied to it
with no octave shift. Configurator semitone `s` and engine semitone `s` are
therefore the same pitch under an axis, and the axis — not the clef — sets
the register. (The linear path differs: there the clef sets the register,
and under the treble clef the engine puts semitone 12 on the middle line,
where the preview puts the default `staff.midpoint`. The set-006 −1 octave
offset of `cnb:keysig-tonic-octave` this note once cited applies on
neither path: §5.6 measures the linear numbering as is.)

#### 5.4d Key-signature octave under a pitch axis (new in 1.3.1)

With the hook set, key-signature marks are PLACED through it, but the
engine still SELECTS which octave of the key to display from
`middleCPosition` unless `cnb:keysig-tonic-octave` is an integer (engine
handoff 008 §4.2). Under an axis that would bring the clef back into what
is shown, so the exporter **always emits an explicit value when a pitch
axis is enabled**, in Section B right after the §5.4b procedure:

```lilypond
%% Key-signature octave — explicit under a pitch axis (engine handoff 008 §4.2)
#(set! cnb:keysig-tonic-octave 0)
```

- Value: `keys.keySignature.placement.tonicOctave` when it is an integer;
  otherwise the octave the preview's auto rule picks for a C tonic,
  `round((staff.midpoint − 6) / 12)` (the `CNBKeySignature.tonicSemi`
  rule at pc 0).
- Numbering: Configurator octaves, emitted **as is** — no −1 offset (see
  the numbering note in §5.4c). Verified by the set-014 session-3
  round-trip: `\key g \major` with the emitted `0` puts the eight marks on
  semitones 7…19, exactly the preview's signature positions.
- Known divergence, auto placement only: the engine takes one octave for
  every key, while the preview's auto rule centers each tonic on the
  midpoint, so the two can differ by an octave for some tonics (for the
  Twinline fixture, midpoint 7: tonics G♯, A, A♯ and B). An explicit
  `tonicOctave` removes the divergence.
- Not emitted for linear configs (byte-identity with v1.2.1).

#### 5.4e Engine behaviours under a pitch axis (new in 1.3.6)

Two things the engine does under a pitch axis that the export cannot
change (engine handoff 008 §5, flags 1 and 2). The exported output is the
same as in 1.3.5; this section only records them.

- **Collision analysis rounds axis positions to whole numbers.** The
  engine's collision machinery reads placed noteheads back as staff
  positions rounded to whole numbers, so `cnb:collision-threshold`
  compares axis distances on that rounded grid. On a map with fractional
  positions, two noteheads whose positions differ by less than a whole
  number can be treated as colliding, or as not colliding, differently
  from what their exact positions would give. Keep this in mind when
  fractional positions are combined with a tight collision threshold.
  *(1.3.33: `cnb:collision-semitones`, §5.9, compares exact axis positions,
  not rounded ones.)*
- **Dotted notes in two voices at one axis position lose a dot.** When two
  voices put notes of the same duration at one axis position, both
  noteheads are drawn (no head is merged away; the `x-offset` field, §6.3,
  separates them), but LilyPond's own merge logic removes the dots of the
  down-stem head. So a dotted pair of that kind shows the up voice's dot
  only. This is upstream LilyPond behaviour; the engine leaves it alone.

---

### 5.5 The clef (new in 1.3.7, linear and axis configs alike)

Before 1.3.7 the exporter wrote nothing for the `clef` section, so every
export engraved the engine's default dozenal clef, which the preview does
not draw. The engine has had a clef configuration since its set 005
(`docs/session-sets/005-clef-configurability/configurator-handoff.md` in
the engine repository), and the exporter now writes it. A clef is *shown*
when `clef.enabled` is on and `clef.active` names a definition
(`CNBClef.activeGlyph`).

**Decision: a config with no clef shown exports `'none`.** That is the
preview's answer, and it includes the default config, whose clef is off.
The dozenal clef is written only when a config shows it (since 1.3.13, the
`dozenal` kind, §5.5a). So `cnb:clef-style` is always written, in Section B
after the staff geometry (and the pitch axis, when one is enabled):

| Config | Section B | Section A |
|---|---|---|
| no clef shown | `#(set! cnb:clef-style 'none)` | — |
| `kind: "dozenal"` (1.3.13) | `'dozenal`, `cnb:clef-size-semitones` (1.3.21), gutter | — |
| `kind: "glyph"` | `'custom`, `cnb:clef-name '<slug of the name>`, gutter | A6: `cnb:register-clef!` |
| `kind: "text"` | `'text`, `cnb:clef-text`, `cnb:clef-size-semitones`, gutter | — |

**Glyph registration (A6).** Section A ends with

```lilypond
%% --- Register clef ---
#(cnb:register-clef! 'express-b
   (list
     (cons 'path '(
         (moveto 0 0)
         …))
     (cons 'anchor-semitones 22.784)
     (cons 'height-semitones 6)))
```

- `path`: the definition's pre-baked `lilypondPath`, re-emitted from its
  numbers, or else `svgPath` converted as a notehead fallback is (§4.1b, Y
  negated) with a divisor of 1. The engine measures the path and scales it
  uniformly to `height-semitones`, so only the shape matters, not its units.
- `anchor-semitones`: the glyph's top edge as the preview draws it
  (`CNBClef.shown(config).top`, since 1.3.21), on the engine's axis,
  middle C = 0 with `middleCPosition` (handoff flag A). A glyph without a
  `reference` has its top at `anchorSemi`, as before; one with a
  `reference` (an anchor point, see *The anchor* below) has it `depth`
  above the anchor, `anchorSemi` being then the anchor's semitone. On a
  linear staff the engine puts semitone 12 on the middle line under the
  treble clef, where the preview puts `staff.midpoint`, so the exporter
  writes `top − staff.midpoint + 12`, the same distance from the middle.
  Under a pitch axis the hook reads Configurator semitones (§5.4c), so it
  writes the top as it is; the preview finds that top by the axis
  position, `depth` above the anchor's, and the engine interpolates a
  fractional top through the hook, as the preview does.
- `height-semitones`: the height the preview draws (`CNBClef.shown(config)
  .height`): `semitoneHeight`, or the automatic height when it is `null`
  (see *The size* below). The path is converted with that height's scale,
  `naturalHeight ÷ height`. `cnb:clef-size-semitones` is not written for a
  glyph clef.
- `color`: the definition's `color`, when it has one (`#RRGGBB`).

**The anchor (1.3.21).** A glyph clef may carry `reference: { x, y }`, a
point in its native SVG units, its anchor point: the treble clef's curl on
its G line, the point between the bass clef's dots on its F line, the alto
clef's middle on its C line, an imported glyph's box centre until a point
is picked on it in the panel. `anchorSemi` is then the semitone the anchor
sits on, and the glyph is drawn and exported with its top
`depth = (reference.y − viewBoxMinY) ÷ naturalHeight × height` above it,
so a clef resized keeps its anchor on its pitch. A glyph without a
reference, every clef saved before 1.3.21 among them, keeps `anchorSemi`
as its top edge, and draws and exports as before. A text clef has no
anchor point: its `anchorSemi` stays its top and `textHeightSemis` its
height.

**The size (1.3.21).** A glyph clef's `semitoneHeight` may be `null`,
automatic, when the definition gives `staffSpaceUnits`, the native units
its glyph has in one of LilyPond's staff spaces (250 for Emmentaler's
clefs). Its height is then `naturalHeight ÷ staffSpaceUnits ×
CNBStaff.symbolSpace(config)`: the glyph's LilyPond size in staff spaces,
each one the staff's *symbol space*, the least of the noteheads' mean
crotchet height, one staff space and 3 semitones (axis units under a pitch
axis), the size the key signature's automatic signs follow (§5.6a). That is
2.724 semitones on the default staff, 3 on Kite 4-369, 2 on Twinline, so a
treble clef is 7.319 symbol spaces tall: 19.937 semitones on the default
staff, LilyPond's 7.319 staff spaces on Kite's. A number set by hand stays
when the noteheads or the staff change. Validation: a finite number above
0, or `null` with a positive `staffSpaceUnits`.

**Text clef.** `cnb:clef-text` is a markup, so the label keeps the
preview's font, colour and bold weight (handoff flag D):

```lilypond
#(set! cnb:clef-text (markup #:with-color "#000000" #:override (cons 'font-name "Georgia, serif Bold") "4"))
#(set! cnb:clef-size-semitones 4)
```

The colour defaults to `#000000` and the font to `Georgia, serif`, as in the
preview. `cnb:clef-size-semitones` is `textHeightSemis`.

**Gutter.** A shown clef gets
`cnb:clef-gutter-semitones = clef.gutter.paddingH ÷ display.pxPerSemi`, the
preview's padding in semitones (handoff flag B). The engine adds the space
on the right only. Since 1.3.25 (session 79) the preview does the same: it
draws the clef 0.75 staff spaces after the staff's start, where the engine
engraves every clef, whatever its gutter or the staff's magnification
(measured against engine 1.10.0), and the gutter on its right. LilyPond
spaces what follows from the clef's origin, so the gutter shows in the
engraving only once the clef and its gutter are wider than that space; the
Clef steps have no setting for it, and the stored `paddingH` is exported as
before. An engine round trip (`cnb/tests/cnb-clef-tests.js`) holds the
treble and dozenal clefs' left edges, with and without a key signature, to
the preview within 0.005 staff spaces at magnifications 1, 7/4 and 5/2.

**Units under a pitch axis.** The engine divides the anchor-free lengths
(`height-semitones`, `cnb:clef-size-semitones`, the gutter) by
`cnb:semitones-per-staff-space`, which is `axisUnitsPerStaffSpace` under an
axis (§5.4a), so they read as grid units, as the preview draws them.

**Known divergence: a text clef's height on the staff.** The engine anchors
only a `'custom` clef. It places a `'text` clef at a fixed height of its
own, so a text clef engraves at its preview size but not at its
`anchorSemi`. Anchoring text clefs is engine work, recorded as a follow-up.

**Verified** by engine round trips (`cnb/tests/cnb-lilypond-tests.js`,
measured through `cnb/tests/engine-probe.js`): a glyph clef on the Twinline
axis with the fractional anchor 13.5 engraves its top and bottom edges at
the preview's positions; a text clef engraves at its preview height; the
default config engraves no clef.

### 5.5a Clefs to choose from (new in 1.3.13, linear and axis configs alike)

The Clef panel offers four clefs (session 45): the engine's dozenal clef
and LilyPond's treble, bass and alto clefs (`cnb/ui/builtin-clefs.js`).

- **The dozenal clef** is the clef kind `"dozenal"`, a definition with no
  path or anchor. It exports `#(set! cnb:clef-style 'dozenal)`, its size and
  the gutter, and registers nothing, so the engine draws its own register
  numeral in its own place. The engine computes the numeral from the
  score's `\clef`, which is not part of the config; the preview draws the
  treble clef's, 50, the engine's numeral when the score sets no clef. Its
  geometry, from `cnb:build-dozenal-clef-stencil`, at LilyPond's size: two
  bold digits, the left one's ink 3 staff spaces tall and drawn at half
  width, the right one 2/3 as tall, the left reaching from 1.5582 below the
  middle line to 1.4418 above it, 2.3859 staff spaces wide. The preview
  draws TeX Gyre Schola Bold's digits, whose metrics and outlines match C059
  Bold, the bold serif LilyPond 2.24 uses.
- **The dozenal clef's size (1.3.21).** Its `semitoneHeight` is the
  numeral's height in semitones (axis units under a pitch axis), or `null`,
  automatic: 3 symbol spaces (§5.5, *The size*), 8.172 semitones on the
  default staff (2.043 staff spaces), 9 on Kite 4-369 (LilyPond's 3).
  Section B writes it after the style:

  ```lilypond
  %% Clef
  #(set! cnb:clef-style 'dozenal)
  #(set! cnb:clef-size-semitones 8.172)
  #(set! cnb:clef-gutter-semitones 0.75)
  ```

  Since engine 1.8.0 (engine session 41, its handoff in
  `docs/session-sets/041-dozenal-clef-size/configurator-handoff.md`;
  released by engine session 42) the size scales the numeral's offsets with
  its height ÷ 3 staff spaces, so every height of it scales about the
  middle line: at 8.172 semitones on the default staff the 50 reaches from
  1.0611 below the middle line to 0.9819 above it, 1.6248 staff spaces
  wide, and the preview draws the same (`CNBClef.extent`,
  `CNBClef.measure`). **It needs engine 1.8.0**: an earlier engine draws
  the numeral at the size but keeps its offsets at their 3-staff-space
  values, so a smaller numeral hangs below the middle line and a larger one
  rides above it. At exactly 3 staff spaces the engraving is the engine's
  own, as before. Validation: a finite number above 0, or `null`.
- **The treble, bass and alto clefs** are glyph clefs (`kind: "glyph"`),
  exported through A6 `cnb:register-clef!` like an imported one: Emmentaler's
  `clefs.G`, `clefs.F` and `clefs.C` (SIL OFL 1.1), their SVG paths converted
  as §5.5 describes. Since 1.3.21 each has its anchor point on its line
  (§5.5, *The anchor*), on the pitch it marks (G, F or C, in the octave
  nearest `staff.midpoint`), and the automatic size, 250 units a staff
  space: 7.319 symbol spaces for treble, 3.104 for bass, 4 for alto (before
  1.3.21, LilyPond's staff spaces, with its top stored).
- **Moving and resizing a clef.** The panel's "Sits on semitone" field (a
  text clef's and an unanchored glyph's "Top at semitone") and its height,
  automatic or a number, and the canvas drag (the clef moves its anchor,
  its bottom edge its height) write through `CNBClefEditor.withAnchor` and
  `withHeight`. A glyph clef grows and shrinks about its anchor and the
  dozenal clef about the middle line, and `anchor-semitones`,
  `height-semitones` and `cnb:clef-size-semitones` carry what the preview
  draws.

Export output is unchanged for every config that does not show the dozenal
clef or an anchored glyph clef; the five export baselines are
byte-identical.

**Verified** by engine round trips (`cnb/tests/cnb-lilypond-tests.js`,
measured through `cnb/tests/engine-probe.js`), against engine 1.8.0, every
engraved top and bottom within 0.001 staff spaces of the preview's: the
dozenal clef at its automatic size on the default staff and Kite 4-369's
and at sizes set by hand (14 semitones on the default staff, 6 on Kite's),
its height and the share of it above the middle line as at 3 staff spaces,
and its width within 2% of the 3-staff-space numeral's, scaled; and the
treble, bass and alto clefs on both staffs, at their automatic size,
resized to 1.5 times it and to 10 semitones, and a treble moved and
resized, each with its anchor, read from the engraved edges, on its
pitch. *(Before 1.3.21: the dozenal clef engraved from −1.5582 to 1.4418
staff spaces, 2.3952 wide against the preview's 2.385, and the treble clef
as placed from −3.79 to 3.529, to 0.005.)*

### 5.6 The key signature (new in 1.3.7, linear and axis configs alike)

Before 1.3.7 the exporter wrote nothing for `keys.keySignature`, so a
config whose signature is off still engraved one from the score's `\key`.
The engine has had a key-signature configuration since its set 006
(`docs/session-sets/006-keysig-configurability/configurator-handoff.md`),
and the exporter now writes it in Section B, after the clef:

- **`cnb:keysig-style 'none`** unless `keys.enabled` and
  `keys.keySignature.enabled` are both on. The default config's signature
  is off, so it exports `'none`. With the signature on, the style is the
  engine's default `'chord` (`notehead-chords`, the one style) and is not
  written.

With the signature on, each bar setting is written only when it differs
from the engine's default:

| Setting | Conversion | Engine default |
|---|---|---|
| `cnb:keysig-bar-color` | `separator.color`, as is | `"#ffd42a"` |
| `cnb:keysig-bar-thickness` | `separator.thicknessPct / (10 × sps)`; **0 when `separator.enabled` is false** | `4` |
| `cnb:keysig-bar-extent-semis` | `separator.extentSemis`, as is | `12` |
| `cnb:keysig-tonic-octave` | linear staff: an integer `placement.tonicOctave`, **as is** | `#f` |

- `sps` is `staff.semitonesPerStaffSpace`, or `axisUnitsPerStaffSpace`
  under an axis. The thickness is in `#:draw-line` units, a tenth of a
  staff space each, so the default 160% at sps 4 is the engine's 4. At
  sps 3 the same 160% is written as 5.3333.
- **A separator that is off** is written as thickness 0. The engine has no
  switch for the bar alone (handoff §3.3), and a zero-width line draws
  nothing. A bar-only switch is recorded as an engine follow-up.
- **The tonic octave on a linear staff has no offset.** Handoff §3.2 gave
  `tonicOctave − 1`, but on a linear staff the engine places semitone `s`
  where the preview does at the default middle (12), so the two octave
  numberings agree. The round trip measures it: `tonicOctave 1` puts G's
  marks on semitones 19–31, exactly the preview's. Automatic placement
  (`null`) writes nothing; the engine's own octave matches the preview's
  automatic rule for the default staff. Under a pitch axis §5.4d writes the
  octave instead, so it is written once.
- `placement.rule` has no engine setting. Since 1.3.9 the signature's
  spacing is the engine's in the preview too (§5.2a), and
  `gutter.paddingH` is retired.

**Verified** by an engine round trip: a G major signature with a styled bar
(`#123abc`, 80%, extent 2) and `tonicOctave 1` engraves its marks' top at
the preview's position and the bar's end at ±extent, with the bar's colour
and a thickness of 0.2 staff space read from its stencil; the default
config engraves no signature.

### 5.6a The mark table (new in 1.3.15, linear and axis configs alike)

Session 48 gave the signature the key-signature designer's settings
(`docs/planning/key-signature-designer-design.md` §4, §6): which notes,
the upper tonic, the looks of all marks, flats, sharps and every second
stack, four stacking rules and their direction, and the middle, bottom,
top or every line set. The engine's `'chord` style draws only the default:
the scale and its upper tonic in two stacks of sevenths on the middle of
the staff. Since engine 1.4.0 (engine session 30, its
`docs/session-sets/030-keysig-mark-list/configurator-handoff.md`) the
engine also draws an explicit list of marks, and the exporter writes one
for every other signature (session 49).

**Which path.** With keys and the signature on, the signature is `'chord`'s
when the settings that apply to it are at their defaults: `notes "all"`,
`upperTonic` on, `stacking "degrees"`, `columns "right"`,
`placement.position "middle"`, and no field set in `looks.all`,
`looks.flat`, `looks.sharp` or `alternate`, and (1.3.22, §4.1e) no shape
with a reference point off its origin across. It then exports as §5.6 says,
byte for byte as before. A setting that does not apply does not count:
under `"degrees"` every key has two stacks, so `separator.shareThickness`
never applies. Any other signature exports the table, in Section B in
place of §5.6's lines:

```lilypond
%% Key signature
#(set! cnb:keysig-style 'marks)
#(define cnb:keysig-marks
   '(
     ;; C major
     (((0 . 0) . (0 2 4 5 7 9 11))
      . ((columns 0.4311 1.2932 2.1553)
         (bars (0.8621 0 24 "#ffd42a" 0.2) (1.7243 0 24 "#ffd42a" 0.2))
         (marks (12 0 head crotchet-minim #f black-000000)
                (14 0 head crotchet-minim #f black-000000)
                …
                (24 2 head crotchet-minim #f black-000000))))
     …
     ))
```

- **105 keys.** One entry for each of the 15 spellings of each of the 7
  modes `\key` names (`CNBMusic.spellings`, `CNBMusic.MODES`), the keys
  the canvas's picker offers. Its key is the tonic's note name (0 = C …
  6 = B) and alteration (`1/2`, `-1/2`, `0`, exact rationals) and the
  key's pitch classes, ascending, as the engine reads them from `\key`. So
  C major and A minor are told apart by their tonics, and F♯ major
  `((3 . 1/2) …)` and G♭ major `((4 . -1/2) …)` by their spellings.
- **Each entry is `CNBKeySignature.marks`** for the key as the picker gives
  it (`CNBPreviewDisplay.withKey`): the key definition with those pitch
  classes that a notehead rule names, else the first defined with them,
  else a key named `"<spelling> <mode>"`, with the tonic and its spelling.
  A key-scoped rule therefore colours the marks of its key, as on the
  canvas.
- **`columns`**: each stack's centre in staff spaces from the signature's
  start. **`bars`**: each gold stem's x in staff spaces, its bottom and top
  in engine semitones, its colour as a hex string and its thickness in
  staff spaces; `(bars)` when there are none.
- **`marks`**: each mark's engine semitone, its column, and `head` with
  the shape, cutout and colour symbols Section A registers, a sized
  variant (§4.1c) where its look is sized. A mark whose shape is not
  defined is left out, as the preview leaves it undrawn. Or, since 1.3.17,
  a sign, `sharp` or `flat` (see *Sharps and flats* below). Since 1.3.19 a
  mark is written as its symbols, and may be placed, coloured or a `symbol`
  (see *The model's symbols* below).
- **Engine semitones** are §5.7's: the preview semitone, less
  `staff.midpoint − 12` on a linear staff, as it is under a pitch axis.
- **Section A** registers the shapes, sized variants and colours the
  table's marks use, besides the noteheads': a look may give the marks a
  colour or size no notehead has.
- **A key the table lacks** (`\key dis \major`, whose D♯ major needs a
  double sharp) engraves no signature, and the engine warns naming it.
- **Not carried under a pitch axis:** a mark's `xOffsetStaffSpaces`, and
  the middle stem's extent as a length (the preview draws
  `separator.extentSemis` as a length; the engine maps the bar's ends
  through the hook). Both are known divergences.

**Spacing (the preview, session 49).** LilyPond spaces a `'marks`
signature by its stencil, measured from renders with a time signature
after it, as in a score. Without a clef its ink starts 0.75 staff spaces
after the staff's start. After a clef its origin (the first stack's left
edge) is 2.9286 after the clef's left edge, whatever its ink (the scale
stack's ink starts 0.5689 into its stencil, hence §5.2a's 3.5). The first
note's head is centred 4.8636 after its ink, as for `'chord`. The ink is
the marks and any ledger of the first or last stack, which reaches 1/6 of
the head's width and its 0.1-staff-space round cap past it. The preview
places the signature so, and draws every signature's ledgers 4/3 of the
head's width plus their caps, and its gold stems with round caps, as the
engine does (`'chord` included).

These figures are at the engine's default magnification, 7/4. Since engine
1.5.0 a score engraves at the config's own (below), and two of them follow
it (session 52, measured from renders at magnifications from 1/2 to 4). After a clef the
origin is LilyPond's 3.5 staff spaces after the clef's box less 1/m, because
the engine draws every clef 1 unmagnified staff space (1/m of the staff's)
right of its box (its `clefs.ly` sets `X-offset` 1): 2.5 at magnification 1,
2.9286 at 7/4, 3.1 at 5/2, and the scale stack's marks 4/7 later. LilyPond
measures them from the clef's origin, a glyph clef's path's x = 0, not from
its ink (session 79, `CNBClef.origin`): the treble clef's ink starts 2 of its
units (0.0055 staff spaces on the default staff) right of its origin and the
bass clef's 13 left, so the marks after them sit that much left or right of
where its ink would put them; the preview follows. The first
note follows a 4/4 time signature 1.15 after the signature and 2 before the
note's centre, so its distance from the ink is 3.15 and the time
signature's width in the optical size drawn: 1.7135 in emmentaler-26,
1.7072 in -23, 1.7 in -20 (4.8501 at magnification 1), down to 1.6486 in
-11 (`TIME_SIGNATURE_WIDTH`, `cnb/src/cnb-key-signature.js`). The
preview follows both for `engine.defaultMagnify`. Below magnification 0.8
LilyPond also keeps the staff lines and the note spacing at their
unmagnified sizes, which the preview does not follow.

**The signature's ledgers (1.3.16).** Since engine 1.4.1 (engine session
33, its handoff in `docs/session-sets/033-keysig-ledgers-by-semitone/`) a
signature head whose engine semitone has an entry in
`cnb:ledgers-by-semitone` takes exactly that entry's ledgers, for `'chord`
and `'marks` alike, so the signature's ledgers are the notation's, as the
preview draws them: on the default 4-8 staff C major gives C and D their
in-gap ledgers and B none. Before it, the engine gave them its own
proximity rule on the head's rounded position (B a ledger, C and D none).
The table covers each mark of the mark table too (§5.7), so a mark on a line
set below or above the cards' pitches has its entry. The scale stack's ink
therefore includes the ledgers of its first and last stacks as the mark
table's does, and the preview spaces it by that ink: 0.75 staff spaces after
the staff's start, its marks 3.5 after a clef's left edge, whatever its
ink, and the first note's head 4.8636 after the ink (session 50). The
engine sizes each head's ledgers from the head's own width, so in a
signature whose marks differ in width (a sized look, or Clairnote's plain
and slashed dots) the preview draws each head's ledgers 4/3 of its own
width and takes the ink from every head and its ledgers.

**Verified** by engine round trips (`cnb/tests/cnb-lilypond-tests.js`,
`cnb/tests/cnb-key-signature-tests.js`, measured through
`cnb/tests/engine-probe.js`). For the default config and the Clairnote DN
gallery file, under each stacking rule, without the upper tonic, with the
tonic and the half steps alone, on the bottom, top and every line set, with
several unshared gold stems and with looks for flats, sharps and every
second stack, in D, B♭ and C major, every engraved head's height, column,
size, fill and colour, every bar's x, ends, colour and thickness, and every
ledger's length are within 0.001 staff spaces of the preview's, and again
at `cnb:default-magnify` 1 and 5/2 and under `\magnifyStaff #2/3`. Against
engine 1.4.1 (1.3.16) every stack's ledgers are the preview's, and the ink
is within 0.001 staff spaces in every signature. The spacing above, the
scale stack's included, is held to 0.005 with and without a clef, at
magnifications 1, 7/4 and 5/2. `\key dis \major` engraves no signature, and
the engine names the key.

**Sharps and flats (1.3.17).** A signature whose `style` is
`"accidentals"` (session 51, key-signature design §5) is the traditional
one, and always exports the table. Each key's sharps, in the order F C G D
A E B, or its flats, in the order B E A D G C F, are each written
`(semi column sharp)` or `(semi column flat)`: the engine semitone of the
note the sign makes (F♯'s sign at F♯), in the octave the place gives that
note in the scale, in its own column from 0, each copy's columns starting
again on every line set. A key with neither writes `(columns)`, `(bars)`
and `(marks)`, and engraves nothing.

```lilypond
     ;; D major
     (((1 . 0) . (1 2 4 6 7 9 11))
      . ((columns 0.356 1.0681)
         (bars)
         (marks (6 0 sharp 0.6473)
                (13 1 sharp 0.6473))))
```

- **The signs are LilyPond's own**, Emmentaler's `accidentals.sharp` and
  `accidentals.flat` (SIL OFL 1.1), drawn by the engine in black. The
  engine scales each sign about its origin by its mark's fourth element,
  centres its scaled box on its column and puts its origin (a sharp's
  centre line, a flat's bowl line) at the semitone's height.
- **Sized in semitones (1.3.18).** At LilyPond's size a sharp is 3 staff
  spaces tall, 12 semitones on the default staff, so the signs are sized as
  the noteheads are (session 52). `keys.keySignature.signs.heightSemis` is
  the sharp's height from the top left of its upper bar to the top left of
  its lower bar, in semitones (axis units under a pitch axis); `null`, the
  default, is automatic: the least of the noteheads' mean height (the twelve
  pitch classes' crotchet noteheads as they resolve with no key), one staff
  space and 3 semitones (`CNBKeySignature.signHeight`): 2.724 on the default
  staff, 3 on Kite 4-369, 1 on a staff with a line every semitone. The
  scale is that height ÷ the sharp's bar spacing in the optical size drawn
  (1.048 or 1.052 staff spaces, measured from its outline) ÷ the semitones
  (axis units) per staff space (`CNBKeySignature.signScale`), 0.6473 on the
  default staff; the flat takes the sharp's scale. Every sign mark writes it
  to 4 places, `(semi column sharp 0.6473)`, and leaves it out when it is 1,
  so the table reads as 1.3.17's at LilyPond's size. Validation takes `null`
  or a finite number above 0, and warns outside 1–12 semitones.
- **The columns are the scaled sign's width apart**, by the box LilyPond measures
  in the optical size it draws the staff with: Emmentaler has eight, and
  LilyPond takes the one whose design size is nearest, by ratio, to 20 pt
  × the staff's magnification. A sharp's box is 1.1 staff spaces wide in
  every size; a flat's is 0.92 in emmentaler-20 (magnification 1) and
  0.9037 in emmentaler-26 (the engine's default 7/4), each times the
  scale. The preview draws each sign's outline from that size
  (`cnb/src/cnb-accidental-glyphs.js`) for `engine.defaultMagnify`, at the
  scale.
- **No ledgers, looks or gold stems.** A sign registers nothing in
  Section A and adds no entry to `cnb:ledgers-by-semitone` (§5.7). The
  scale-note settings (`notes`, `upperTonic`, `looks`, `stacking`,
  `alternate`, `columns`, the separator) do not apply; `placement` does.
- **The magnification a score engraves with.** Since engine 1.5.0 (engine
  session 35, its handoff in
  `docs/session-sets/035-sized-signs-and-magnify/`) a plain score engraves
  at the config's `cnb:default-magnify`: the engine magnifies each staff by
  the value the export sets, as the staff is created. A staff's own
  `\magnifyStaff` still wins, and one that also magnifies itself with
  `#cnb:default-magnify` is not magnified twice. Engine 1.4.1 and earlier
  read the variable when the engine was included, before the export sets
  it, so a plain score engraved at 7/4 whatever the config said, and only a
  staff that magnified itself with `\magnifyStaff #cnb:default-magnify`
  took the config's value. That holds for every glyph, not only the signs;
  the optical size follows whichever magnification the staff has.

**Verified** by engine round trips (`cnb/tests/cnb-lilypond-tests.js`,
`cnb/tests/cnb-key-signature-tests.js`, through `cnb/tests/engine-probe.js`,
which reads the signature's font glyphs). For the default config and Kite
4-369, in the middle, on the bottom line set and on every line set, in C, D
and B♭ major, at the automatic size and 4 semitones set by hand (1.3.18,
against engine 1.5.0), and at magnifications 1, 7/4, 4/5 and 5/2: every
engraved sign's kind, its origin's height and its scaled box, and the
signature's ink, are within 0.001 staff spaces of the preview's, with no
ledgers or bars, and C major engraves nothing. The spacing before the signs
and to the first note, with and without a clef, sharps and flats, at the
automatic size and sizes set by hand, at magnifications 1, 7/4 and 5/2, on
the default staff and Kite 4-369's, is within 0.005.

**The model's symbols (1.3.19).** Since session 54 one model draws every
signature (key-signature design §13): a mark is a base, a notehead, a shape
or a sign, and up to two added symbols drawn over it, placed by a shape's
reference point plus an offset or centred on its stack, and a sign may take a
colour from a look. Since engine 1.6.0 (engine session 37, its handoff in
`docs/session-sets/037-placed-keysig-marks/configurator-handoff.md`; released
by engine session 38) the table carries all of it (session 55), and each
entry is still `CNBKeySignature.marks` for its key:

```lilypond
     ;; D major, the Clairnote SN gallery file: dots, and a tail on each sharp
     (((1 . 0) . (1 2 4 6 7 9 11))
      . ((columns 0.3914 0.9828)
         (bars)
         (marks (2 1 head clairnote-dot #f black-000000)
                (4 1 head clairnote-dot #f black-000000)
                (6 1 head clairnote-dot #f black-000000)
                (6 1 symbol clairnote-tail-down #f black-000000 (at 0 . 0))
                (7 0 head clairnote-dot clairnote-dot-cutout black-000000)
                (9 0 head clairnote-dot clairnote-dot-cutout black-000000)
                (11 0 head clairnote-dot clairnote-dot-cutout black-000000)
                (13 0 head clairnote-dot clairnote-dot-cutout black-000000)
                (13 0 symbol clairnote-tail-down #f black-000000 (at 0 . 0)))))
     ;; D major, the traditional signature, its sharps red and moved
     ;; 0.4 semitones right and 0.5 up (0.1 and 0.125 staff spaces)
     (((1 . 0) . (1 2 4 6 7 9 11))
      . ((columns 0.256 0.9681)
         (bars)
         (marks (6 0 sharp 0.6473 fire-engine-red-cc0000 (at -0.256 . 0.125))
                (13 1 sharp 0.6473 fire-engine-red-cc0000 (at -0.256 . 0.125)))))
```

- **A mark is its symbols, in order**: its base, then each added symbol, all
  at the mark's semitone and column. The engine draws the bars, then every
  head's ledgers, then the marks in the table's order, so the table's order
  is the layer order: a dot, then its tail over it. The preview removes
  repeated marks before it splits a mark into its symbols, so a dot and its
  tail are never merged.
- **Kinds.** A base whose shape takes ledgers is a `head`, as before. A base
  whose shape has `ledgers: false`, and every added symbol, is the new
  `symbol` kind, `(semi column symbol shape cutout color [at])`, drawn as a
  head is but with no ledger lines and no entry in `cnb:ledgers-by-semitone`
  (§5.7). A base `symbol` may be hollow, with its cutout; an added symbol is
  solid, in its mark's colour. Each names its registered shape, a sized
  variant (§4.1c) where its size is not its shape's own, and Section A
  registers the shapes, variants, cutouts and colours the symbols use.
- **`(at dx . dy)`**, the optional last element of a `head`, `symbol`,
  `sharp` or `flat` mark, in staff spaces: the stencil's origin goes to the
  column's x plus `dx` and the semitone's height plus `dy`, and its box is
  not centred. The exporter writes it where the canvas places a symbol other
  than the engine's default (its X box centred on its column, its origin at
  the semitone's height): a shape with a reference point, or whose point is
  moved by an offset or, for an added symbol, by its own; a sign whose mark is
  moved. `dx` and `dy` are the symbol's origin from its stack's line and the
  mark's pitch, Y up, as `marks` gives them: the offset (in semitones, axis
  units under a pitch axis) less the reference point scaled to the symbol's
  size, converted as its path is (§4.1b), so the engine places only origins
  and reads no reference point. A head's ledgers stay at its semitone's staff
  positions and span its placed box, so they move with it along the staff.
- **A sign's colour** follows its scale, `(13 1 sharp 0.6473
  fire-engine-red-cc0000)`, the registered symbol of the look's colour, named
  from its hex (§4.5a). A black sign writes none. A sign's `at` is its
  origin, so an unmoved sign is centred as before and writes none. A
  sign with a colour or an `at` writes its scale even at 1, `(13 1 sharp 1
  (at 0.1 . 0.25))`, so the elements keep their positions.
- **The canvas measures a placed symbol by its path's box** (session 55,
  `CNBNotehead.box`, the exact extent §4.4b's attachments use), not by its
  natural width about its origin: a tail's box lies to one side of its
  reference point. The column step, the ink and a head's ledgers follow that
  box, as the engine's stencils do.
- **The spacing** needs nothing new: the engine's ink is the placed stencils'
  extent, and the preview spaces a mark-table signature by its ink.

The Clairnote SN and DN gallery files use it (session 55): a dot for each
note, solid on a line or ledger and hollow in a space, and on each flat a
tail up and on each sharp a tail down, each tail an imported filled shape
whose reference point is the dot's centre and which takes no ledgers.

**Verified** by an engine round trip (`cnb/tests/cnb-lilypond-tests.js`,
"the model's symbols", through `cnb/tests/engine-probe.js`, which reads each
glyph's colour since session 55), against engine 1.6.0, in C, D, B♭, A and
E♭ major: every head, symbol and sign, by its box at its placement and size,
its fill and its colour, every stack's ledgers and the signature's ink, are
within 0.001 staff spaces of the canvas's, for the default and Kite 4-369
(a false hollow), the Clairnote SN and DN files, the traditional signature on
the bottom line set and on every line set (where two copies meet), an
asymmetric head placed by a reference point, offsets in x and in y, added
symbols at other sizes, a hollow base with no ledgers, coloured and moved
sharps and flats, and the Twinline pitch axis. With every `at` removed from
the export the same round trip fails, symbol by symbol. The spacing round
trip holds the Clairnote SN signature's spacing within 0.005.

**Compatibility.** A config whose signature is off, or is `'chord`'s,
exports byte for byte as in 1.3.14; the five export baselines are
unchanged. A mark table that uses no placement, added symbol, symbol without
ledgers or coloured sign is written as in 1.3.18. One that does needs engine
1.6.0: on 1.5.0 an `at` is ignored and the mark is centred on its column, a
sign's colour is ignored and the sign drawn black, and a `symbol` mark is not
drawn. A table needs engine 1.4.0 or later: an earlier engine does not
know `'marks`. Signature ledgers as the preview draws them need engine
1.4.1; with 1.4.0 they follow the engine's own rule. Sized sharps and
flats need engine 1.5.0: 1.4.1 and earlier ignore a sign's fourth element
and draw it at LilyPond's size, on columns laid out for the scaled signs.

### 5.7 Ledger lines (new in 1.3.9, linear and axis configs alike)

Before 1.3.9 the export wrote no ledger rules, and the engine drew its own
ledgers from the staff's spacing. So in-gap ledgers (the C ledger in the
middle of the 4-8 staff, for example) and any ledger set by a template's
pitch classes showed only in the preview. Since 1.3.9 every notehead the
preview draws engraves exactly the ledgers the preview draws for it.

**The table.** Section B writes, after the staff geometry (and the pitch
axis), one entry for each semitone 0–24, the pitches the preview's cards
draw. Each entry gives the ledgers `CNBLedgerSet.ledgersFor` resolves for a
note there, as LilyPond staff positions (`CNBStaff.lilypondPosition`, half
staff spaces from the middle line, fractional where they fall between
whole positions), and an empty list where the preview draws none:

```lilypond
%% Ledger lines — each notehead the preview draws gets the ledgers drawn
%% there: engine semitone (middle C = 0) → ledger staff positions. Any
%% other pitch keeps the engine's ledger rule.
#(define cnb:ledgers-by-semitone
   '((0 . (-6)) (1 . (-6)) (2 . (-6 -5)) (3 . ()) (4 . ()) (5 . ())
     …
     (24 . (6))
     ))
#(define (cnb:ledgers-of grob)
   (assv (ly:pitch-semitones (ly:event-property (event-cause grob) 'pitch))
         cnb:ledgers-by-semitone))
\layout {
  \context {
    \Voice
    \override NoteHead.ledger-positions =
      #(lambda (grob) (let ((e (cnb:ledgers-of grob))) (if e (cdr e) '())))
    \override NoteHead.no-ledgers =
      #(lambda (grob) (let ((e (cnb:ledgers-of grob))) (and e (null? (cdr e)))))
  }
}
```

- **Keys are engine semitones**, middle C = 0. Under a pitch axis the hook
  reads Configurator semitones as they are (§5.4c), so the key is the
  preview semitone. On a linear staff the engine puts semitone 12 on the
  middle line where the preview puts `staff.midpoint` (§5.5), so the key is
  the preview semitone − (`staff.midpoint` − 12).
- **Each notehead takes its pitch's entry.** LilyPond's
  `NoteHead.ledger-positions` overrides the staff's ledger rule for that
  head, and `no-ledgers` turns its ledgers off when the entry is empty. A
  `\layout` block at the top level of the export carries both: a score's own
  `\layout`, at the top level or in a `\score`, starts from it.
- **Any other pitch keeps the engine's rule.** The preview's staff repeats
  every octave, while the engraved staff has only the exported lines (§5.1a),
  so the preview's rule applied far from the staff would leave a ledger
  floating away from it. The engine's rule reaches the engraved staff.
- **The key signature's marks (1.3.16).** When the export writes the mark
  table (§5.6a), each semitone a mark is on gets its entry too, in order
  with the rest, so a mark on a line set below or above the cards' pitches
  (B♭ major's low B♭ on the default staff's bottom set, at −2) engraves the
  ledgers the canvas draws it. Engine 1.4.1 gives every signature head its
  semitone's entry; a note at such a pitch takes it as well.

**Why not `cnb:ledger-overrides`.** The engine's simple mode does take
explicit ledgers through `cnb:ledger-overrides`, keyed by notehead
position, but its rule is handed the position rounded to a whole number
(half to even), measured. On a staff of 4 semitones per staff space, B
(−0.5) and C (0) share the key 0, yet the preview draws C a ledger and B
none. The table is keyed by the pitch instead, so no two pitches can share
an entry. `cnb:ledger-overrides` and `cnb:ledger-positions` are not
written.

**Verified** by an engine round trip (`cnb/tests/cnb-lilypond-tests.js`,
measured through `cnb/tests/engine-probe.js`): for the default, Kite
4-369 and Oval-4-369 fixtures and every gallery file (Twinline among them),
the octave chord of every card engraves exactly the ledgers the card draws.

**Beyond the staff (1.3.26, 1.3.27).** A staff whose lines come in groups
repeated by octave, as 4-369's 3-6-9 does, engraved LilyPond's ledger every
staff space beyond its outer lines, so a note beyond them took lines no
group of the staff has. A config may choose otherwise with
`ledgers.beyondStaff`:

- `"ledgers"`, the default, and what a config without the field means: the
  table as above, LilyPond's rule beyond it.
- `"octave-pattern"` (1.3.27, session 94): the staff extensions of
  `docs/planning/lines-beyond-the-staff-design.md` §1. The table also
  covers the piano's range, **engine semitones −39 (A0) to 48 (C8)**, and
  every entry, the cards' pitches and the mark table's marks included, is
  `CNBLedgerSet.noteLedgers(config, semi)`: the note's continued lines and
  its gap ledgers, together, as ledgers. Beyond that range the engine's
  rule applies, as before.

The rule (`CNBLedgerSet.lines(config, semi)`, design §1): the engraved
staff is the pattern expanded over `staff.midpoint − 12 ≤ S <
staff.midpoint + 12` (§5.1a). Beyond its outer lines the pattern continues
by octave, in line groups, runs of lines at most
`staff.semitonesPerStaffSpace` apart. A note beyond the staff takes, as
continued lines, every line between it and the staff, the one it is on,
and the next group whole (or, with `reveal "line"`, the next line) once
its nominal head (`CNBLedgerSet.nominalHead`, the twelve crotchet heads'
mean, placed by the shape's reference point) reaches it, or once it floats
touching no line (`floating "next-group"`, the default; `"wait"` waits for
the reach); a gap ledger it touches holds it (`gapLedgersHold`, on by
default). Its gap ledgers are the notation's own (`ledgersFor`), within the
staff and beyond it. On 4-369, below the staff:

| Notes | Lines (semitones) | Staff positions |
|---|---|---|
| C to A, 0 … −3 | −9 −6 −3 | −14 −12 −10 |
| G♯ to C♯, −4 … −11 | −9 −6 −3 | −14 −12 −10 |
| C to A, −12 … −15 | −21 −18 −15 −9 −6 −3 | −22 −20 −18 −14 −12 −10 |

and above it likewise: C to B, 24 … 35, 27 30 33, and C at 36 27 30 33 39
42 45. The lines are LilyPond's ordinary ledgers, through the same table,
so nothing changes in the engine. *(1.3.28: drawn like the staff lines or
in a custom style, the continued lines are the engine's, in a table of
their own; written as ledgers only with `ledgers.lineStyle` `"ledgers"`.
See* The continued lines *below.)*

- **Linear staves only.** Under a pitch axis the setting is not applied,
  and validation warns.
- **`"octave-groups"`** (1.3.26, session 90, the consultants' interim rule,
  `CNBLedgerSet.octaveGroupLedgers`) is replaced outright: validation
  refuses it, and the rule is gone. It was never released.
- **Which exports change:** the four reference notations, which set
  `"octave-pattern"`: the Kite 4-369, Oval-4-369, Oval-3-3579 and
  Oval-3-48 baselines. A config without the setting, or with `"ledgers"`,
  exports as in 1.3.25: the default, sized and Twinline baselines and every
  gallery file are unchanged.
- **The table's comment** says the staff's own lines continue beyond it
  over the piano's range, only when the setting applies.

**Verified** by an engine round trip (`cnb/tests/cnb-lilypond-tests.js`,
measured through `cnb/tests/engine-probe.js`): on the four reference
notations, a single note on every engine semitone from −39 to 48 engraves
exactly `CNBLedgerSet.noteLedgers`, within 0.002 half staff spaces.

**The continued lines (1.3.28, session 96).** The preview draws the
continued lines as the staff itself shown where it is needed: like the
staff lines by default (`ledgers.lineStyle` `"staff"`, or no `lineStyle`),
0.1 staff spaces thick, black, square ends, 2 notehead widths long, and one
line across the neighbouring notes that take it; or in a custom style
(`{ thickness, color, length, join }`). Since engine 1.11.0 (engine
session 48, its handoff in
`docs/session-sets/048-continued-lines/configurator-handoff.md`; released by
engine session 49) the engine draws them so, and with `"octave-pattern"`
and either of those styles the export splits each pitch's lines in two
tables over the same range, engine semitones −39 to 48 (design §6):

```lilypond
%% Ledger lines — each notehead the preview draws gets the gap ledgers
%% drawn there, over the piano's range (A0 to C8): …
#(define cnb:ledgers-by-semitone
   '((-39 . ()) … (0 . ()) …))
%% Lines beyond the staff: the staff's line groups continued, drawn by
%% the engine (1.11.0) — engine semitone → continued-line staff positions.
#(set! cnb:continued-lines-by-semitone
   '((-39 . (-38 -36 -34 … -14 -12 -10)) … (0 . (-14 -12 -10)) …
     (24 . (10 12 14)) …))                  ; Kite 4-369
#(set! cnb:continued-line-thickness 0.15)   ; custom only
#(set! cnb:continued-line-color "#1a1a1a")  ; custom only
#(set! cnb:continued-line-length 2.5)       ; custom, when not 2
#(set! cnb:continued-line-join #f)          ; custom, when off
```

- **`cnb:ledgers-by-semitone`** keeps each pitch's gap ledgers
  (`CNBLedgerSet.lines(config, semi).gapLedgers`), which LilyPond draws as
  ledgers; an empty entry still turns a head's ledgers off, so LilyPond's
  rule adds nothing beyond the staff.
- **`cnb:continued-lines-by-semitone`** holds the continued lines
  (`.continued`), as staff positions, keyed as the ledgers' table is. The
  engine draws exactly these, at each height one line across each run of
  neighbouring note columns that take it, from (length − 1)/2 head widths
  before the first head to as far after the last, broken by a rest in every
  voice, a column that does not take the line, a clef or key change, a
  double or final bar and a system break; not by an ordinary bar line, an
  accidental, another voice or any distance.
- **The style.** Like the staff lines writes the table alone: the engine's
  defaults, `#f` thickness and colour, are the staff line's own, read live
  from the staff, so `StaffSymbol.thickness` and `\magnifyStaff` follow.
  Custom also writes `cnb:continued-line-thickness` (staff spaces) and
  `cnb:continued-line-color` (`"#RRGGBB"`), `cnb:continued-line-length`
  (notehead widths) when not 2, and `cnb:continued-line-join #f` when join
  is off: each column its own line, neighbours that would come closer than
  0.1 of the unmagnified staff space cut back about the middle between
  their heads, but never to less than a quarter head beyond a head, as
  LilyPond shortens neighbouring ledgers. The step 4 passage cuts them back
  the same way.
- **`ledgers.lineStyle` `"ledgers"`** writes one table, as in 1.3.27, every
  entry `CNBLedgerSet.noteLedgers`; it needs only engine 1.10.0.
- **A key signature's marks keep their lines as ledgers.** The engine reads
  `cnb:ledgers-by-semitone` for a signature's heads (the mark table's marks
  and a scale stack's, §5.6a), and a signature is not a run of note
  columns, so a mark's entry is `CNBLedgerSet.noteLedgers`, its continued
  lines included, as the canvas draws it (design §6.1). Where some mark's
  entry then differs from a note's at the same semitone, the notes read a
  table of their own, **`cnb:note-ledgers-by-semitone`**, the gap ledgers,
  through the export's `cnb:ledgers-of`; without a signature, or when the
  entries agree, there is one table.
- **Repeated heads.** In repeat mode a note's head is its whole group, one
  NoteHead grob, so a line reaches beyond the group: a repeated minim's line
  is 2 group widths long. The cards size it from the group too.
- **It needs engine 1.11.0**: on an earlier engine the variables are
  unbound and LilyPond stops.
- **Which exports change:** the four reference notations, which draw their
  continued lines like the staff lines: the Kite 4-369, Oval-4-369,
  Oval-3-3579 and Oval-3-48 baselines, and the Kite 4-369 and Oval-4-369
  export probes of the key-signature styles baseline. A config without
  `"octave-pattern"`, or with `"ledgers"`, exports as in 1.3.27: the
  default, sized and Twinline baselines and every gallery file are
  unchanged.

**Verified** by engine round trips (`cnb/tests/cnb-lilypond-tests.js`,
through `cnb/tests/engine-probe.js`'s `measureLedgers` and
`measureContinuedLines`), against engine 1.11.0. On the four reference
notations, a single note on every engine semitone from −39 to 48 engraves
exactly its gap ledgers and its continued lines, and every card the lines it
draws. Every continued line's height, thickness and length and every joined
run's ends are the preview's within 0.001 staff spaces, on the four
notations, for every note A0 to C8, chords of a second, runs of eighths and
sixteenths, repeated minims, and each break and non-break above (a rest in
every voice and in one, a note without the line, clef and key changes,
double and final bars, a system break, bar lines, accidentals, two voices,
two notes far apart); at `cnb:default-magnify` 1, 7/4 and 5/2 and under
`\magnifyStaff #3/2`; and in custom styles, joined and not, their
thickness, colour and length, the cut-back included.

**Known divergence: `\magnifyStaff` below 1.** LilyPond does not thin
staff lines below a staff magnification of 1, so under `\magnifyStaff
#2/3` a staff line, and a continued line like it, is 0.15 of that staff's
space, not 0.1 (engine handoff 048 §4). The staff lines themselves engrave
so (§5.6a: LilyPond keeps them at their unmagnified size on a small staff),
and the preview, which draws every line in the staff's own spaces, does not
follow it.

### 5.8 The time signature (new in 1.3.30, linear and axis configs alike)

LilyPond engraves a time signature's two digits 4 staff spaces high,
centered on the staff's middle. On a chromatic staff, with 3 or 4 semitones
to the staff space, that is 12 to 16 semitones, heavy beside noteheads 3 or
4 semitones high (the operator's Oval-4-48 trial, 2026-12-19). Since engine
1.12.0 (engine session 51, its handoff in
`docs/session-sets/051-time-signature/configurator-handoff.md`; released by
engine session 52) two settings size and place it, and since session 100
the Configurator sets them, in step 10 beside the clef.

**The config** (architecture plan §4.14):

```javascript
timeSignature: { sizeSemis: null, anchor: "bottom", anchorSemi: null }
```

- **`sizeSemis`**: the height of a two-digit signature, both digits, in
  semitones (axis units under a pitch axis); `null` is LilyPond's own.
- **`anchor`** and **`anchorSemi`**: the point of the signature that
  sits on a pitch, its `"bottom"` (the default), `"middle"` or `"top"`,
  and the semitone it sits on; `anchorSemi` `null` is LilyPond's own
  placement, whatever the anchor. The operator chose an anchor over a
  center (2026-12-20), as the clef has one.
- Validation: `sizeSemis` `null` or a finite number above 0,
  `anchorSemi` `null` or a finite number, `anchor` one of the three;
  a warning when the signature stands wholly above or below the staff's
  lines.

**The export.** Section B writes, among the engine settings,

```lilypond
%% Engine settings (non-default)
#(set! cnb:time-signature-size-semitones 10)
#(set! cnb:time-signature-centre-semitones -3)
```

- **`cnb:time-signature-size-semitones`** is `sizeSemis`, written when
  it is a number. The engine scales the signature about its origin so that
  its fraction, drawn as LilyPond's two-digit signature, spans that many
  semitones: every two-digit signature meets the size exactly (LilyPond's
  2/4 is 4.016 staff spaces, its 6/8 4.000). A C, a cut C or a
  single-digit signature takes the scale of its two-digit fraction.
- **`cnb:time-signature-centre-semitones`** is the signature's center
  above the staff's middle, negative below, written when `anchorSemi` is a
  number, 0 included (a center of 0 is a real value: the signature's center
  on the middle). The exporter computes it from the anchor
  (`CNBTimeSignature.center`):

  ```
  center = position(anchorSemi) − position(staff.midpoint) + offset
  offset = h ÷ 2 for "bottom", 0 for "middle", −h ÷ 2 for "top"
  h      = sizeSemis, or LilyPond's own height (its 2/4's, 4.0158 staff
           spaces) in semitones
  ```

  with `position` the identity on a linear staff and the axis position
  under a pitch axis. The operator's trial, size 10 with its bottom on the
  4-8 staff's lowest line (semitone 4, the middle 12), writes `-3`.
- **Units.** Both are lengths, divided by `cnb:semitones-per-staff-space`
  (`axisUnitsPerStaffSpace` under an axis, §5.4a) as the clef's size is;
  the pitch-axis hook is not consulted. Both follow `cnb:default-magnify`
  and `\magnifyStaff`.
- **Nothing is written** for LilyPond's own size or placement, so a config
  that sets neither exports as in 1.3.29, and the seven export baselines
  are byte-identical. A size of 0 or less is refused by validation (the
  engine would warn and use its own).

**The preview** (`cnb/src/cnb-time-signature.js`, Module 25) draws
LilyPond's digits, Emmentaler's (SIL OFL 1.1) in the optical size LilyPond
draws the staff with, laid out as LilyPond lays out the fraction, at that
size and center. Step 10's pictures, a 2/4 and a 6/8 at the staff's
opening, space it as LilyPond does (`CNBTimeSignature.spacing`, measured
at magnifications 1, 7/4 and 5/2): its ink 0.95 staff spaces after the
staff's start, 1.15 after a key signature's ink, or, after a clef alone,
its origin 4.2 − 1/m after the clef's origin; the first note's head
centered 2 after its right edge.

**Verified** by engine round trips (`cnb/tests/cnb-lilypond-tests.js`,
through `cnb/tests/engine-probe.js`'s `measureTimeSignatures` and
`measureSpacing`), against engine 1.12.0. On the default 4-8 staff and Kite
4-369's 3-6-9 staff, with a size, a placement by each anchor and both, 2/4,
3/4 and 6/8 at `cnb:default-magnify` 1, 7/4 and 5/2: every engraved
signature's height and center above the middle are within 0.001 staff
spaces of `CNBTimeSignature.measure`. Its place at the staff's start,
after a key signature, after a treble clef and after both, and the first
note's after it, are within 0.005.

**Known divergence: the width.** LilyPond rounds the digits' positions
across the staff, so away from an optical size's own design size a
signature's width moves by up to 0.016 staff spaces (a 2/4 in
emmentaler-26 is 1.5717 wide at magnification 1.26, its design size, and
1.5608 at 7/4); heights are not rounded. The preview draws the unrounded
width, under a pixel at the canvas's sizes; the round trip holds it to 0.02.

### 5.9 Heads that touch, in one column (new in 1.3.33, linear and axis configs alike)

LilyPond parts the heads of a chord that are close together, one to each
side of the stem, and compares them in whole half staff spaces
(`cnb:collision-threshold`, 2 by default). A chromatic notation's heads just
touch at an interval of their own, 3 or 4 semitones on a staff of 3 or 4
semitones to the staff space, which no whole half staff space need name: on
Oval-3-369 and Oval-4-48 no threshold stacks heads their own interval apart
and parts those a semitone closer. Since engine 1.14.0 (engine session 56, its
handoff in
`docs/session-sets/056-heads-that-touch/configurator-handoff.md`; released by
engine session 57) a second setting compares the pitches in semitones, and
since session 111 the Configurator sets it.

**The config.** `engine.collisionSemis`: `null`, the default, LilyPond's own
comparison; or a finite number above 0. Validation refuses anything else and
warns outside 1 to 6.

**The export.** Among the engine settings, when it is a number:

```lilypond
%% Engine settings (non-default)
#(set! cnb:collision-semitones 4)
```

- **Heads that many semitones apart or more share a column; closer ones
  part.** The comparison is exact, and holds across an up-stem and a
  down-stem voice too. Under a pitch axis the number is in axis units.
- **The threshold is not written beside it**: engine 1.14.0 does not read
  `cnb:collision-threshold` when the setting is a number. With `null`, a
  threshold other than 2 is written as before, and since engine 1.14.0 it
  takes effect; until then the engine read it before the export set it, so
  every export engraved at 2.
- **A number below the heads' height overlaps them**, and is allowed: 3 on
  heads 4 semitones tall stacks a minor third, the higher head drawn whole
  over the lower, a false hollow's overlay included, in the order the key
  signature draws its own stack.
- **Unchanged:** how far a parted head moves, and which side it takes.
- **The preview** draws no chord of close notes, so it draws nothing new.
- **It needs engine 1.14.0**: on an earlier engine the variable is unbound
  and LilyPond stops.

The nine reference notations set 3, and Oval-2-3579 2. On Oval-3-369,
Oval-3-3579, Oval-3-48, Para-3-3579 and Oval-2-3579 heads that far apart just
touch. On Oval-4-369, Oval-4-48, Kite 4-369 and Heart-4-369, whose heads are 4
semitones tall, a minor third overlaps by a semitone: the operator chose 3
over 4 from both engraved (2026-12-24,
`docs/planning/heads-that-touch/index.html`).

**Verified** by engine round trips (`cnb/tests/cnb-lilypond-tests.js`,
through `cnb/tests/engine-probe.js`'s `measureHeadColumns` and
`measureDrawnShapes`), against engine 1.14.0. On the nine, chords of two
heads 1, 2, 3 and 4 semitones apart on every pitch class, stem up and down,
at `cnb:default-magnify` 1, 7/4 and 5/2: at the notation's setting and
wider the heads are within 0.001 staff spaces of one column, and closer they
part. On the four with heads 4 semitones tall the overlapping
heads of a minor third are drawn in the order the same two notes are drawn in
the key signature.

## 6. SECTION C — ADDITIONS

### 6.3 The `(x-offset . N)` field

When `pitchAxis.enabled` **and** a clause's resolved
`xOffsetStaffSpaces` is nonzero, the clause's alist gains:

```scheme
(x-offset    . 0.85)
```

- **Units: staff spaces.** Negative = left, positive = right.
- **Missing field = current engine behavior** (no offset). Zero values are
  omitted, and the field is never emitted for a linear config — Section C
  for every `pitchAxis`-disabled config is byte-identical to v1.2.1 even
  when rules carry `xOffsetStaffSpaces` (the field's whole lifecycle is
  axis-gated; design §3.2, deviation D2).
- The resolved offset joins the Section C grouping key: pitch classes are
  grouped into one `memv` clause only when shape, color, hollow,
  attachment, **and x-offset** all match. (Since 1.3.4 a resolved size
  enters through the shape, hollow and attachment symbols, which name a
  sized variant: see §4.1c.)
- Value formatting: the exporter's standard number formatting.
- Engine semantics (E13-2): "offset this notehead by N staff spaces
  horizontally." **As landed (1.3.1, engine handoff 008 §3):** neither
  mechanism 1.3 named survived measurement. Writing mapped values into
  `staff-position` does not change chord arrangement, and the `X-offset`
  property is discarded for chord members. The engine instead translates
  the NoteColumn by the least-displaced head's offset and each head by its
  residual, so head, stem, flag and ledgers move together, including for
  the diatonic-second shared-position chord (`<gis' a'>`) that a stencil
  translation alone loses. That loss was caused by the stem's
  extent-based head arrangement (`Stem::calc_positioning_done`), not by a
  "diatonic-`staff-position`-derived arrangement" as the 013 record §3.4
  supposed. Any combination of per-member values is safe; no exporter
  action is needed.
- A shared-position pair is already separated a little by LilyPond's own
  arrangement, so the offset's effect is measured against a render
  without it: the set-014 session-3 round-trip measures +0.850 staff space
  for every shared pair of the Twinline fixture.

Example clause under the §5.4b axis (C and C♯ share axis position 0; C♯
carries the offset):

```scheme
         ;; C♯ → crotchet-minim, solid, black-000000, +0.85 staff-space right
         ((= pc 1)
          '((shape      . crotchet-minim)
            (color      . black-000000)
            (hollow     . #f)
            (attachment . crotchet-minim-attach)
            (off-key-mark . #f)
            (x-offset   . 0.85)
            (repeat     . #f)))
```

---

### 6.4 Key-scoped notehead rules (new in 1.3.9, linear and axis configs alike)

Before 1.3.9 Section C resolved every notehead with no key, so a rule whose
`match.keys` names a key showed only in the preview. The engine passes
`cnb:get-notehead-config` the key as its pitch classes, the seven it builds
from `keyAlterations` (C major's with no `\key`), not always in order.
Since 1.3.9 Section C dispatches on that list:

```scheme
#(set! cnb:get-notehead-config
   (lambda (semitone duration key)
     (let ((pc (modulo semitone 12))
           (key-pcs (sort (list-copy key) <)))
       (cond
         ;; Key G
         ((equal? key-pcs '(0 2 4 6 7 9 11))
          (cond …clauses resolved with the key G…))

         ;; Any other key
         (else
          (cond …the key-less clauses…))))))
```

- **A branch for each key a rule names**, with keys on (`keys.enabled`):
  the definition's pitch classes, sorted, and its clauses resolved with
  that key (`CNBConfig.resolveNotehead(config, pc, duration, key)`). With
  keys off the preview applies no key, and neither does the export.
- **Definitions sharing a pitch-class set make one branch**, the first of
  them in definition order that a rule names. The engine cannot tell them
  apart (C major and A minor, for example), so validation warns when the
  rules draw them differently and names the one engraved.
- **The key-less clauses are the fallback** for any other key.
- Section A registers the shapes, variants and colours the branches use.
- **Compatibility:** a config with keys off, or with no rule naming a
  defined key, exports byte-identically to 1.3.8.

**Verified** by an engine round trip: a rule colouring F♯ red in G engraves
F♯ red under `\key g \major` and black under `\key c \major`, as the
preview draws it in those keys.

## 8. EXPORT VALIDATION — ADDITIONS

New blocking checks when `pitchAxis` is enabled (mirroring design §1.4;
numbering continues v1.2.1 §8):

8. `pitchAxis.kind` is `"pitch-class-map-v1"`.
9. `pitchAxis.pitchClasses` covers pitch classes 0–11 exactly once with
   finite numeric positions; `octaveStride` and `axisUnitsPerStaffSpace`
   are finite and > 0.
10. *(Retired in 1.3.9.)* No two ledger templates (or staff pattern
    entries) that collapse onto one axis position carry conflicting style
    overrides (design PA-5/PA-6). The line overrides it guarded are no
    longer read (§5.2a).
11. Every `apply.xOffsetStaffSpaces` is a finite number.
12. The map is globally non-decreasing: positions non-decreasing in pc
    order and `positions[11] ≤ positions[0] + octaveStride` (design PA-8 —
    non-monotonic maps are rejected in `pitch-class-map-v1`; promoted from
    a warning during session-2 verification round 1).

New warnings: positions outside `[0, octaveStride)`; indistinguishable
shared-position pairs; `xOffsetStaffSpaces` present while `pitchAxis` is
disabled (design PA-W1, PA-W3, PA-W4).

### 8a The fail-loud interim gate — lifted in 1.3.1

*Historical:* the gate was removed by set 014 session 3 once the engine's
set-008 handoff recorded E13-1 and E13-2 as shipped; checks 8–12 above
remain blocking. As specified in 1.3:

Between v1.3 adoption and the engine shipping E13-1 + E13-2, `generate()`
**throws** on `pitchAxis.enabled` with an error naming the missing engine
capability. Internal fixtures and previews may use the axis; production
export may not. A compact config silently exported through the linear
engine engraves at wrong pitch positions — the failure mode both consult
architects rejected (consult §6; s1 record §5). The implementation set
removes the gate in the same change that first emits §5.4/§6.3, with the
engine round-trip test as evidence.

---

## APPENDIX A ADDITIONS

### Engine Settings

| Variable | Type | Default | Required |
|----------|------|---------|----------|
| `cnb:get-pitch-staff-position` | `#f` or procedure `(semitone) → half-staff-spaces` | `#f` | Only when `pitchAxis.enabled` — **new v1.3 (E13-1)** |
| `cnb:keysig-tonic-octave` | `#f` or integer | `#f` | When `pitchAxis.enabled` (§5.4d) — **new 1.3.1**; on a linear staff for an explicit `tonicOctave` with the signature on (§5.6) — **1.3.7** |
| `cnb:clef-style` | `'dozenal` \| `'none` \| `'custom` \| `'text` | `'dozenal` | Always (§5.5) — **new 1.3.7**; `'dozenal` for the dozenal clef (§5.5a) — **1.3.13** |
| `cnb:clef-name` | symbol | `#f` | For a glyph clef (§5.5) — **new 1.3.7** |
| `cnb:clef-text` | markup | `""` | For a text clef (§5.5) — **new 1.3.7** |
| `cnb:clef-size-semitones` | number | `#f` | For a text clef (§5.5) — **new 1.3.7**; for the dozenal clef (§5.5a) — **1.3.21**, engine 1.8.0 |
| `cnb:clef-gutter-semitones` | number | `#f` | For a shown clef (§5.5) — **new 1.3.7** |
| `cnb:keysig-style` | `'chord` \| `'none` \| `'marks` | `'chord` | `'none` unless keys and the signature are on (§5.6) — **new 1.3.7**; `'marks` for a signature not `'chord`'s (§5.6a) — **1.3.15** |
| `cnb:keysig-marks` | list of entries | `'()` | With `'marks` (§5.6a) — **new 1.3.15**, engine 1.4.0; signs' scales 1.3.18, engine 1.5.0; `at`, `symbol` and signs' colours **1.3.19**, engine 1.6.0 |
| `cnb:keysig-bar-color` | `"#RRGGBB"` | `"#ffd42a"` | If changed, signature on (§5.6) — **new 1.3.7** |
| `cnb:keysig-bar-thickness` | number (`#:draw-line` units) | `4` | If changed, signature on (§5.6) — **new 1.3.7** |
| `cnb:keysig-bar-extent-semis` | number (semitones) | `12` | If changed, signature on (§5.6) — **new 1.3.7** |
| `cnb:multinote-overlap` | `#f` or number (a share of the head's width) | `#f` | In repeat mode (§4.1d) — **new 1.3.20**, engine 1.7.0; with `cnb:breve-style 'double` — **1.3.24** |
| `cnb:breve-style` | `'single` \| `'double` \| `'tied` | `'single` | In shape mode, when `durations.breveStyle` is `"double"` or `"tied"` (§4.1d) — **new 1.3.24**, engine 1.10.0 |
| `cnb:multinote-stem-on-head` | boolean | `#f` | `#t` in repeat mode (§4.4c) — **new 1.3.23**, engine 1.9.0 |
| `cnb:continued-lines-by-semitone` | list of (semitone . staff positions) | `'()` | With `ledgers.beyondStaff` `"octave-pattern"` drawn like the staff lines or custom (§5.7) — **new 1.3.28**, engine 1.11.0 |
| `cnb:continued-line-thickness` | `#f` or number (staff spaces) | `#f`, the staff line's | Custom line style (§5.7) — **new 1.3.28** |
| `cnb:continued-line-color` | `#f` or `"#RRGGBB"` | `#f`, the staff line's | Custom line style (§5.7) — **new 1.3.28** |
| `cnb:continued-line-length` | number (notehead widths) | `2` | Custom line style, when not 2 (§5.7) — **new 1.3.28** |
| `cnb:continued-line-join` | boolean | `#t` | Custom line style, when off (§5.7) — **new 1.3.28** |
| `cnb:stems-behind-heads` | boolean | `#f` | Never since **1.3.31** (§4.4d): engine 1.13.0 does not read it; `#t` with `engine.stemsBehindHeads` in 1.3.29 and 1.3.30 |
| `cnb:stem-place` | `#f` \| `'middle` \| `'side` | `#f`, each record's own points | Where every shape a rule names has stems for both places, all at one (§4.4e) — **new 1.3.32**, engine 1.13.0 |
| `cnb:false-hollow-color` | `"#RRGGBB"` | `"#ffffff"` | After `cnb:false-hollow`, when it is on and the colour is not white (§4.4d) — **new 1.3.32**, engine 1.13.0 |
| `cnb:collision-semitones` | `#f` or number (semitones) | `#f`, LilyPond's comparison by `cnb:collision-threshold` | When `engine.collisionSemis` is set, in the threshold's place (§5.9) — **new 1.3.33**, engine 1.14.0 |
| `cnb:time-signature-size-semitones` | `#f` or number (semitones) | `#f`, LilyPond's own size | When `timeSignature.sizeSemis` is set (§5.8) — **new 1.3.30**, engine 1.12.0 |
| `cnb:time-signature-centre-semitones` | `#f` or number (semitones above the staff's middle) | `#f`, LilyPond's own placement | When `timeSignature.anchorSemi` is set, 0 included (§5.8) — **new 1.3.30**, engine 1.12.0 |
| `cnb:semitones-per-staff-space` | Integer | `2` | Always; `pitchAxis.axisUnitsPerStaffSpace` under an axis (§5.4a) — **clarified 1.3.1** |

### Procedure Return Alist

| Field | Type | Resolves Via |
|-------|------|-------------|
| `x-offset` | Number (staff spaces), field optional | consumed directly by the notehead engraver — **new v1.3 (E13-2)** |

---

## CHANGE LOG

| Version | Date | Changes |
|---------|------|---------|
| **1.3.33** | **Dec 24, 2026** | **Heads that touch, in one column (session 111, engine sessions 56 and 57): new §5.9. `engine.collisionSemis`, `null` or a number above 0, writes `cnb:collision-semitones` in place of `cnb:collision-threshold`: a chord's heads that many semitones apart or more share a column, and closer ones part. The header names engine 1.14.0. Engine round trips hold the heads to one column within 0.001 staff spaces on the nine reference notations, and overlapping heads to the key signature's drawing order. The nine's baselines gain the line, and Oval-2-3579's and Oval-3-48's lose their `cnb:collision-threshold`; the default, sized and Twinline baselines change by the header's line alone. Needs engine 1.14.0.** |
| 1.3.32 | Dec 23, 2026 | The stems' two places, the false hollow's colour and the engine an export needs (session 106, engine 1.13.0): new §3a and §4.4e, §4.4d. An attachment record names its stems' `place` and carries the `other` place's points where the shape has both, and leaves out a minim point the config leaves out. Where every shape in use has both places, `cnb:stem-place` writes the one in use under a comment naming the other, so one line moves every stem. `engine.falseHollowColor` writes `cnb:false-hollow-color` when false hollows are on and it is not white. The header names engine 1.13.0 as the least an export needs. Engine round trips hold the stems at each place, and each drawn piece of a clipped stem, to the preview within 0.001 staff spaces. Output changes for every config by the header's line; the eight export baselines change by that line alone. |
| 1.3.31 | Dec 23, 2026 | Every stem behind its noteheads (session 105, engine 1.13.0): §4.4d. `engine.stemsBehindHeads` is retired, dropped on load without a warning, and `cnb:stems-behind-heads` is never written. The preview draws every stem before its noteheads and only outside their outlines, as engine 1.13.0 engraves it, and fills a hollow's overlay with its own background. `engine.falseHollowColor`, the engraved page's fill, is a setting, exported since 1.3.32. The engraved drawing order holds with the retired field `true`, `false` and absent. Output changes only for a config that set the field: the Oval-4-48 baseline loses its line; every other export baseline is byte-identical. |
| 1.3.30 | Dec 20, 2026 | The time signature's size and placement (session 100, engine sessions 51 and 52): new §5.8. `timeSignature { sizeSemis, anchor, anchorSemi }` writes `cnb:time-signature-size-semitones` when the size is set and `cnb:time-signature-centre-semitones`, the center above the staff's middle computed from the anchor (bottom, middle or top) on its semitone, when that is set, 0 included, which engine 1.12.0 reads. The preview draws LilyPond's digits at that size and center and spaces them as LilyPond does. Engine round trips hold every height and center to the preview within 0.001 staff spaces and the spacing within 0.005; LilyPond's rounding of the digits' positions moves the width by up to 0.016, a known divergence. Output changes only for a config with the settings; every export baseline is byte-identical. Needs engine 1.12.0. |
| 1.3.29 | Dec 19, 2026 | Stems behind the noteheads (session 99, engine sessions 50 and 52): new §4.4d. `engine.stemsBehindHeads`, a boolean, `false` by default, writes `#(set! cnb:stems-behind-heads #t)` after `cnb:false-hollow` when set, which engine 1.12.0 reads to layer every stem under its noteheads and a false hollow's overlay. The preview layers the stem as the engine does: over the noteheads, or under them with the setting; until now it drew the stem under them. An engine round trip holds the engraved drawing order to the preview's, solid and hollow, true and false hollow. Output changes only for a config with the setting; no fixture sets it, and every export baseline is byte-identical. Needs engine 1.12.0. |
| 1.3.28 | Dec 13, 2026 | The staff extensions' continued lines (session 96, engine sessions 48 and 49): §5.7. With `ledgers.beyondStaff` `"octave-pattern"` drawn like the staff lines or in a custom style, the export splits each pitch's lines over engine semitones −39 to 48: the gap ledgers in `cnb:ledgers-by-semitone`, LilyPond's, and the continued lines in `cnb:continued-lines-by-semitone`, which engine 1.11.0 draws joined across neighbouring notes in the staff line's style; a custom style also writes `cnb:continued-line-thickness` and `-color`, `-length` when not 2 and `-join #f` when off. `"ledgers"` keeps 1.3.27's one table. A key signature's marks keep their continued lines as ledgers, and where their entries differ from the notes' the notes read `cnb:note-ledgers-by-semitone`. Engine round trips hold every line's height, thickness and length and every joined run's ends to the preview within 0.001 staff spaces, at magnifications 1, 7/4 and 5/2 and under `\magnifyStaff`; below a staff magnification of 1 LilyPond keeps the staff line's thickness, a known divergence. Output changes only for a config with the setting drawn like the staff lines or custom: the Kite 4-369, Oval-4-369, Oval-3-3579 and Oval-3-48 baselines; the default, sized and Twinline baselines are byte-identical. Needs engine 1.11.0. |
| 1.3.27 | Dec 12, 2026 | The staff extensions (session 94): §5.7. `ledgers.beyondStaff` `"octave-pattern"` replaces `"octave-groups"`, which validation refuses: beyond the engraved staff the staff's own lines continue in their line groups, a note taking every line between it and the staff, the one it is on, and the next group once its nominal head reaches it or floats (`reveal`, `floating`, `gapLedgersHold`, `lineStyle` on `ledgers`). The export writes each pitch's continued lines and gap ledgers (`CNBLedgerSet.noteLedgers`) as ledgers to `cnb:ledgers-by-semitone` over engine semitones −39 to 48; session 96 gives them a table of their own. The four reference notations set it, and an engine round trip holds every note A0 to C8 on each to the rule. Output changes only for a config with the setting: the Kite 4-369, Oval-4-369, Oval-3-3579 and Oval-3-48 baselines; the default, sized and Twinline baselines are byte-identical. No engine change. |
| 1.3.26 | Dec 11, 2026 | The 4-369 ledgers beyond the staff (session 90): §5.7. A config may set `ledgers.beyondStaff`: `"ledgers"` (the default, LilyPond's ledger every staff space beyond the staff) or `"octave-groups"`, which writes the ledger table over the piano's range, engine semitones −39 (A0) to 48 (C8), each pitch beyond the cards' taking `CNBLedgerSet.octaveGroupLedgers`: every line of the staff's octave groups it passes, the one it is on, the next one beyond it in a group, the nearest one beyond it in a gap when strictly nearer, and its own rules' ledgers. Linear staves only. Kite 4-369 and Oval-4-369 set it; an engine round trip holds every note A0 to C8 on both to the rule. Output changes only for a config with the setting: the Kite 4-369 and Oval-4-369 baselines; the default, sized and Twinline baselines are byte-identical. No engine change. |
| 1.3.25 | Nov 18, 2026 | The preview's clef where the engine engraves it (session 79): §5.5 *Gutter* and §5.6a. The preview draws the clef 0.75 staff spaces after the staff's start, as engine 1.10.0 engraves every clef, and its gutter on its right only, as the engine adds it; the marks after a glyph clef are spaced from its origin, its path's x = 0, as LilyPond spaces them. Engine round trips hold the clef's left edge and the marks after treble, dozenal, bass and text clefs to the preview within 0.005 staff spaces at magnifications 1, 7/4 and 5/2. Documentation and preview only: export output is unchanged, and the five export baselines are byte-identical. |
| 1.3.24 | Nov 17, 2026 | The breve in shape mode (session 76, engine 1.10.0): §4.1d. A shape-mode breve whose `durations.breveStyle` is `"double"` is two heads overlapping as a repeated minim's, and `"tied"` two heads 1 staff space apart, tied below them from centre to centre; the export writes `cnb:breve-style 'double` (with `cnb:multinote-overlap`) or `'tied` among the engine settings, and the preview draws the same. An engine round trip holds every card's breve, double and tied, to the preview within 0.001 staff spaces on the default notehead and the tutorial's diamond, at overlaps 1/3 and 0.25. Output changes only for a shape-mode config with such a `breveStyle`; the five export baselines are byte-identical. Needs engine 1.10.0. |
| 1.3.23 | Nov 15, 2026 | A repeated minim's stem on one of its noteheads (session 72, engine sessions 43 and 44): §4.4c. In repeat mode a minim's stem attaches to one head of its group as a single head's does, the last when up and the first when down, a centred stem on its head's centre; the export writes `cnb:multinote-stem-on-head #t` after the overlap, and the preview draws the same. The Kite 4-369 fixture's minim attachments are centred as its crotchet's. The engine round trips in the suite hold every stem to the preview within 0.001 staff spaces against engine 1.9.0. Output changes for every config in repeat mode: the Kite 4-369 and 45deg-369 baselines; the default, sized and Twinline baselines are byte-identical. Needs engine 1.9.0. |
| 1.3.22 | Nov 13, 2026 | Noteheads placed by their shape's reference point (session 60): new §4.1e. A notehead whose shape's `reference.y` is nonzero draws with `<registration>-ref`, the shape or its sized variant with its path and cutout moved up the reference's height, so the point is on the pitch; its attachment points are unchanged, Section C names it, and the key signature's marks keep the unmoved shape and their `at`; a signature sharing a shape whose reference is off its origin across exports the mark table rather than `'chord`. The reference's x is not applied to noteheads. The notehead panel picks the height on the enlarged shape, after an import or later. An engine round trip holds heads, stems, dots and repeated heads with an off-centre reference to the preview within 0.001 staff spaces. Output changes only for a config with such a shape; the five export baselines are byte-identical. No engine change. |
| 1.3.21 | Nov 13, 2026 | Clefs sized about an anchor (session 59, engine sessions 41 and 42): §5.5, §5.5a. A glyph clef may carry an anchor point, `reference { x, y }`, with `anchorSemi` the semitone it sits on, and is registered with its top as drawn, `depth` above it; a clef without one keeps `anchorSemi` as its top. Its `semitoneHeight` may be `null`, automatic, from `staffSpaceUnits` and the staff's symbol space (`CNBStaff.symbolSpace`, the least of the noteheads' mean height, one staff space and 3 semitones), and `height-semitones` is the height drawn. The treble, bass and alto clefs take their anchors on their lines and the automatic size. The dozenal clef writes `cnb:clef-size-semitones`, automatic 3 symbol spaces (8.172 on the default staff), which engine 1.8.0 scales about the middle line. The panel sets the anchor, picked on the glyph, and the size, automatic or a number; the canvas drag moves the anchor and resizes about it. Engine round trips hold every clef's top and bottom, and each anchor on its pitch, to the preview within 0.001 staff spaces. Output changes only for a config showing the dozenal clef or an anchored glyph clef; the five export baselines are byte-identical. Needs engine 1.8.0. |
| 1.3.20 | Nov 13, 2026 | The repeated heads' overlap and the breve's tie between its groups (session 58, engine sessions 39 and 40): §4.1d, §5.2a. The copies of a repeated head overlap by `durations.repeatOverlap`, a share of each head's own width (1/3 by default, one fraction for every shape), which a repeat-mode export writes as `cnb:multinote-overlap`; `engine.multinotePadding` is retired and `cnb:multinote-padding` never written. The breve's tie runs from the middle of its first semibreve group to the middle of the second. The canvas sets the overlap beside the repeat choice. An engine round trip holds every minim, semibreve and breve width and the tie to the preview within 0.001 staff spaces, at overlaps 1/3 and 0.25. Output changes for every config in repeat mode: the Kite 4-369 and 45deg-369 baselines gain the line; the default, sized and Twinline baselines are byte-identical. Needs engine 1.7.0. |
| 1.3.19 | Nov 12, 2026 | The key signature's placed, coloured and layered symbols (session 55, engine sessions 37 and 38): §5.6a. A mark is written as its symbols, base then added ones, at one semitone and column, the table's order the layer order; a base whose shape takes no ledgers and every added symbol are the new `symbol` kind, with no ledgers or ledger entry; `(at dx . dy)`, the optional last element, places a symbol's origin in staff spaces where the canvas does not centre it (a reference point, an offset); a sign coloured by a look writes its registered colour after its scale, and a sign with a colour or an `at` writes its scale at 1 too. The canvas measures a placed symbol by its path's box. The Clairnote SN and DN gallery files take dots with imported tails. An engine round trip holds every symbol, every stack's ledgers and the ink to the canvas within 0.001 staff spaces. Output changes only for a table using the model; the five export baselines are byte-identical. Needs engine 1.6.0. |
| 1.3.18 | Nov 11, 2026 | Sharps and flats sized in semitones (session 52, engine session 35): §5.6a. `keys.keySignature.signs.heightSemis` sets the sharp's height between its bars in semitones, automatic (`null`) the least of the noteheads' mean height, one staff space and 3; each sign mark writes its scale, the height ÷ the sharp's bar spacing ÷ the semitones per staff space, as a fourth element, `(semi column sharp 0.6473)`, left out at 1, and the columns are laid out for the scaled signs. Engine round trips hold every sign, its scaled box and the ink to the preview's, at the automatic size and one set by hand. Output changes only for a signature of sharps or flats; the five export baselines are byte-identical. Needs engine 1.5.0. Since engine 1.5.0 a plain score engraves at the config's magnification, so the round trips drop their `\magnifyStaff #cnb:default-magnify`, and the preview's spacing after a clef and to the first note follows the magnification (§5.6a). |
| 1.3.17 | Nov 11, 2026 | Sharps and flats (session 51): §5.6a. A signature whose `style` is `"accidentals"` exports the mark table with each key's sharps (F C G D A E B) or flats (B E A D G C F) as `(semi column sharp)` / `(semi column flat)`, each at the note it makes, in its own column, the columns a sign's width apart by the box LilyPond measures in the optical size it draws the staff with; no Section A registration, ledger entries or bars. Engine round trips hold every sign, its box and the ink to the preview's. Output changes only for such a signature; the five export baselines are byte-identical. |
| 1.3.16 | Nov 11, 2026 | The signature's ledgers (session 50, engine session 33): §5.6a and §5.7. Since engine 1.4.1 a signature head takes its semitone's `cnb:ledgers-by-semitone` entry, for `'chord` and `'marks` alike, so the signature's ledgers are the notation's; the table gains an entry for each mark of the mark table beyond the cards' pitches, and the preview spaces the scale stack by its ink, as it does the mark table. The known divergence of 1.3.15 is gone: engine round trips hold every stack's ledgers and every signature's ink to the preview's. Output changes only for a mark-table signature with marks beyond semitones 0–24; the five export baselines are byte-identical. |
| 1.3.15 | Nov 11, 2026 | The key signature's mark table (session 49, engine session 30): new §5.6a. A signature whose applicable settings are not the scale stack's exports `cnb:keysig-style 'marks` and `cnb:keysig-marks`, 105 keys (15 spellings × 7 modes), each keyed by its tonic's note name and alteration and its pitch classes, with the columns, gold bars and marks `CNBKeySignature.marks` gives; Section A registers the looks the marks use. A key the table lacks engraves no signature. Output changes only for such a signature; the five export baselines are byte-identical. Needs engine 1.4.0. |
| 1.3.14 | Nov 11, 2026 | The breve's tie below the noteheads (session 46, engine session 28): §4.1d. Since engine 1.3.1 a repeat-mode breve has one tie, from the centre of the first head of the first group to the centre of the last head of the last group, at the heads' bottom, curving down; the groups and the gap are unchanged, and the preview draws the same, its breve row deep enough to hold the tie. Export output is UNCHANGED; the five export baselines are byte-identical. An engine round trip holds the tie's ends, its lowest point and the breve's height to 0.001 staff spaces. |
| 1.3.13 | Nov 10, 2026 | Clefs to choose from (session 45): new §5.5a. The dozenal clef, kind `"dozenal"`, exports `cnb:clef-style 'dozenal` and its gutter and registers nothing; the preview draws the engine's numeral 50. LilyPond's treble, bass and alto clefs (Emmentaler, SIL OFL) are glyph clefs placed on the pitch each marks, exported through `cnb:register-clef!`. A glyph clef's range, set in the panel or by dragging it on the canvas, is its top and height. Output changes only for a config showing the dozenal clef; the five export baselines are byte-identical. Engine round trips hold the dozenal and a moved and resized treble clef to the preview. |
| 1.3.12 | Nov 10, 2026 | The breve as tied semibreves (session 44, engine session 25): new §4.1d. Since engine 1.3.0 a repeat-mode breve engraves as two semibreve groups 1 staff space apart, joined by LilyPond's `make-tie-stencil` in black, and the preview draws the same. The breve stays one note. §5.2a's repeat counts follow. Export output is UNCHANGED; the five export baselines are byte-identical. An engine round trip holds the breve to 0.001 staff spaces. |
| 1.3.11 | Nov 9, 2026 | Stems where the notehead's SVG puts them (session 40): new §4.4c. A stem anchor is the stem's centre, as the SVG's stem rect draws it, so the Kite 4-369 and 45deg-369 stems are centred. Each `cnb:register-attachment!` point's x is the anchor moved half the engine's 0.13-staff-space stem outward, relative to the registered extent; a sized variant's points are computed at its scale. The default notehead's anchors move to ±146.426 SVG units, so on its staff the up stem's right edge and the down stem's left edge are on its sides (`(1 . 0.3157)`); each gallery file sets them for its own staff. Output CHANGES for every config with stems; the five export baselines were regenerated. |
| 1.3.10 | Nov 8, 2026 | Colours on the noteheads (session 37): new §4.5a. A config has no palette: a notehead's colour is its rules' `apply.color`. Section A5 registers each colour the resolved noteheads use, once, named from its hex (`nearestColorName` → `toSchemeSymbol`), with no `cnb:use-accessible-colors` branch; the engine is unchanged and the variable is never set. A saved palette is moved onto the noteheads on load (`CNBConfig.paletteToRules`). §5.2a: nothing is preview-only, and the header loses its palette and preview-only lines. `palette` and `engine.useAccessibleColors` are retired. Output CHANGES for every config (the header) and every config with colours (A5, and the symbol names where a palette had named them); the five export baselines were regenerated. |
| 1.3.9 | Nov 7, 2026 | Ledger lines and key-scoped rules (session 34): new §5.7 and §6.4. Section B writes `cnb:ledgers-by-semitone`, the preview's ledgers for every pitch it draws, and a `\layout` block gives each notehead its pitch's entry through `NoteHead.ledger-positions` / `no-ledgers`, so in-gap ledgers engrave; it is keyed by pitch because the engine rounds the position its ledger rule sees. Section C dispatches on the key's sorted pitch classes, one branch per key a rule names, with keys on. §5.2a: the only preview-only setting is the colour-blind toggle; the preview draws stems, staff lines, ledgers, the key signature's spacing and the repeat counts as the engine does, and their settings are retired. §8 check 10 is retired. Output CHANGES for every config (the ledger block and the header); the five export baselines were regenerated. |
| 1.3.8 | Nov 7, 2026 | Stem attachment units (session 33): new §4.4b. `cnb:register-attachment!` points are written relative to the registered path's exact extent, the units LilyPond's `NoteHead.stem-attachment` reads, instead of staff spaces, so the §4.4a divisor and the §4.1c attachment scaling no longer enter. The preview now puts a stem's edge on its anchor, as LilyPond does. Output CHANGES for every config with stems: the default, 45deg-369, sized and Twinline baselines were regenerated; the Kite fixture's anchors became true semitone anchors and its export is unchanged. 1.0.0 exports with stems engraved them too near the centre and should be regenerated. |
| 1.3.7 | Nov 7, 2026 | The clef and the key signature (session 30, engine handoffs 005 §5 and 006 §3): new §5.5 and §5.6. `cnb:clef-style` is always written: `'none` when no clef is shown (the default config included), `'custom` with a `cnb:register-clef!` glyph, or `'text` with a styled markup. A shown clef also gets its gutter in semitones. `cnb:keysig-style 'none` is written unless keys and the signature are on, and then the bar's colour, thickness (0 when off) and extent and a linear explicit tonic octave (no offset, measured) are written emit-if-changed. Output CHANGES for every config; the five export baselines were regenerated. |
| 1.3.6 | Nov 7, 2026 | Engine behaviours under a pitch axis (session 29): new §5.4e records two from engine handoff 008 §5. Collision analysis rounds axis positions to whole numbers, and LilyPond drops the down-stem head's dots for dotted notes in two voices at one axis position. Documentation only: export output is unchanged. |
| 1.3.5 | Nov 7, 2026 | The staff's range follows its middle (session 28): new §5.1a. `cnb:staff-line-positions` expands the pattern over `staff.midpoint − 12 ≤ S < staff.midpoint + 12` instead of semitones 0–23, so a moved pitch keeps the engraved staff. Output is unchanged for every config whose midpoint is 12. Twinline (midpoint 7) now exports `'(-6 -3 -1 1 4 6)`. |
| 1.3.4 | Nov 6, 2026 | Sized shape variants (session 22): new §4.1c. A notehead rule's `apply.heightSemis` / `apply.widthSemis` (semitones) export as a scaled variant of the shape, `<shape>-h<H>-w<W>`, with its path, cutout and attachments scaled by width ÷ natural width and height ÷ semitoneHeight. Section C names the variant, so the size joins the grouping key. Output is unchanged for configs that set no size. |
| 1.3.3 | Nov 3, 2026 | Preview-only settings (session 12, audit 2026-11-02 M1–M3, L2, L3): new §5.2a. `cnb:stem-thickness`, `cnb:default-staff-line-thickness` and `cnb:default-staff-line-color` are no longer emitted. The header lists the preview-only settings, names a palette only when its colors are exported, and drops the `(standard)` / `(cb-safe)` mode, as does the A5 comment. Linear output CHANGES in the header and wherever those settings were set. |
| 1.3.2 | Nov 3, 2026 | Path units (session 11, audit 2026-11-02 H2/H3): new §4.1b amends v1.2.1 §4.1 for linear and axis configs alike. Pre-baked `data-lilypond-*` paths are semitone units, Y up, emitted ÷ sps (÷ `axisUnitsPerStaffSpace` under an axis) and re-emitted from their numbers. The `svgPathToLilypond` fallback divides by `naturalHeight / semitoneHeight`, negates Y, then applies the same division. Linear output CHANGES for path data, the one exception to the v1.2.1 byte-identity rule. 1.0.0 exports with toolkit or fallback paths were mis-scaled. |
| 1.3.1 | Oct 31, 2026 | Engine-handoff reconciliation (set 014 session 3, against engine set 008's `configurator-handoff.md`): the §8a gate is lifted (E13-1/E13-2 shipped; engine round-trip in `sessions/session-003/roundtrip/`); §5.4a — `cnb:semitones-per-staff-space` is emitted as `axisUnitsPerStaffSpace` under an axis (handoff §4.1); §5.4c — semitone numbering under the hook (Configurator semitone = engine semitone); new §5.4d — explicit `cnb:keysig-tonic-octave` under an axis, Configurator octave numbering, no −1 offset (handoff §4.2); §6.3 — the landed x-offset mechanism and the corrected cause of the 013 §3.4 absorption (handoff §3). Linear output unchanged. |
| 1.3 | Jul 12, 2026 | Adopted as canonical by set 014 (pitch-axis implementation) session 1: the 1.3-draft renamed from `docs/planning/CNB-LY-EXPORT-SPEC-v1_3-draft.md` into `docs/`, content unchanged except this status/adoption header. The §8a fail-loud gate is in effect until set 014 session 3 verifies E13-1/E13-2 from the engine repo's handoff record. |
| 1.3-draft | Jul 10, 2026 | Pitch-axis export surface (set 013 design, DRAFT): compiled `cnb:get-pitch-staff-position` procedure (half-staff-spaces, midpoint anchored at staff position 0) and axis-formula `cnb:staff-line-positions` with collapse dedup (§5.4); `axisUnitsPerStaffSpace` substitution in attachment (§4.4a) and thickness (§5.3a) conversions; optional Section C `(x-offset . N)` field, axis-gated, nonzero-only, in the grouping key (§6.3); pitch-axis validation and the fail-loud interim gate (§8/§8a). All emissions gated on `pitchAxis.enabled`; disabled output byte-identical to v1.2.1. |
| 1.2.1 | Jul 5, 2026 | (canonical for the base format — see `CNB-LY-EXPORT-SPEC-v1_2.md`) |
