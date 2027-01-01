# The nine reference notations

Each notation has a sheet, a chromatic scale and then minor and major thirds,
and a tune, Joy to the World. LilyPond engraved them from the notation's
checked-in export, so they show what a designer who exports it prints. Each is
engraved twice: with the stems at the middle of the noteheads, as the
notations have them, and at the side.

- [Oval-4-369](#oval-4-369)
- [Oval-3-369](#oval-3-369)
- [Oval-2-3579](#oval-2-3579)
- [Oval-3-3579](#oval-3-3579)
- [Oval-3-48](#oval-3-48)
- [Oval-4-48](#oval-4-48)
- [Kite 4-369](#kite-4-369)
- [Heart-4-369](#heart-4-369)
- [Para-3-3579](#para-3-3579)

All but Kite 4-369 have four colours by three fills, so each of the twelve
pitch classes has its own look. A minim is two heads and a semibreve four.
Heads 3 semitones tall, on Oval-3-369, Oval-3-3579, Oval-3-48 and Para-3-3579,
sit on their pitch half a semitone above their centre, their
[pitch point](../planning/pitch-point.md). What else the nine share is in the
[project's README](../../README.md#a-worked-example-checked-in).

To engrave them again, with LilyPond on `PATH` and the engine (1.14.0 or
later) beside this repository or at `CNB_ENGINE_DIR`:

```
node cnb/fixtures/engrave-reference-sheets.mjs
```

To engrave one alone, name it:

```
node cnb/fixtures/engrave-reference-sheets.mjs oval-3-369
```

## Oval-4-369

Ovals 4.25 semitones tall and as wide, on lines 3, 6 and 9 semitones either side of the middle. No ledgers in the gap. A minor third overlaps by a semitone, the higher head over the lower.

| | Stems at the middle | Stems at the side |
|---|---|---|
| Sheet | [picture](oval-4-369/sheet-middle.png) · [PDF](oval-4-369/sheet-middle.pdf) | [picture](oval-4-369/sheet-side.png) · [PDF](oval-4-369/sheet-side.pdf) |
| Joy to the World | [picture](oval-4-369/joy-to-the-world-middle.png) · [PDF](oval-4-369/joy-to-the-world-middle.pdf) | [picture](oval-4-369/joy-to-the-world-side.png) · [PDF](oval-4-369/joy-to-the-world-side.pdf) |

![The Oval-4-369 sheet, stems at the middle](oval-4-369/sheet-middle.png)

## Oval-3-369

Tilted ovals 3.19 semitones tall, on lines at 3, 6 and 9. B, C and C♯ take C's ledger in the gap. Two heads a minor third apart just touch.

| | Stems at the middle | Stems at the side |
|---|---|---|
| Sheet | [picture](oval-3-369/sheet-middle.png) · [PDF](oval-3-369/sheet-middle.pdf) | [picture](oval-3-369/sheet-side.png) · [PDF](oval-3-369/sheet-side.pdf) |
| Joy to the World | [picture](oval-3-369/joy-to-the-world-middle.png) · [PDF](oval-3-369/joy-to-the-world-middle.pdf) | [picture](oval-3-369/joy-to-the-world-side.png) · [PDF](oval-3-369/joy-to-the-world-side.pdf) |

![The Oval-3-369 sheet, stems at the middle](oval-3-369/sheet-middle.png)

## Oval-2-3579

Tilted ovals 2.13 semitones tall, on lines at 3, 5, 7 and 9. B, C and C♯ take C's ledger in the gap. Two heads a whole tone apart just touch.

| | Stems at the middle | Stems at the side |
|---|---|---|
| Sheet | [picture](oval-2-3579/sheet-middle.png) · [PDF](oval-2-3579/sheet-middle.pdf) | [picture](oval-2-3579/sheet-side.png) · [PDF](oval-2-3579/sheet-side.pdf) |
| Joy to the World | [picture](oval-2-3579/joy-to-the-world-middle.png) · [PDF](oval-2-3579/joy-to-the-world-middle.pdf) | [picture](oval-2-3579/joy-to-the-world-side.png) · [PDF](oval-2-3579/joy-to-the-world-side.pdf) |

![The Oval-2-3579 sheet, stems at the middle](oval-2-3579/sheet-middle.png)

## Oval-3-3579

Ovals 3.19 semitones tall and as wide, on lines at 3, 5, 7 and 9. In the gap C takes B's ledger and C♯ its own. Two heads a minor third apart just touch.

| | Stems at the middle | Stems at the side |
|---|---|---|
| Sheet | [picture](oval-3-3579/sheet-middle.png) · [PDF](oval-3-3579/sheet-middle.pdf) | [picture](oval-3-3579/sheet-side.png) · [PDF](oval-3-3579/sheet-side.pdf) |
| Joy to the World | [picture](oval-3-3579/joy-to-the-world-middle.png) · [PDF](oval-3-3579/joy-to-the-world-middle.pdf) | [picture](oval-3-3579/joy-to-the-world-side.png) · [PDF](oval-3-3579/joy-to-the-world-side.pdf) |

![The Oval-3-3579 sheet, stems at the middle](oval-3-3579/sheet-middle.png)

## Oval-3-48

Tilted ovals 3.19 semitones tall, on lines at 4 and 8. B, C, C♯ and D take C's ledger in the gap. Two heads a minor third apart just touch.

| | Stems at the middle | Stems at the side |
|---|---|---|
| Sheet | [picture](oval-3-48/sheet-middle.png) · [PDF](oval-3-48/sheet-middle.pdf) | [picture](oval-3-48/sheet-side.png) · [PDF](oval-3-48/sheet-side.pdf) |
| Joy to the World | [picture](oval-3-48/joy-to-the-world-middle.png) · [PDF](oval-3-48/joy-to-the-world-middle.pdf) | [picture](oval-3-48/joy-to-the-world-side.png) · [PDF](oval-3-48/joy-to-the-world-side.pdf) |

![The Oval-3-48 sheet, stems at the middle](oval-3-48/sheet-middle.png)

## Oval-4-48

Ovals 4.25 semitones tall and as wide, on lines at 4 and 8. B, C and C♯ take C's ledger in the gap. A minor third overlaps by a semitone.

| | Stems at the middle | Stems at the side |
|---|---|---|
| Sheet | [picture](oval-4-48/sheet-middle.png) · [PDF](oval-4-48/sheet-middle.pdf) | [picture](oval-4-48/sheet-side.png) · [PDF](oval-4-48/sheet-side.pdf) |
| Joy to the World | [picture](oval-4-48/joy-to-the-world-middle.png) · [PDF](oval-4-48/joy-to-the-world-middle.pdf) | [picture](oval-4-48/joy-to-the-world-side.png) · [PDF](oval-4-48/joy-to-the-world-side.pdf) |

![The Oval-4-48 sheet, stems at the middle](oval-4-48/sheet-middle.png)

## Kite 4-369

Kites 4 semitones tall, pointing down and up, in three colours and two fills, on lines at 3, 6 and 9. No ledgers in the gap. A minor third overlaps by a semitone.

| | Stems at the middle | Stems at the side |
|---|---|---|
| Sheet | [picture](kite-4-369/sheet-middle.png) · [PDF](kite-4-369/sheet-middle.pdf) | [picture](kite-4-369/sheet-side.png) · [PDF](kite-4-369/sheet-side.pdf) |
| Joy to the World | [picture](kite-4-369/joy-to-the-world-middle.png) · [PDF](kite-4-369/joy-to-the-world-middle.pdf) | [picture](kite-4-369/joy-to-the-world-side.png) · [PDF](kite-4-369/joy-to-the-world-side.pdf) |

![The Kite 4-369 sheet, stems at the middle](kite-4-369/sheet-middle.png)

## Heart-4-369

Hearts 4 semitones tall, on lines at 3, 6 and 9. No ledgers in the gap. A minor third overlaps by a semitone; a major third leaves a small gap, the upper heart's point in the lower one's cleft.

| | Stems at the middle | Stems at the side |
|---|---|---|
| Sheet | [picture](heart-4-369/sheet-middle.png) · [PDF](heart-4-369/sheet-middle.pdf) | [picture](heart-4-369/sheet-side.png) · [PDF](heart-4-369/sheet-side.pdf) |
| Joy to the World | [picture](heart-4-369/joy-to-the-world-middle.png) · [PDF](heart-4-369/joy-to-the-world-middle.pdf) | [picture](heart-4-369/joy-to-the-world-side.png) · [PDF](heart-4-369/joy-to-the-world-side.pdf) |

![The Heart-4-369 sheet, stems at the middle](heart-4-369/sheet-middle.png)

## Para-3-3579

Parallelograms 3 semitones tall and as wide, on lines at 3, 5, 7 and 9. In the gap C takes B's ledger and C♯ its own. Two heads a minor third apart just touch, and repeated heads overlap by only a tenth.

| | Stems at the middle | Stems at the side |
|---|---|---|
| Sheet | [picture](para-3-3579/sheet-middle.png) · [PDF](para-3-3579/sheet-middle.pdf) | [picture](para-3-3579/sheet-side.png) · [PDF](para-3-3579/sheet-side.pdf) |
| Joy to the World | [picture](para-3-3579/joy-to-the-world-middle.png) · [PDF](para-3-3579/joy-to-the-world-middle.pdf) | [picture](para-3-3579/joy-to-the-world-side.png) · [PDF](para-3-3579/joy-to-the-world-side.pdf) |

![The Para-3-3579 sheet, stems at the middle](para-3-3579/sheet-middle.png)
