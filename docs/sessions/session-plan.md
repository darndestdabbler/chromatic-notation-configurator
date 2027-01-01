# Session plan — chromatic-notation-configurator

> **Migrated to Dabbler 3.x on 2026-10-30.** Sessions 1–4 are v1 session set
> `014-pitch-axis-implementation`, folded in by `dabbler session migrate`
> (session 1 was already complete and verified). Sessions 5 onward are the
> wrap-up program the operator approved on 2026-10-30, appended at the end of
> this file. Two v1 notions below no longer apply: the "Scope note —
> lifecycle records" (3.x keeps its records under `docs/sessions/` and
> `.dabbler/`, never under `docs/session-sets/`), and the per-set
> `sN-uat.md` / `sN-verification.md` / `disposition.json` files (UAT notes
> for session 4 go in `docs/sessions/uat-session-4.md`). The engine
> dependency named for session 3 is met: the engine repo's set
> `008-pitch-axis-hook` closed on 2026-07-13, with its record at
> `lilypond-chromatic-notation-base/docs/session-sets/008-pitch-axis-hook/configurator-handoff.md`.
>
> **Purpose (sessions 1–4):** Implement the operator-approved pitch-axis design: the
> `pitchAxis` config section, the `CNBPitchAxis` axis gatekeeper, the
> consumer-module rethread, the v1.3 export surface with its fail-loud gate,
> compact-staff fixtures with an engine round-trip, UI presets, and the
> feasibility-matrix re-tier of the Twinline family (records 32–40).
> **Session Set:** `docs/session-sets/014-pitch-axis-implementation/`
> **Created:** 2026-07-10
> **Workflow:** full
> **Authorization:** set 013's per-set UAT — the operator's verbatim decision
> "Approve — authorize implementation set (Recommended)" is on record in
> [`../013-pitch-axis-engine-discovery/s2-uat.md`](../session-sets/013-pitch-axis-engine-discovery/s2-uat.md).
> **Design inputs (authoritative — implement these, do not re-design):**
> [`docs/planning/pitch-axis-design.md`](../planning/pitch-axis-design.md)
> (schema §1, grid contract §2, disambiguation §3, program plan §5, named
> consult deviations §6) and
> [`docs/planning/CNB-LY-EXPORT-SPEC-v1_3-draft.md`](../planning/CNB-LY-EXPORT-SPEC-v1_3-draft.md)
> (the export draft this set adopts). Engine dependency: the engine repo's
> set `008-pitch-axis-hook` (E13-1…E13-5, from
> [`../013-pitch-axis-engine-discovery/s1-engine-coordination.md`](../session-sets/013-pitch-axis-engine-discovery/s1-engine-coordination.md) §6).

---

## Session Set Configuration

```yaml
tier: full                         # high-stakes engine-contract + geometry work; cross-provider verification per session
requiresUAT: true                      # the operator reviews the compact-staff preview/engrave results before the set closes
requiresE2E: true                      # sessions 3–4 drive the preview and export in a real browser (Playwright) per the repo's UAT-driver pattern
uatScope: per-set                      # one review pass at session 4 covering fixtures, presets, and the round-trip
uatStyle: ad-hoc                       # operator review of rendered compact-staff output, not a scripted DSL flow
verificationMode: out-of-band-or-none  # Lightweight only; inert on Full
totalSessions: 4
prerequisites:
  - slug: 013-pitch-axis-engine-discovery
    condition: complete
```

> **Tier:** `full` | `lightweight` — SSoT:
> <https://github.com/darndestdabbler/dabbler-ai-orchestration/blob/master/docs/concepts/tier-model.md>.
>
> Rationale: this set changes the platform's core coordinate system and its
> export contract. Every session carries the byte-identity pins (Kite
> round-trip, export baselines, full test suite) and a cross-provider
> verifier checking the implementation against the adopted design.

> **Scope note — lifecycle records (explicit exemption; carried forward at
> authoring time from set 013's spec, where the precedent chain from sets
> 006/007 continues):** each session's **Touches** line scopes the
> session's *product* changes only. The Dabbler session lifecycle
> additionally writes this set's own runtime records under
> `docs/session-sets/014-pitch-axis-implementation/` —
> `session-state.json`, `session-events.jsonl`, `activity-log.json`,
> per-session working notes, `sN-uat.md`, `sN-verification.md` (and
> `sN-issues.json` when a round finds issues), `disposition.json`, and
> `change-log.md` on the final session — as the workflow SSoT describes
> ("Runtime artifacts such as `session-state.json`, … appear as the first
> session runs") and as the shared close gate enforces
> (`check_activity_log_entry`, `working_tree_clean`, `pushed_to_remote`).
> These records are **exempt from the Touches restriction** and are
> committed as docs-only commits, separate from product changes.

---

## Project Overview

Set 013 proved (by real engine render) that the CNB engine can place
noteheads, stems, and ledgers from an arbitrary many-to-one
semitone→staff-position procedure, designed the `pitchAxis` schema and the
v1.3 export surface around it, and obtained the operator's authorization to
implement. This set is the configurator-side implementation, phase for
phase the design's §5.1 plan (P1–P6). The engine-side work (P0: the
`cnb:get-pitch-staff-position` hook E13-1, the `x-offset` field E13-2, and
follow-ons E13-3…E13-5) is owned by the **engine repo's set
`008-pitch-axis-hook`** and may run in parallel; only session 3's
round-trip work is blocked on it.

**Binding rules:**

1. **Implement the design as approved — do not re-design.** The design doc
   and the v1.3 draft are the authoritative inputs; any implementation-forced
   departure is called out with its reason in the session record and, if it
   changes the operator-reviewed surface, re-attested at UAT.
2. **Default-off byte-identity is enforced by construction, at every
   phase.** Disabled/absent `pitchAxis` runs the literal pre-existing code
   paths (design §1.3, deviation D3); `createDefault()` gains no `pitchAxis`
   section; every session runs the full suite, the Kite round-trip, and the
   export baselines before commit, and they must be byte-identical until a
   fixture explicitly enables the feature.
3. **Fail-loud export gate until the engine capability lands.** `generate()`
   throws on `pitchAxis.enabled` (draft §8a) until session 3 verifies, from
   the engine repo's set-008 configurator-handoff record, that E13-1 and
   E13-2 have shipped; the gate is removed in the same session that first
   emits §5.4/§6.3, with the engine round-trip as evidence. No silent linear
   `.ly` for a compact config, ever.
4. **No engine commits from this set.** Engine work happens in the engine
   repo's own sets; this set consumes its handoff records (the sets-005/006
   cross-repo rule of engagement).

**Non-goals:** non-monotonic axis kinds (rejected by PA-8 in
`pitch-class-map-v1`; a future kind must specify them first); multi-pc
mixed-offset chord preview (outside the octave-card example surface —
engine E13-2 territory); fixing the pre-existing in-gap ledger
preview↔engine divergence (documented parity limit, design §2.4);
off-key marking; any Tier-4 family other than I2.

---

## Sessions

### Session 1 of 4: Export-spec adoption + `CNBPitchAxis` + grid (P1, P2)

**Goal:** the v1.3 draft is adopted as the canonical export spec, the
architecture plan is amended, and the axis gatekeeper + grid axis path
exist with exhaustive tests — with all pins byte-identical.

**Steps:**
1. Adopt `docs/planning/CNB-LY-EXPORT-SPEC-v1_3-draft.md` as
   `docs/CNB-LY-EXPORT-SPEC-v1_3.md` (v1.2 stays in place for history);
   amend `docs/CNB-ARCHITECTURE-PLAN-v2.md` with the `pitchAxis` section
   (§4.x addendum, the sets-009/010 addendum pattern) and Module inventory
   entries for `CNBPitchAxis`.
2. Build `cnb/src/cnb-pitch-axis.js` per design §2.1: `create(config)`,
   `positionOfSemi` (integer + fractional interpolation), `regionOfSemi`,
   `distance`, `semisAtPosition`, `nearestSemisForY`; linear degeneracy
   exact.
3. Add the grid axis path per design §2.2: axis-enabled contexts get the
   axis formula, `yToAxis`, no scalar `yToSemi`, axis-aware
   `renderDebugOverlay`; the disabled branch keeps the literal current
   `semiToY` body.
4. Module A: `pitchAxis` validation PA-1…PA-8 and PA-W1/W3/W4 (design
   §1.4), type-safe posture; `resolveNotehead` gains `xOffsetStaffSpaces`
   (default 0).
5. Tests (in the existing per-module test files plus
   `cnb-pitch-axis-tests.js`): disabled output byte-identical against a
   pre-change baseline; the design's two machine-checked anchors (linear
   degeneracy; the 013 spike geometry `'(-3 -1 1 4 6 8)` reproduction);
   non-uniform 1:1 maps; many-to-one candidate inverses; PA-8 rejection
   cases.

**Creates:** `cnb/src/cnb-pitch-axis.js`, `cnb/tests/cnb-pitch-axis-tests.js`,
`docs/CNB-LY-EXPORT-SPEC-v1_3.md`.
**Touches:** `cnb/src/cnb-grid.js`, `cnb/src/cnb-config.js`,
`cnb/tests/cnb-grid-tests.js`, `cnb/tests/cnb-config-tests.js`,
`cnb/tests/run-tests.js`, `docs/CNB-ARCHITECTURE-PLAN-v2.md`.
**Progress keys:** `session-001/spec-adoption`, `session-001/axis-and-grid`

### Session 2 of 4: Consumer rethread (P3)

**Goal:** every geometry consumer reads the axis through the grid, with the
entire existing surface byte-identical (feature still off everywhere).

**Steps:**
1. Staff: axis-position dedup on the axis path (design §2.3); literal
   current loop on the linear path.
2. Ledger set: re-metrication per design §2.4 — axis conversion at the top,
   strict `<` preserved, axis-keyed rendering, region via
   `axis.regionOfSemi`; literal current arithmetic on the linear path.
3. Stem direction (axis-position average, design §2.5); double-notehead
   per-note X offsets; card offset + stem-centerX plumbing +
   `columnWidth` widening; collection pass-through (design §2.3).
4. Visual test page `test-pitch-axis.html` (compact-axis card row with the
   013 Twinline map; debug grid) + Chromium geometry smoke per the repo's
   driver pattern.
5. All existing tests, the Kite round-trip, and the export baselines
   byte-identical; new tests for each consumer's axis behavior.

**Creates:** `cnb/test-pages/test-pitch-axis.html`.
**Touches:** `cnb/src/cnb-staff.js`, `cnb/src/cnb-ledger-set.js`,
`cnb/src/cnb-stem.js`, `cnb/src/cnb-double-notehead.js`,
`cnb/src/cnb-card.js`, `cnb/src/cnb-collection.js`,
`cnb/src/cnb-key-signature.js`, their test files, `cnb/tests/run-tests.js`.
**Progress keys:** `session-002/consumer-rethread`, `session-002/byte-identity-pins`

### Session 3 of 4: Exporter + fixtures + engine round-trip (P4) — **gated on engine set 008**

**Gate (check FIRST):** read the engine repo's
`docs/session-sets/008-pitch-axis-hook/` state and configurator-handoff
record. E13-1 (the hook) and E13-2 (the `x-offset` field) must be landed
with their golden-baseline evidence. **If they are not, stop after step 1
and surface to the operator** — do not emit axis output against an engine
that lacks the hook (binding rule 3); the fail-loud gate stays.

**Steps:**
1. Implement the fail-loud gate (draft §8a) + exporter validation additions
   (§8 checks 8–12) — legal and useful even if the engine gate fails.
2. Implement v1.3 emission per the adopted spec: §5.4a/b (compiled
   procedure, axis staff-line positions with dedup), §4.4a/§5.3a
   (`axisUnitsPerStaffSpace` substitutions), §6.3 (`(x-offset . N)` in the
   grouping key), reconciled against the engine handoff's exact contract
   (names/units may have set-008 deviations — reconcile and record).
3. Compact fixtures: at minimum a Twinline-family fixture using the
   013 map with shared-pair `xOffsetStaffSpaces` disambiguation, loaded
   through `CNBConfigIO` like the gallery fixtures.
4. Engine round-trip: export → `lilypond -dbackend=svg` (engine repo,
   LilyPond 2.24.2) → `tools/harvest_svg.py` → measure mapped positions
   (the 013-s1 instrument); preview↔engine parity checks against the
   documented divergence list.
5. Export baselines: all existing (axis-disabled) exports still
   byte-identical; new pinned baseline for the compact fixture.

**Creates:** compact fixture(s) under `cnb/assets/examples/`, round-trip
driver + evidence under this set's session records.
**Touches:** `cnb/src/cnb-lilypond.js`, `cnb/tests/cnb-lilypond-tests.js`,
`cnb/tests/run-tests.js`, `cnb/ui/config-io.js` (only if fixture loading
needs it).
**Progress keys:** `session-003/exporter-and-gate`, `session-003/fixtures-and-roundtrip`

### Session 4 of 4: UI presets + re-tier + operator UAT (P5, P6)

**Steps:**
1. Pitch-axis editor panel (`cnb/ui/pitch-axis-editor.js`, Modules 12–17
   editor contract: property-based event wiring, Node-testable `render()`,
   pure builders, Module A validation pass-through) — enable, kind, stride,
   per-pc positions, `axisUnitsPerStaffSpace`, plus preset(s)
   ("Twinline-like 7-position") that compile into the explicit map +
   offset rules (design §1.1).
2. Wire into the preview app; `xOffsetStaffSpaces` editing on the notehead
   rule editor.
3. Feasibility-matrix re-tier: records 32–40 re-tiered as a dated
   amendment (the 008-s2 framework-change rule) with the reproduced
   fixture as evidence.
4. UAT (per-set): the operator reviews the compact-staff preview, the
   engine render, and the preset flow; verbatim decision in
   `docs/sessions/uat-session-4.md` (attestation before verification
   round 1).
5. Final session: `change-log.md`.

**Creates:** `cnb/ui/pitch-axis-editor.js`,
`cnb/tests/cnb-pitch-axis-editor-tests.js`, `change-log.md`.
**Touches:** `cnb/ui/app.js`, `cnb/ui/notehead-rule-editor.js`,
`cnb/index.html`, `cnb/tests/run-tests.js`,
`docs/research/gallery-survey/feasibility-matrix.md` (dated amendment).
**Progress keys:** `session-004/presets-and-editor`, `session-004/retier-and-uat`

---

<!-- Wrap-up program, approved by the operator 2026-10-30. Goal: the
     Configurator is reliable for simple exploration, fully documented, and
     released as 1.0.0 (then made public under CC0). -->

### Session 5: Browser UAT becomes reproducible

**Why.** The ten Playwright drivers under `cnb/uat/` last ran in July from a
scratch directory. Nothing in the repository declares `playwright-core` or a
Chromium, so on 2026-10-30 none of them can run, and the UI has no automated
end-to-end check.

1. Register.
2. Add a root `package.json` (private, no runtime dependencies) declaring
   `playwright-core` as a devDependency, with scripts `test`
   (`node cnb/tests/run-tests.js`) and `uat` (runs every `cnb/uat/uat-*.mjs`
   driver in sequence and exits non-zero on the first failure); document
   `npm install` and `npx playwright install chromium` in the README. The
   product stays zero-dependency: only dev tooling is declared. Make the
   drivers resolve `playwright-core` from the repository's own
   `node_modules` when `CNB_UAT_PLAYWRIGHT` is unset.
3. Run all ten drivers and fix whatever three months of drift broke, in the
   drivers or the app. Record each driver's result in `docs/uat-status.md`.
4. Either declare the UAT run as a second suite in `dabbler.yaml`
   (`command: npm run uat`, `expensive: true`, `whole_at_close: true`,
   `runs_whole: true`, `covers: [cnb/]`) or record in `docs/uat-status.md`
   why it stays an operator-run check.

**Non-goals.** New UAT coverage. Cross-browser runs (session 6).

**Tests.** `npm run uat` green from a fresh clone after `npm install` and the
Chromium install.

### Session 6: Hostile input, error paths and the browser matrix

**Why.** Every UAT so far followed the golden path. A person exploring will
load the wrong file, an old save, or a shape drawn without the toolkit, and
the app should tell them what is wrong rather than fail in the console.

1. Register.
2. Tests and fixes for: an SVG that is not toolkit output, an SVG without
   `data-lilypond-*` attributes, a JSON save from an older schema version, a
   truncated or non-JSON file, and export of an invalid config. Every
   validation error reaches the user as a visible message; nothing throws to
   the console.
3. Open the app in Chromium, Firefox and Edge; fix what breaks; add a
   "Supported browsers" table to the README.
4. If the toolkit has shipped minim stem anchors (its session 4: a second
   placemarker pair, `<rect id="stem-minim-up">` / `<rect id="stem-minim-down">`,
   with no `data-*` attributes), read them in the SVG importer
   (`cnb/ui/svg-importer.js`) with the same `readStemRect` rule as the
   regular pair (bottom-centre of up, top-centre of down) into
   `anchors.minimUp`/`minimDown`, falling back to the crotchet anchors when
   the pair is absent, and export them; otherwise record that the importer
   still copies crotchet anchors.

**Non-goals.** Schema changes. Mobile layouts.

**Tests.** New cases in `cnb/tests/cnb-svg-importer-tests.js`,
`cnb/tests/cnb-config-io-tests.js` and `cnb/tests/cnb-config-export-tests.js`.

### Session 7: Retire `legacy/`, rewrite the README and the guidance

Policy: fast

**Why.** The README still says the tool "is being rebuilt from a monolithic
HTML file" and cites export spec v1.2; `CLAUDE.md` describes `legacy/` and v1.2;
`legacy/` (about 9,900 lines, reference only) has had no reader since the
rewrite reached parity; `docs/planning/lessons-learned.md` is still the v1
template placeholder.

1. Register.
2. Tag the current commit `legacy-monolith-final`, delete `legacy/`, and
   update every reference to it (README, `CLAUDE.md`, the architecture plan's
   file-structure section) to point at the tag.
3. Rewrite the README for a 1.0.0 product: status "complete", spec v1.3, a
   "Known limitations" section that summarizes and links Part 2 of
   `docs/playbook/notation-builder-playbook.md` (the five invariants, as
   amended by sessions 2–4), and a "Running the tests and UAT" section that
   matches `dabbler.yaml`. Where it names the LilyPond needed to engrave an
   export, say 2.24.x or 2.26.x (the engine supports 2.26 from 1.1.0); the
   current "LilyPond 2.24+" overclaims versions nobody tested. Update `CLAUDE.md` (spec v1.3, Module 24, no
   legacy section).
4. Replace the placeholder `lessons-learned.md` with real lessons harvested
   from the session-set `change-log.md` files, or delete it with
   `lessons-archive.md` and `project-guidance.md`; remove v1 `ai_router`
   instructions from whatever is kept. Add a root `version.json` reading
   `{ "version": "1.0.0" }`: it is the file the release reads its version
   and tag from.

**Non-goals.** Code changes beyond deleting `legacy/`.

**Tests.** The unit suite (no `legacy/` import exists in `cnb/`).

### Session 8: Packaging

Policy: fast

1. Register.
2. Write the `packaging:` block into `dabbler.yaml`, and nothing else: a
   `pack` with no `push`, whose artifact is a source archive of the trunk:
   `argv: ["git", "archive", "--format=zip",
   "--output={output}/chromatic-notation-configurator-1.0.0.zip", "HEAD"]`.
   (`release: tag` is not usable here: in Dabbler 3.27.0 it validates the
   orchestration repository's own manifests and names a `vsix-v*` tag.)
   Check it with `dabbler packaging --rehearse`.

### Session 9: Release 1.0.0 (release: 1.0.0)

The framework publishes sessions 1–7 as 1.0.0: it runs the pack, then
creates the annotated tag `v1.0.0` (from `version.json`) and pushes it to
origin. A major version: this is the first release.

---

## Sessions 1–4 deliverables (v1 set 014)

- `pitchAxis` end to end: schema + validation, axis gatekeeper, grid,
  consumers, exporter (emission live only with the engine capability
  verified; fail-loud otherwise), fixtures, presets, editor.
- Canonical `docs/CNB-LY-EXPORT-SPEC-v1_3.md`; architecture plan amended.
- A Twinline-family fixture reproducing through preview **and** engine,
  with a pinned round-trip baseline.
- Feasibility-matrix records 32–40 re-tiered by dated amendment.
- Operator UAT decision on record; all pre-existing baselines byte-identical
  throughout.

### Session 10: No imported text can become Scheme

**Why.** A whole-repository audit on 2026-11-02
(`docs/planning/audit-2026-11-02.md`; finding IDs below refer to it)
found that a shared config or SVG can put executable Scheme into the
exported `.ly` (H1). LilyPond runs it at compile time, and `(system …)`
would run commands. The affected fields include labels and names that
land in `%%` comments (where a newline ends the comment),
`lilypondVersion`, `schemeSymbols` values, `defaultMagnify`, duration
names, and path data taken verbatim from `data-lilypond-*` attributes,
which the toolkit audit (M11) reached independently. Validation called
these configs valid. 1.0.0 is tagged, and nothing is public; this ships
as 1.0.1.

1. Register.
2. Route every value that `cnb/src/cnb-lilypond.js` emits through a small
   set of emitters, and never interpolate raw config text:
   - **Comment text:** control characters and newlines become spaces (this
     also covers L6).
   - **Scheme strings:** escape `\` and `"`.
   - **Symbols:** match `^[a-z][a-z0-9-]*$`, else the export fails with
     the field's name.
   - **Numbers:** finite JavaScript numbers, formatted by the exporter.
   - **Versions:** match `^\d+\.\d+\.\d+$`.
   - **Path data:** parsed into commands and numbers and re-emitted from
     the numbers, including `data-lilypond-*` from imported SVGs. A path
     that does not parse is an import error, never text passed through.

   Validation rejects every value the emitters would reject, so an invalid
   config never reaches export.
3. M5: shape names whose slugs collide (`Kite Up` / `kite-up`), and names
   whose slug is empty (non-ASCII), get a validation error naming both
   shapes, or a deterministic disambiguating suffix. They never overwrite
   silently.
4. Hostile-input tests:
   - Add the audit's payloads as fixtures: `shared-config.json` (newline
     plus `#(display …)` in the notation label), and an SVG whose
     `data-lilypond-notehead` carries `#(display …)`, plus one payload per
     affected field.
   - Unit tests assert that each payload is either rejected, or exports a
     `.ly` in which no `#(` or `$(` appears outside the exporter's own
     constant template.
   - An engine-backed test, which skips with a reason when LilyPond is not
     on `PATH`, compiles each export and asserts that the payload text is
     never printed.

   Run the cnb-unit suite.

### Session 11: Path data in the units the engine reads

1. Register.
2. H2, H3:
   - **Toolkit paths:** a toolkit SVG's `data-lilypond-*` paths are in
     semitone units. The exporter divides them by the staff's semitones
     per staff space, exactly as `semiToStaffSpace` already does for
     anchors.
   - **Fallback conversion:** `svgPathToLilypond`, the path for SVGs
     without toolkit data, applies the toolkit's normalisation instead of
     emitting raw coordinates: 100 units per semitone, centred, Y up. It
     then applies the same division.
   - **Shared code:** one conversion function serves both paths, with unit
     tests at sps 1, 2 and 3.
3. Regenerate fixtures from real data, never by hand:
   - **Kite and twinline-compact:** rebuild them by importing
     `cnb/fixtures/kite-up.svg` / `kite-down.svg` (and the twinline
     shapes) through the importer, then export. The Kite export must still
     match the engine's golden score. If it does not, find which side is
     wrong and record it; do not hand-scale to make it pass.
   - **Baselines:** re-baseline `default-export-baseline.ly` and the
     gallery baselines.
   - **Size test:** add an engine-backed test (skipping without LilyPond)
     that renders the default config and asserts the notehead bounding box
     is between 0.5 and 3 staff spaces.
   - **Gallery check:** it must do more than prove `generate()` doesn't
     throw. Each gallery export's noteheads must engrave, in the same
     engine-backed measurement, at the size the preview draws them,
     within 5% in width and height. The 0.5–3 staff-space bound applies
     to the default config only. *(Amended 2026-11-03 by operator
     decision during session 11: the Express Stave fixtures draw
     2-semitone noteheads at 6 semitones per staff space, so a correctly
     scaled export engraves them at about 0.33 staff spaces, exactly
     their preview size. A fixed 0.5 lower bound would fail them unless
     the export were mis-scaled or their preview changed.)*
4. Toolkit M5, M7, M8 (the importer side):
   - accept `data-lilypond-glyph`, the toolkit's glyph-mode attribute, for
     clefs, and import every path, not only the first;
   - when an SVG carries attributes from both modes, prefer the one
     matching the import target, and warn;
   - apply a rect's `transform` before reading anchors.

   Toolkit 1.0.1 bakes transforms out, but SVGs from 1.0.0 may still carry
   them. Add a unit test for each.

### Session 12: Export only what the engine engraves

1. Register.
2. M1: the exporter emits no `cnb:stem-thickness`, which the engine
   doesn't define and which makes LilyPond fail. The stem thickness
   control says it is preview-only. M2: staff line colour and thickness,
   and ledger rules, are marked in the UI and in the export header as
   preview-only until the engine supports them. Add them to README
   "Known limitations". Low items L2 and L3 get the same treatment: the
   CB-safe toggle and the edited repeat counts are either exported
   faithfully or labelled preview-only, and the header never claims a
   palette the export doesn't carry.
3. M3: a notehead rule scoped to a key is either exported (Section C can
   branch on `key`) with a test, or refused at export with a warning that
   names the rule; it never vanishes silently. M4: editing the staff
   (even a colour) never resets `staff.midpoint` or sps. Add a test that
   edits twinline-compact (midpoint 7) and asserts the pitch-axis export
   is byte-identical apart from the edited field.
4. L1: fix the "derived LilyPond geometry" panel under a pitch axis.
   L4: every `approx()` helper fails on NaN (`!(Math.abs(a - b) <= tol)`).
   L5: the test runner counts a test file with no `tests` export as a
   failure. Run the cnb-unit suite; it must still pass with no test
   hiding behind the stricter checks.

### Session 13: Documentation, archive and 1.0.1

1. Register.
2. M6: push the `legacy-monolith-final` tag to origin
   (`git push origin legacy-monolith-final`). Check every README and
   `CLAUDE.md` link to it resolves on GitHub. L7: the README describes
   `cnb/assets/` as it is. README "Known limitations" lists what sessions
   10–12 made preview-only.
3. Release archive hygiene: add `.gitattributes` `export-ignore` for
   `.vscode/`, `AGENTS.md`, `CLAUDE.md`, `docs/sessions/`,
   `docs/transcripts/` and `docs/planning/`. Prove it with
   `dabbler packaging --rehearse` (list the zip in the session notes).
   Set `version.json` to `1.0.1`, and add a `CHANGELOG.md` with 1.0.0
   and 1.0.1. The entry must say that exports from 1.0.0 with toolkit
   shapes or fallback paths were mis-scaled and should be regenerated.

### Session 14: Release 1.0.1 (release: 1.0.1)

### Session 15: The app online, and a page that says why it is blank

Scope: `.github/workflows/pages.yml`, `cnb/site/`, `cnb/index.html`,
`cnb/uat/`, `.gitattributes`, `README.md`, `CHANGELOG.md`,
`docs/uat-status.md`, `dabbler.yaml` (comments only).

**Why.** On 2026-11-05 the operator opened `cnb/index.html` from disk and
got a page of empty panels: over `file://` the browser blocks every ES
module import (CORS), so only the static HTML and CSS render, with no
message saying why. The README does say to serve the app over HTTP, but
nobody should have to read it to find out, and most users should not have
to run a server at all. Decided 2026-11-05: the app is published on GitHub
Pages at **`https://configurator.darndestdabbler.org/`**, deployed by a
GitHub Actions workflow **on release tags only**, so the live site is
always a release. The repository is being made public for this. 1.0.2
(session 17) is the first deploy.

**Operator prerequisites** (settings, not files; the session checks them
read-only with `gh api repos/darndestdabbler/chromatic-notation-configurator`
and `…/pages`, records what it finds in the notes, and does not change
them):
- the repository is public;
- Settings → Pages → Source is "GitHub Actions";
- the custom domain `configurator.darndestdabbler.org` is set in Settings →
  Pages (a `CNAME` file is ignored by an Actions deploy), with a DNS CNAME
  record from `configurator` to `darndestdabbler.github.io`, and "Enforce
  HTTPS" ticked once the certificate is issued.

If any of these is missing, the session still lands its files and says so
in the notes. The first deploy (session 17) cannot reach the domain until
they are in place.

**What.**

1. Register.
2. The `file://` notice. `cnb/index.html` gains a small classic (non-module)
   inline script that runs before the module script. When
   `location.protocol === "file:"` it shows a visible notice at the top of
   the page. The notice says the configurator must be served over HTTP,
   links to the live site, and gives the two local commands the README
   gives (`npx serve .` / `python -m http.server 8000`, then open
   `/cnb/index.html`). Over HTTP the notice never appears and nothing else
   changes. Also find the one 404 the page logs when served over HTTP
   (probably `/favicon.ico`) and remove it, for example with an inline
   `<link rel="icon">`, so a served page logs no console errors at all.
3. The published site. The app is self-contained in `cnb/`: `index.html`
   imports only `./src/` and `./ui/`, those import only each other, and
   nothing is fetched at run time. A small Node script,
   `cnb/site/assemble-site.mjs <outDir>`, copies `cnb/index.html`,
   `cnb/src/`, `cnb/ui/` and `cnb/assets/` into `<outDir>` so the app sits
   at the site root (`/`, with no redirect). Tests, UAT drivers, test pages,
   fixtures and docs are not published. It is a copy, not a build: no
   transform, no bundling, no dependency.
4. The workflow, `.github/workflows/pages.yml`. It runs on `push` of tags
   matching `v*` and on `workflow_dispatch`, so the operator can redeploy
   by running it from a chosen tag. It checks out the tag, runs
   `node cnb/site/assemble-site.mjs _site`, and deploys with
   `actions/configure-pages`, `actions/upload-pages-artifact` and
   `actions/deploy-pages`, with `permissions: { pages: write, id-token:
   write, contents: read }` and a `pages` concurrency group. Pin each
   action to a major version. It runs no tests: the release only tags
   what the session gates already passed. `.gitattributes` export-ignores
   `/.github` so the release zip stays as it is.
5. A UAT driver, `cnb/uat/uat-site.mjs`, on the existing driver pattern
   (Chromium):
   - it assembles the site into a temp directory, serves it over HTTP, and
     loads `/`: the preview renders (staff lines and noteheads present),
     the editors mount, the `file://` notice is absent, and there are no
     page or console errors;
   - it loads `cnb/index.html` from the working tree over `file://`: the
     notice is visible and names the live URL.
   Record its result in `docs/uat-status.md`, and update the driver count
   in the `dabbler.yaml` comment.
6. Documentation. README "Usage" leads with the live site
   (`https://configurator.darndestdabbler.org/`, updated at each release),
   keeps the local-server instructions for development, and mentions the
   `file://` notice. Open a `CHANGELOG.md` 1.0.2 entry with the live site
   and the notice. Session 16 adds its fixture to that entry and sets
   `version.json`.

**Non-goals.** No visual redesign of the app. No build step, bundler or
new dependency. No change to how the app behaves over HTTP beyond the
removed 404. No deploy during this session, and no change to repository
settings, Pages settings or DNS: those are the operator's.

**Tests.** The cnb-unit suite (unchanged behaviour; `cnb/index.html` is in
its `covers`) and the cnb-uat suite with the new `uat-site.mjs`. The
workflow itself first runs at the 1.0.2 tag. After session 17, the operator
checks that `https://configurator.darndestdabbler.org/` loads the
configurator.

**Releasable.** No. The first deploy is the 1.0.2 release, session 17.

### Session 16: A second reference notation, 45deg-369

**Why.** Kite 4-369 reads as radical. The operator designed 45deg-369 as
the gentler alternative: the same 3-6-9 staff and 3 semitones per space,
4-semitone ellipses tilted 45°, the same three-colour cycle over a
solid/hollow alternation (period 6), and stems attached on the head's
vertical centre line at the edge of the hole, 1.65 semitones above the
centre for up stems and below it for down stems (toolkit export
`(0.0 . 1.6491)` / `(0.0 . -1.6495)`, semitone units), so a stem never
crosses the hollow. Decided 2026-11-05; the earlier centre anchor
`(0 . 0)` was dropped. The operator authors the shapes and the design by hand
(`D:\projects\chromatic-notation-musicxml-and-45deg-plan.md`, §3) and
hands over, uncommitted in `cnb/fixtures/`: `45deg.svg` (one toolkit
SVG carrying both the `notehead` and the `hollow` path, anchors as above,
no minim pair so minims use the crotchet anchors;
solid or hollow is the rules' choice per pitch class, as with Kite),
`45deg-369-config.json` and `45deg-369-from-configurator.ly`. The
operator's step-by-step guide is
`D:\Projects\chromatic-notation-45deg-walkthrough.md`; a headless
reference copy of the SVG is in `D:\Projects%deg-reference\`. This
session makes them a checked-in, test-gated fixture like Kite's. It
needs engine session 17 (anchors anywhere inside the head) on the engine's
trunk for step 3.

1. Register.
2. Commit the SVG and the JSON. Replace the one-fixture driver with
   `cnb/fixtures/export-config.mjs <config.json> [out.ly]` (the same
   `CNBLilypond.generate()` call), and keep `export-kite-4-369.mjs` as a
   wrapper that calls it, because the umbrella's pipeline names it.
   Export `45deg-369-export-baseline.ly`. In `cnb-lilypond-tests.js`,
   mirror the Kite byte-identical baseline test for 45deg-369; in
   `cnb-collection-tests.js`, add the config to the collection. In
   `cnb-svg-importer-tests.js`, prove that the fixture imports with the
   anchors the toolkit wrote into it, up `(0, 1.649)` and down
   `(0, -1.650)` in semitone units with the minim pair equal to the
   crotchet pair, and that the export writes each divided by the staff's 3
   semitones per space (`0.5497` and `-0.5498`, to the exporter's
   rounding). Read the expected numbers from the fixture's rects in the
   test rather than hard-coding them twice.
3. Round trip: `cnb/fixtures/joy-to-the-world-45deg.ly` (the Kite
   round-trip score with the include changed) engraves through the
   engine at 1.2.0 or later with exit 0 and no `error:` line, as a test
   that runs when `lilypond` is on `PATH` and skips with a reason
   otherwise. README "A worked example, checked in" lists both fixtures
   and says Kite is the golden one and 45deg-369 the reference
   alternative. If the preview cannot draw a stem from an anchor inside
   the head, say
   so under "Preview-only settings". Add the fixture to the
   `CHANGELOG.md` 1.0.2 entry session 15 opened, and set `version.json`
   to `1.0.2`.

### No release until the UI is stable

**Operator, 2026-11-06:** the live site is not deployed until the UI is
stable, because a site that changes under people will confuse them. Every
`v*` tag deploys the site (`.github/workflows/pages.yml`), so no release
session is planned until then. The release planned for 1.0.2 (sessions
15–16) and the one planned for 1.1.0 are withdrawn.

- The `CHANGELOG.md` 1.0.2 entry and `version.json` stay as they are. The
  first release after the UI work takes them over, renamed to its own
  version. That release is also the site's first deploy.
- Until then, the README and the `file://` notice point at
  `https://configurator.darndestdabbler.org/`, which returns 404. The
  first release session confirms the site is up and the link works.
- Commits to `main` do not deploy, so pushing them is safe.

### Session 17: The preview draws an imported notehead at its own height at once

**Why.** On 2026-11-05, while authoring 45deg-369 in the app, the operator
imported a 4-semitone notehead and the preview drew it at about 3 semitones
or less. It came out at its proper height only after an unrelated edit (a
notehead colour change) redrew the preview. The preview is the designer's
main feedback, so it must be right after every edit.

1. Register.
2. Reproduce it in a UAT driver: load the Kite config, import
   `cnb/fixtures/45deg.svg`, apply it in the default rule, and measure the
   drawn notehead's height before any further edit. Find which import or
   rule path leaves the preview with a stale or wrongly scaled shape.
3. Fix it at the cause, and pin it with a unit test in the test file named
   after the source file that changes, plus the UAT driver. Record the
   driver in `docs/uat-status.md`.

### Session 18: The preview shows what repeat mode engraves

**Why.** In `repeat` mode the engine engraves a minim as two heads, a
semibreve and a breve as four, spaced by `cnb:multinote-padding`. The
preview draws one head per note, so the operator cannot see repeat mode or
judge the multinote padding setting (architecture §11, open question 3).
Separately, the 45deg-369 config had key signatures enabled with no key
defined, so no signature could draw, and nothing said why.

1. Register.
2. In `repeat` mode, the card draws each duration's repeated heads as the
   engine lays them out (counts as the engine engraves them: minim ×2,
   semibreve ×4, breve ×4), spaced by `engine.multinotePadding` in staff
   spaces, with stems and ledgers following. `shape` mode is unchanged and
   byte-identical (the preview baseline pins it).
3. Check the spacing against an engine render of the Kite and 45deg-369
   fixtures, as session 11's notehead-size test does.
4. The key-signature panel and the preview's key selector say when keys are
   enabled but none is defined or selected, so nothing draws.
5. README "Preview-only settings": repeat counts are no longer preview-only
   if the counts now follow the engine; say what remains.

### Session 19: Design: a notehead-first editor

**Why.** On 2026-11-05 the operator found the configuration screen
"extremely complicated and daunting" and proposed redesigning it around the
noteheads themselves: the user defines noteheads and the Configurator
infers the rules, instead of the user writing rules. This session writes the
design for the operator's approval. It changes no code; implementation
sessions are planned once the design is approved.

1. Register.
2. Write `docs/planning/notehead-first-editor-design.md`, covering:
   - **Flow.** The staff editor stays as it is. Once the staff exists, the
     preview shows 13 placeholder noteheads (C to C′) at default positions,
     with ledger lines from the default proximity rule. The user can replace
     the proximity rule with their own ledger rules, or otherwise say when
     ledgers show.
   - **Clicking a notehead** sets its colour (an earlier colour or a new
     one), solid or hollow, shape (the imported shapes plus some defaults),
     size, pitch class, and pitch-axis nudge.
   - **Pitch and pitch axis are two independent variables** (operator,
     2026-11-06): a central tendency and a variance.
     - *Pitch* is one number: which pitch class sits at the middle of the
       staff (`staff.midpoint`), snapped to semitones.
     - *Pitch axis* is a nudge per pitch class, from −1 to +1 semitone, with
       0 meaning the notehead is centred on its own semitone. The position is
       pitch class + nudge. This replaces editing the axis map directly. It
       exports through today's pitch-axis machinery (octave stride 12,
       fractional positions, axis units per staff space = the staff's
       semitones per staff space), so the engine needs no change.
     - Nudges may make neighbours share a spot but may never reorder notes;
       the control stops there. The Twinline fixture fits in ±1 (its largest
       nudge is −1, C♯ onto C); its compactness becomes a staff-spacing
       setting. Say what happens to a config whose map needs more than ±1.
   - **Assigning a pitch class is two assignments at once** (operator,
     2026-11-06): pitch class → staff position (does middle C sit at the
     centre?), and this notehead's current look (shape, colour, hollowness,
     size) → that pitch class. Two ways to make them:
     - *Clicking a notehead and naming it* ("make this C") makes both: the
       spot becomes C, and so does the look drawn there. Every other
       notehead relabels by its vertical position relative to it.
     - *A label strip on the left of the staff* makes the first alone. The
       user drags the pitch-class labels up or down, snapping to semitones;
       each look stays with its pitch class and moves with its label.
     - The labels sit one semitone apart, so they stagger in two columns
       (even pitch classes left, odd right, or the reverse) to stay
       readable. Staggering also sets apart labels that share a spot under
       a nudge.
     - Say whether a nudge travels with its pitch class or stays with its
       spot under each of the two ways.
   - **Rule inference.** An algorithm turns the per-notehead choices into
     notehead rules: a period of 1, 2, 3, 4, 6 or 12 semitones, the
     accidentals, or else explicit pitch classes, for each of colour,
     hollowness and shape. Show the inferred rules, and say how a rule that
     no pattern fits is kept.
   - **Previews.** Each panel gets a preview, a partial staff or the full
     staff as it needs.
   - **What it retires.** Which existing panels and modules it replaces,
     hides behind an advanced view, or keeps, and what happens to configs
     whose rules the inference cannot reproduce. The config schema and the
     export stay as they are unless the document argues otherwise.
   - **It has to look good** (operator, 2026-11-06: today it "looks like
     somebody's experiment"). A screenshot review of the current app found:
     - a single 7,200 px column of 11 panels of different widths;
     - developer language on the page (the intro's "shared `config` object"
       and "change callbacks", "(Module 17)" and "(set 009)" in titles);
     - one validation warning repeated under nearly every panel;
     - repeated "Preview-only" paragraphs;
     - raw config JSON on the page;
     - a preview cut off at 1440 px with no sign of the missing columns;
     - 11 px grey labels on unstyled browser controls.
     The design sets the layout, the type, design tokens (colour, spacing,
     radius) and the wording, so the page speaks to a notation designer.
     Validation speaks once, in one place. The JSON and the advanced
     settings move out of the way.
3. Build mock-ups of the main screens: static HTML under
   `docs/planning/notehead-first-mockups/`, using the real preview modules
   where it can. Screenshot them at 1440 and 1280 px wide, judge them
   against the design, and revise them until they hold up. The operator
   approves pictures, not a description.
4. The document ends with a proposed program of implementation sessions and
   their release versions, for the operator to approve. The program's first
   release is the site's first deploy (see "No release until the UI is
   stable"), so it comes once the new UI is stable, not partway through. Every UI session in
   that program ends with screenshot checks at 1440 and 1280 px, judged
   against the approved mock-ups.

### Session 20: Design revision: the canvas reflows instead of scaling

**Why.** Reviewing the session 19 design on 2026-11-06, the operator asked
that the staff canvas never scroll sideways to show the octave, and that
the noteheads not change size as the window is resized. Session 19's §6
did the opposite: it scaled `display.pxPerSemi` to fit the width. The
operator proposed a table of 13 (or 14) columns, with the staff cut into
vertical slices centred in each column, so the spacing between notes
adjusts on its own, and asked that it look better. The preview already
draws each column's noteheads, stems and ledgers in its own SVG. Only the
staff lines share one background SVG, sized to the columns' fixed total,
so the change is to the column widths and the staff background, not a new
renderer. This session revises the design and its mock-ups. It changes no
application code.

1. Register.
2. Revise `docs/planning/notehead-first-editor-design.md` (§6, §7, and
   wherever else it touches):
   - **Fixed size.** Noteheads are drawn at a fixed px per semitone,
     whatever the window width. Choose the editor's default and say why.
   - **A table of columns.** 13 equal pitch columns, each at least as wide
     as the widest column the config needs, sharing any spare width
     equally, with each column's drawing centred. The label strip and the
     clef and key-signature gutters form a fixed 14th column on the left.
   - **The staff lines.** Weigh one staff SVG per row, stretched to the
     row's width (lines drawn to 100%), against per-column staff slices,
     including the seam where two slices meet at a fractional pixel. Pick
     one and say why.
   - **One row or two.** When one row does not fit, the canvas shows two:
     C to F♯ and G to C′, each starting with its own label strip and
     gutters. Page code picks the row count from the space available. The
     rendering modules stay pure: the collection takes a `rows` option and
     reports its minimum width. Say what happens below the two-row minimum.
   - **Looks better.** Equal columns, plain pitch labels instead of boxed
     chips, full-height selection and hover marks, a quiet gutter for the
     label strip, and space between the two rows, each judged in
     screenshots.
   - Renumber the proposed program for this session's insertion (sessions
     23–30, release last). Update its session 24 equivalent (the new page)
     to build this canvas, and say which `cnb/src` modules change (at least
     `cnb-collection.js`) and how the preview baseline is kept.
3. Revise the mock-ups under `docs/planning/notehead-first-mockups/` to
   draw the canvas this way with the real preview modules. Screenshot each
   at 1440 and 1280 px, showing one row and two rows, for the default
   config and for Kite 4-369. Judge them against the design, revise until
   they hold up, and replace the screenshots in the design's §10. Remove
   the mock-up stylesheet's unused side-panel styles.

### Session 21: The colour picker stays open

**Why.** On 2026-11-05, while defining the 45deg-369 colours, the operator
found that the colour picker closed on every change: a drag in the colour
field or a typed digit in the RGB boxes shut it, so each hex digit had to be
entered on its own, reopening the picker between digits. The cause is in
the editors, not the browser: every colour `<input>` is wired to the
`input` event, which fires on each drag step and each typed digit, and its
handler calls `changed()`, which redraws the whole panel. The redraw
destroys the element that owns the open picker, and the browser closes it.
Four editors share the wiring: `cnb/ui/palette-editor.js` (custom palette
cells), `cnb/ui/notehead-rule-editor.js` (a rule's explicit colour),
`cnb/ui/key-signature-editor.js` (the separator colour) and
`cnb/ui/staff-rule-editor.js` (staff and ledger line colour).

1. Register.
2. In each of the four editors, split the colour input's wiring: on
   `input`, update the state and call `onChange` so the preview follows the
   drag live, but do not redraw; on `change`, which fires when the picker
   closes, do the full `changed()` so derived text such as the palette's
   nearest-colour names catches up. Every other control keeps its wiring.
3. Pin it in the test file named after each editor: an `input` event on a
   colour control leaves that same element in the DOM and emits `onChange`;
   a `change` event redraws. Run the four editors by hand in the browser
   (drag in the field, type a full hex value) and record the check in
   `docs/uat-status.md`.

### Session 22: Each notehead has its own height and width

**Why.** Every notehead is drawn at its shape's `semitoneHeight`, at the
shape's natural aspect ratio. A palette of very different shapes may need
different sizes to look right, and the operator asked (2026-11-06) that a
notehead's height and width each be adjustable from 0.25 to 4 semitones:
the extremes look wrong, but they let the user make whatever adjustment a
design needs. The notehead-first editor (session 19) lists size among the
things a click on a notehead sets, so the schema, preview and export built
here are what that editor will drive. No engine change is needed: the
engine has no size field and builds each stencil from the registered
path's numbers in staff-space units, so the exporter can register a scaled
variant of a shape per size.

1. Register.
2. Schema (`cnb-config.js`): a rule's `apply` block gains optional
   `heightSemis` and `widthSemis`, absolute sizes in semitones, resolved
   through the cumulative rule pipeline like `hollow` and
   `xOffsetStaffSpaces`. Absent means the shape's own `semitoneHeight` and
   its natural width, so every existing config resolves, previews and
   exports exactly as before (the preview and export baselines pin it).
   Validation: a present value must be a finite positive number (error);
   outside 0.25 to 4 semitones warns. Document the fields in the
   architecture plan §4.5 and the LY export spec.
3. Preview: `cnb-notehead.js` measures with separate x and y scale factors
   from the resolved size; the stem anchors, the octave-pair offset
   (`cnb-double-notehead.js`), the ledger width derived from notehead width
   (`cnb-ledger-set.js`, `cnb-card.js`) and the key-signature marks
   (`cnb-key-signature.js`) all follow the resolved measurement. Unit tests
   in the file named after each changed source, and a visual check in
   `cnb/test-pages/test-notehead.html`.
4. Export (`cnb-lilypond.js`): for each distinct resolved (shape, height,
   width) that differs from the shape's own size, Section A registers a
   variant under a derived name (the shape name with a size suffix), with
   its path, hollow cutout and attachment points scaled by the same x and
   y factors, and Section C points the pitch classes at it; the resolved
   size joins the Section C grouping key beside shape, hollow, colour,
   attachment and x-offset. The spec gains a section for the variant
   naming and scaling. Pin a sized export against a new baseline, and
   check the engraved sizes with an engine render through
   `cnb/tests/engine-probe.js`, as session 11's notehead-size test does.
5. Editor (`notehead-rule-editor.js`): a rule's apply block gets height
   and width controls with a "keep aspect ratio" lock, on by default: with
   the lock on, editing the height rewrites the width at the shape's
   natural ratio; with it off, the width is free. The shape's natural width
   shows as a hint beside the field. Keep the controls minimal: the
   notehead-first editor (session 19) will supersede this panel. Record
   the browser check in `docs/uat-status.md`.
6. README "Preview-only settings" and the gallery configs: say that size
   exports, and leave the fixtures' sizes untouched.

### The notehead-first program (sessions 23–35)

**Operator, 2026-11-06:** approved the program in §12 of
[`docs/planning/notehead-first-editor-design.md`](../planning/notehead-first-editor-design.md)
(sessions 19 and 20), with one change: the canvas **Size is kept in the
browser, not saved in the file** (session 25 carries it out). The design and
its mock-ups (§10) are the specification. Every UI session (25–32 and 35) ends by
taking the app's screenshots at 1440 and 1280 px with session 25's driver
and judging them against the mock-ups: layout, type, spacing, wording, the
row count each width should give (§6.1), and no horizontal overflow. The
judgement and the screenshots go in `docs/uat-status.md`. Where a session
finds a better answer than a mock-up, it updates the mock-up in the same
session. No session before 36 releases; the first release is the site's
first deploy (see "No release until the UI is stable").

**Plan amended 2026-11-07, after session 26:** three sessions inserted for
what reviews, audits and the v1 session sets left open. Session 29 takes
the small defects, test gaps and stale documents; session 30 exports the
clef and key signature, which the engine has taken since July and the
configurator still leaves out; session 31 is design §8.5, the checks list
in a designer's terms. Sessions 27 and 28 gain the inference, pitch-model
and ledger fixes they are the first to need, and "The UI is stable" and
the release become 32 and 33. Larger deferred work is listed, unscheduled,
under "After 1.1.0". The release stays 1.1.0, a minor version: the clef
and key-signature export is a new feature, with no breaking change.

**Plan amended 2026-11-07, during session 27:** one session inserted
before the release (operator). Session 32 adds the 2–4–6–8–10 and
3–5–7–9 staff presets; "The UI is stable" and the release become 33 and
34. The release stays 1.1.0: the presets are a feature, so they belong
in the same minor version.

**Plan amended 2026-11-07, during session 29:** one session inserted
before "The UI is stable" (operator). Session 29's engine-backed stem test
found that exported stem attachments are in staff spaces where the engine
reads LilyPond's relative units, so engraved stems sit nearer the
notehead's centre than the preview draws them. Session 33 fixes the
export; "The UI is stable" and the release become 34 and 35, so the
operator's rebuilds and the README pictures follow the fix. The release
stays 1.1.0: the fix changes no config or setting.

**Plan amended 2026-11-07, after session 33:** one session inserted before
"The UI is stable" (operator: "address all gaps that we have now in a
session"). Session 34 closes every gap between the preview and the
engraving that this repository can close; "The UI is stable" and the
release become 35 and 36. The operator's rule for each gap: a setting the
engine cannot take leaves the editors and the preview draws what the engine
engraves, while ledger rules and key-scoped notehead rules, which the
engine can take, are exported. The three gaps only the engine can close
(text-clef height, the clef's left padding, the key-signature octave under
a pitch axis) are planned as session 24 of the engine repository. The
release stays 1.1.0: no config stops loading.

**Plan amended 2026-11-08, during session 35:** four sessions inserted
before "The UI is stable", and a 1.2.0 program after the release
(operator). The operator's rebuilds of Kite 4-369 and 45deg-369 found rough
edges they chose to plan rather than fix in session 35
(`docs/uat-status.md`, session 35): sessions 36–39 take them, "The UI is
stable" moves to 40 and the release to 41. The release stays 1.1.0: no
config stops loading, and session 37 reads the palettes of older configs
into their noteheads. Three larger ideas from the same review (a
key-signature designer, published component schemas with partial-config
import, and clefs to pick from) are planned as sessions 42 on, toward
1.2.0, a minor version, since each adds a feature and none breaks a
config.

**Plan amended 2026-11-09, during session 38:** two sessions inserted
before undo (operator). The operator's rebuild of Kite 4-369 in session 38
(`docs/uat-status.md`, session 38) asked for the workflow in the order a
notation is designed, starting from the notehead's height (session 39),
and for stems placed where the notehead's SVG puts them (session 40), the
choice session 33 left to the operator. Undo moves to 41, "The UI is
stable" to 42 and the release to 43, and the 1.2.0 sessions to 44 on. The
release stays 1.1.0.

### Session 23: The look table and rule inference

**Why.** The notehead-first editor edits one table, a look per pitch class,
and writes the rules from it (design §0, §5). This session builds that
model with no UI, so the panels in sessions 27 and 28 sit on tested logic.

1. Register.
2. `cnb/ui/notehead-inference.js`, pure functions: the look table from a
   config (shape, fill, colour, size, side step per pitch class, as
   `resolveNotehead` and the palette give them); the inference of §5.1
   (default value, smallest period in 1, 2, 3, 4, 6, then the accidentals,
   else explicit pitch classes), with rule names in words; and the write
   back: inferred rules for shape, fill, size and side step, colour to the
   palette (§5.3), rules restricted to durations or keys kept verbatim
   above them (§5.5).
3. Tests in `cnb/tests/cnb-notehead-inference-tests.js`: for every gallery
   and fixture config, writing back its own look table resolves to the
   same looks for every pitch class, duration and key; the Kite 4-369,
   45deg-369 and default exports stay byte-identical; the §5.2 worked
   examples infer the rules the design shows.

### Session 24: Pitch, nudges and staff spacing

**Why.** Pitch (the middle of the staff) and the per-pitch-class nudge are
the editor's two pitch variables (design §3, §4). This session builds their
arithmetic with no UI.

1. Register.
2. `cnb/ui/pitch-model.js`, pure functions: moving the pitch by *d*
   semitones, rewriting the midpoint, staff pattern, ledger templates and
   line overrides together (§3.1); nudges to and from `pitchAxis`
   (stride 12, fractional positions, `axisUnitsPerStaffSpace` = the staff
   spacing; the section removed when every nudge is 0) with each nudge's
   limits (§3.2); converting a stride-7 map to nudges, and the ±1 test
   that keeps a map that cannot convert (§3.3, §3.5); renaming a notehead,
   which rotates the look table and the nudges (§4.1, §4.3).
3. The staff spacing accepts a decimal (§3.4). An engine render of
   Twinline in nudge form (staff spacing 3.43) confirms it engraves at the
   positions of the stride-7 fixture, through `cnb/tests/engine-probe.js`
   or the round-trip recipe, skipping with a reason when `lilypond` is not
   on `PATH`.
4. Tests in `cnb/tests/cnb-pitch-model-tests.js`, including Twinline's
   nudges from the §3.3 table and the no-reordering limits.

### Session 25: The new page

**Why.** Replace the 7,200 px column of eleven panels with the one-screen
layout of design §7, the look of §8 and the reflowing canvas of §6.1.

1. Register.
2. **Size stays in the browser** (operator, 2026-11-06). The canvas draws
   at the toolbar's Size (Small 9, Medium 11, Large 16 px per semitone;
   Medium the first time), remembered per browser, not in the file. The
   canvas ignores the saved `display.pxPerSemi`, which keeps its meaning
   for the test pages and the gallery. Choose the browser storage in the
   session and say why. Update the design §6.1, §10 and §11, which
   describe the saved-field version.
3. The reflowing canvas in `cnb/src`: `cnb-collection.js` gains the
   `fluid` and `rows` options and `minRowWidth`; `cnb-staff.js` draws the
   lines to `100%` in fluid mode; `cnb-card.js` marks each column with
   `data-pc` and centres its drawing in a wider column. With both options
   off, today's layout is unchanged and the preview baseline
   (`cnb/fixtures/preview-baseline.json`) pins it. New tests in each
   changed module's test file pin the fluid layout. In `cnb/ui`,
   `preview-display.js` gains the Size control and picks one row or two
   with a `ResizeObserver`, redrawing only when the count changes.
4. The shell: top bar (name, checks indicator, Open, Save, Export for
   LilyPond), section list, canvas, one panel at a time; the design tokens
   and type (§8.1–8.3) in one stylesheet; the checks indicator as the only
   place validation shows (§8.5); Advanced with View file (JSON). The
   existing editors are mounted in their sections or in Advanced (§9).
5. The UAT drivers follow the moved panels. A new driver screenshots the
   app at 1440 and 1280 px for the screenshot checks.

### Session 26: The panels speak to a designer

**Why.** The kept panels still use developer wording and unstyled
controls (design §8.4, §8.6, §8.8).

1. Register.
2. Restyle and reword Staff, Ledger lines (with Automatic or My own rules,
   §1), Clef, Key signature and Export, each with its preview (§6). Module
   and set numbers leave the titles. Preview-only badges replace the
   repeated paragraphs, and the Export section names the preview-only
   settings once.
3. Tests and UAT drivers follow the wording.

### Session 27: The notehead panel

**Why.** The heart of the design: click a notehead to give it a look, and
the rules follow (design §2, §5.4).

1. Register.
2. Click and Shift-click selection on the canvas; the notehead panel
   docked under it: colour (with session 21's `input`/`change` wiring and
   Start from a palette), fill, shape (the config's shapes, the built-in
   shapes, Import from SVG), size (session 22's fields), side step, and
   Give this look to. Every change goes through session 23's inference.
3. Two inference fixes the session 23 review left open, which the panel is
   the first to need: a notehead whose colour is taken back to none (black)
   writes the palette without it, which `writeBack` cannot do yet; and a
   rule kept for particular durations or keys is raised in priority only
   when it does not already sit above every inferred rule, as design §5.5
   says, not with all the kept rules in bulk.
4. The rule list under the canvas, in words, with hover tint (§5.4).
5. Tests in the new modules' test files; a UAT driver that builds the Kite
   looks by clicking and checks the export matches the fixture.

### Session 28: Pitch

**Why.** The label strip, renaming and nudges (design §3, §4).

1. Register.
2. The label strip in each row's 14th column, quiet everywhere and
   draggable in the Pitch section; renaming a notehead from its panel; the
   Pitch section (middle of the staff, staff spacing, nudges with their
   limits), all through session 24's model; the custom-map fallback in
   Advanced (§3.5).
3. Two pitch-model questions sessions 24 and 25 left to this session:
   - `readNudges` measures a stride-12 map's nudges from 0, not from C's
     position, as the design's formula does, so a map whose every position
     is shifted by the same amount reads as twelve equal nudges instead of
     none (session 24 review). Use C's position, with the test the review
     gives (`writeNudges` with every nudge 0.5, read back as zeros).
   - The staff's edges under a pitch shift (design §11): the exporter and
     the preview expand the pattern over semitones 0–23, so a shift that
     carries a line past one edge brings it back at the other. Decide
     whether the drawn and exported range follows the middle of the staff,
     record the decision in the design, and pin it with a test that renames
     C to F♯ on the default staff.
   - Ledger lines under nudges: session 26's Automatic ledger spots follow
     the semitone pattern, not the nudged positions, and the Twinline-like
     preset keeps the 4-8 templates (the one caveat the operator was told
     of at the session 4 UAT, `docs/sessions/uat-session-4.md`). Automatic
     spots follow the staff spacing as the nudges place the lines.
4. Tests and a UAT driver that rebuilds Twinline from nudges.

### Session 29: Loose ends from sessions 2–26 and the v1 sets

**Why.** Reviews and audits from session 2 on, and the records of the v1
session sets 001–014 (`docs/session-sets/`), left small defects, test gaps
and stale documents that no session took up. None blocks a designer today,
but each is a wrong answer or an unchecked claim, and the release should
not carry them. The larger items those records defer are under "After
1.1.0" at the end of this plan.

1. Register.
2. Numbers that overflow (session 10 review): `CNBScheme.parseRatio` and
   `parsePath` accept a decimal of hundreds of digits, which becomes
   `Infinity`, so validation passes a config that export then refuses, and
   the SVG importer can throw instead of returning its import error. Reject
   non-finite numbers where they are parsed. Tests in
   `cnb/tests/cnb-scheme-tests.js`, `cnb-config-tests.js` and
   `cnb-svg-importer-tests.js`: a 400-digit `engine.defaultMagnify` fails
   validation by name, and a 400-digit path number is an import error.
3. Rotated stem rects (session 11 review): `transformRect` reduces a
   transformed rect to its bounding box before the anchors are read, so a
   rotated stem rect anchors at the wrong point (`rotate(90)` on
   `{0, 0, 10, 20}`: the bottom centre is `(-20, 5)`, the box gives
   `(-10, 10)`). Read the anchor from the transformed corners. Test in
   `cnb-svg-importer-tests.js`.
4. Two engine-backed tests that skip with the reason when `lilypond` is not
   on `PATH`:
   - **Durations** (audit 2026-11-02, H4). The engine fixed its duration
     categories in its 1.1.1, but this repository has no test that a
     duration rule engraves on the right notes. With the Kite fixture plus
     "C minims are hollow", `c'4 c'2` engraves the quarter solid and the
     half hollow. In `cnb-lilypond-tests.js`, through
     `cnb/tests/engine-probe.js`.
   - **Repeat-mode stems** (session 18 review). In repeat mode, with a stem
     anchor off the notehead's centre, the engraved stem's x matches the
     preview's, measured from the render rather than from
     `CNBCard.repeatLayout`. In `cnb-card-tests.js`.
5. Small wording and behaviour fixes:
   - Advanced › Durations: the repeat counts' inactive label says "Used
     only in repeat mode" although nothing uses them (session 18 review);
     say they are kept but not used.
   - Automatic ledger lines are recognised on load only when each loaded
     template matches exactly, with `triggerPCs` present and no other
     fields (session 26 review).
   - With every duration deselected, the Clef and Key signature panels show
     no partial staff, as the canvas shows none, rather than a crotchet one
     (session 26 review).
   - Design §10: correct the 880 px measurement to the seven-track second
     row the code draws (session 20 review).
   - `docs/uat-status.md`: the "first run with no repairs" sentence no
     longer matches the history (session 21 review).
6. The Google Fonts request (session 15 review): the page fetches Oswald
   from Google at run time, though the site was described as fetching
   nothing, and the UAT drivers stub the request so it is never checked.
   Serve Oswald from the site (`cnb/assets/fonts/`, under its SIL Open Font
   Licence, with the licence file beside it), drop the Google links, and
   have `uat-site.mjs` fail on any request outside the site's own origin.
   The UAT screenshots then draw the labels in Oswald, as the mock-ups do.
7. Off-key marks: a rule's `apply.offKeyMark` can be edited, but the
   preview draws no mark and the export writes `(off-key-mark . #f)`, with
   no word to the designer (architecture §11 question 4; set 005 s2 UAT).
   Until off-key marking is built (see "After 1.1.0"), validation warns and
   names each rule that sets one, the control carries a Preview only badge
   saying it is not drawn or exported yet, and the Export sentence names
   it.
8. The UAT setup (sessions 5 and 6 reviews):
   - `CLAUDE.md` says Node.js 18+, but `playwright-core` 1.64 needs 20:
     say 20+ for the browser UAT.
   - README installs browsers with `npx playwright install`, which can
     fetch an unpinned `playwright`; use the locked `playwright-core`'s
     own installer.
   - README's browser table says "Chromium / Chrome 156"; the drivers run
     Playwright's Chromium, not Google Chrome.
   - `uat-hostile-input.mjs` pins Firefox's "no console errors" for
     malformed XML that still contains an `<svg` token.
9. Stale documents (session 7 review; set 012; engine handoff 008 §5;
   architecture plan §11):
   - `docs/planning/project-plan.md` "Current state" still says two
     codebases coexist and the exporter and UI do not exist.
   - `docs/planning/pitch-axis-design.md` §3.4 and §5.2 risk 1 still give
     the superseded "diatonic-`staff-position`-derived" chord diagnosis;
     the export spec §6.3 has the correction.
   - Two engine behaviours under a pitch axis (handoff 008 §5, flags 1
     and 2) are documented nowhere here: collision analysis rounds axis
     positions to whole numbers, and LilyPond drops the down-stem head's
     dots for dotted notes in two voices at one axis position. Add them to
     the export spec and README "Known limitations".
   - `docs/playbook/notation-builder-playbook.md` still treats I2 as a hard
     limit and counts nine Tier-4 I2 records; the pitch axis lifted it
     (feasibility matrix §9).
   - Architecture plan §11: questions 1, 2, 6 and 7 and the clef half of
     5 are settled in the code and read as open. Mark each with how it was
     settled; question 8 (stem attachment) stays open.

### Session 30: The clef and the key signature reach LilyPond

**Why.** The engine has taken a clef and key-signature configuration since
its sets 005 and 006 (July 2026), and their handoffs list this repository's
side as owed (engine `docs/planning/configurator-coordination-backlog.md`
§1–§2): the exporter still writes nothing for either. So the preview and
the engraving disagree. Every export, even one with the clef off, engraves
the engine's default dozenal clef, which the preview does not draw, and a
config that turns its key signature off still engraves one.

1. Register.
2. Read the two handoffs first:
   `docs/session-sets/005-clef-configurability/configurator-handoff.md` §5
   and `006-keysig-configurability/configurator-handoff.md` §3 in the
   engine repo. Their flags set the conversions: the clef anchor's
   middle-C = 0 origin, the gutter from px to semitones, the clef path's
   command-list format, the text label's colour and font, the
   `thicknessPct` conversion (`thicknessPct / (10 × semitones per staff
   space)`), the tonic octave's numbering on a linear staff (the handoff's
   −1, which the session-3 round trip found does not apply under a pitch
   axis), and a separator that is off with no engine switch for it.
3. Export, emit-if-changed like the other engine settings:
   - **Clef:** `cnb:clef-style` (`'none` when the clef is off, `'custom`
     with the glyph registered by `cnb:register-clef!` and named by
     `cnb:clef-name`, `'text` with `cnb:clef-text`), and the size and
     gutter settings.
   - **Key signature:** `cnb:keysig-style` (`'none` when it is off), the
     bar's colour, thickness and extent, and `cnb:keysig-tonic-octave` on
     linear staves too.
   Decide, and record in the spec, whether the default config, whose clef
   is off, exports `'none` (the preview's answer) or leaves the engine's
   dozenal clef; either way the default export baseline changes only on
   purpose, and the change is named in `CHANGELOG.md`.
4. Lift the tests that pin "no clef token" and "no keysig token", add the
   addendum to `docs/CNB-LY-EXPORT-SPEC-v1_3.md` (1.3.5), and update the
   architecture plan §4.9 and §4.12, which say nothing is emitted.
5. Engine round trips, skipping with the reason without `lilypond`: a clef
   glyph, a text clef and a key signature with a styled bar engrave where
   the preview draws them, measured through `cnb/tests/engine-probe.js`;
   one of them on a pitch axis with a fractional clef anchor (handoff 008
   §5, flag 5).
6. The Clef and Key signature panels lose the Preview only badges that no
   longer apply, and the Export section's sentence and README "Preview-only
   settings" follow.
7. Screenshots that show the two previews at work (operator, 2026-11-07:
   session 26's panel shots used Kite, which has neither, so its Clef and
   Key signature previews drew three bare columns). `uat-app-layout.mjs`
   saves the Clef panel with a clef glyph on and the Key signature panel
   with keys and a signature on, for a key chosen on the canvas, and checks
   that each partial staff draws its gutter. Judge them and record them in
   `docs/uat-status.md`. The design's §10 has no mock-up for these
   sections; these shots stand in for one.

### Session 31: The checks speak to a designer

**Why.** Design §8.5: each item in the checks list says the problem in a
designer's terms and links to the control that fixes it. Session 25 built
the indicator and the list with today's messages, and session 25's record
gave the rewording to session 26, whose section did not include it. It
comes after sessions 27 and 28 because its links open the notehead panel,
the Pitch section and the other controls those sessions build.

1. Register.
2. A pure function in `cnb/ui/`, tested in its own test file, maps each
   validation and export message to designer wording and a target: the
   noteheads to select, or the section (and control) to open. The messages
   themselves stay as they are in `CNBConfig.validate` and
   `CNBConfigExport.validateForExport`, so their tests and the
   export-blocking rules do not change. A message the map does not know
   shows as today, with no link.
3. The checks list shows the designer wording and a link (**Show the
   rule**, **Select the notehead**, **Open Staff**) that does what it says;
   the Export button's tooltip uses the same wording. Mock-up 4 is the
   reference.
4. Tests, and the layout driver opens the list for a config with a warning
   and follows its link.

### Session 32: Two more staves to start from

**Why.** The Staff panel offers 4–8 and 3–6–9. With 2–4–6–8–10 and
3–5–7–9 added (operator, 2026-11-07), the presets cover the evenly
spaced staves centred on F♯, whose gap is centred on C, at spacings of
4, 3 and 2 semitones. 2–4–6–8–10 belongs with 4–8 and 3–6–9: its gap is
one missing line, on C (the gallery's Richter entries,
`docs/research/gallery-survey/catalog.md`). 3–5–7–9 is the other case,
where C falls in a space: its Automatic ledgers are B and C♯.

1. Register.
2. `STAFF_PATTERN_PRESETS` (`cnb/ui/staff-rule-editor.js`) gains
   "2-4-6-8-10" ("Five lines an octave, on D, E, F♯, G♯ and A♯") and
   "3-5-7-9" ("Four lines an octave, on D♯, F, G and A"), after the two
   there now. The `patternKey` type and the comments that name the
   presets (the preset table, `automaticTemplates`) follow. The midpoint
   stays 12 and the spacing derives as 2, so no geometry code changes;
   tests pin both.
3. Tests:
   - in `cnb-staff-rule-editor-tests.js`: each new pattern opens as its
     preset and saves back unchanged; `automaticTemplates` gives `[0]`
     for 2–4–6–8–10 and `[1, 11]` for 3–5–7–9;
   - in `cnb-ledger-set-tests.js`: what 3–5–7–9's Automatic ledgers draw
     around C. Octave-aware resolution (region `floor(semi / 12)`) gives
     C at 12 the C♯ ledger at 13 only, and B at 11 its own ledger, so C
     shows one ledger above and none below. Pin that, and show it to the
     operator at the UAT; if it is judged wrong, the fix is planned, not
     made here;
   - in `cnb-lilypond-tests.js`: the staff-line positions,
     `'(-10 -8 -6 -4 -2 2 4 6 8 10)` for 2–4–6–8–10 and
     `'(-9 -7 -5 -3 3 5 7 9)` for 3–5–7–9. The second puts lines on odd
     staff positions, which no fixture does yet, so engrave it once
     through `cnb/tests/engine-probe.js`, skipping with the reason
     without `lilypond`, and check that the lines fall where the preview
     draws them.
4. `uat-app-layout.mjs` saves the Staff panel and canvas with each new
   preset chosen. Judge the shots against the mock-ups and record them in
   `docs/uat-status.md`.

### Session 33: Stems engrave where the preview draws them

**Why.** Session 29's engine-backed stem test found that the exporter and
the engine disagree on the units of a stem attachment. The exporter writes
`cnb:register-attachment!` points in staff spaces (LY spec §4.4, §4.4a),
but the engine passes them unchanged to LilyPond's
`NoteHead.stem-attachment` (`cnb/stems.ly`), which reads each as a
fraction of the notehead's half-width and half-height, −1 to 1 (the
engine's own default, `'(1 . 0)`, is the right edge). So every exported
shape with stems engraves them nearer the centre than the preview draws
them: the default crotchet's up stem sits 0.105 staff spaces right of the
note's centre on the page and 0.393 in the preview, its repeat-mode minim
0.176 against 0.558. The Kite fixture is right only because its
`lilypondAnchors` were hand-set to the golden file's relative numbers.
Every 1.0.0 export with stems is affected, so this goes before the
release.

1. Register.
2. The exporter (`cnb/src/cnb-lilypond.js`) writes each attachment in
   LilyPond's relative units: x ÷ half the registered path's width, y ÷
   half its height, measured from the path it registers, so a sized
   variant (§4.1c) keeps the same relative point. The pitch-axis
   substitution (§4.4a) no longer enters, since the unit cancels.
   `lilypondAnchors` stay semitone units in the config.
3. The Kite fixture's `lilypondAnchors` become true semitone anchors that
   export to the golden file's `(0 . 0.9)` / `(-0.365 . 0.9)`; check the
   45deg-369 fixture and the gallery files the same way. Regenerate the
   default, Kite 4-369, 45deg-369, sized and Twinline baselines, and
   record the change as LY spec 1.3.7, with a note that 1.0.0 exports
   with stems should be regenerated.
4. Remove the skip from session 29's test in `cnb/tests/cnb-card-tests.js`
   ("repeat mode (engine): the engraved stem x matches the preview's"):
   minims and crotchets, stem up and down, within half the engraved stem
   width, since LilyPond puts the stem's edge, not its centre, at the
   attachment point. If that half width proves visible, decide with the
   operator whether the preview or the export moves.

### Session 34: The preview draws what the engine engraves

**Why.** Session 33 found the preview and the engraving differ wherever the
preview has a setting the engine never receives, and the operator's rule is
that a difference a user could notice, or that would make them doubt the
export, is fixed rather than documented. Measured on 2026-11-07 against the
engine, default config, in staff spaces: stems are 0.13 thick and reach
about 3.5 past the far head's centre on the page, but 0.065 and 1.70 in the
preview; staff lines are 0.10 on the page and 0.05 in the preview. Staff and
ledger line thickness, colour and dash, ledger width and rounded ends, the
ledger rules, key-scoped notehead rules, the repeat counts and the
key-signature gutter all change the preview and nothing on the page
(LY spec §5.2a). The operator chose, per gap (2026-11-07):

- where the engine has its own fixed value and no setting in its simple
  mode, **the preview draws the engine's value** and the setting leaves the
  editors. The engine's advanced line mode (`cnb:staff-and-ledger-lines`) is
  not used;
- **ledger rules are exported**: the engine's simple mode takes, for each
  notehead position, the exact ledgers to draw (`cnb:ledger-overrides`,
  `cnb/ledgers.ly`), so the ledger editor keeps working;
- the three gaps only the engine can close go to the engine repository's
  plan, as its session 24.

1. Register.
2. **Stems.** The preview draws a stem at the engine's thickness and length,
   in staff spaces (axis units per staff space under a pitch axis): LilyPond's
   0.13 thickness and its length past the far notehead, including the cases
   where LilyPond shortens a stem or carries it to the middle line, as
   measured against the engine. `display.stemThicknessPct` and
   `display.stemExtension` stop being read. An engine-backed test in
   `cnb/tests/cnb-card-tests.js` pins stem thickness and both ends, crotchet
   and minim, up and down, for the default and Kite fixtures.
3. **Staff and ledger lines.** The preview draws staff lines and ledgers at
   the engine's thickness and length, black and solid, measured from a
   render. The line settings the engine does not take (staff and ledger
   thickness, colour, dash, line overrides, ledger width multiplier and
   rounded ends) leave the staff editor and stop being read; configs that
   carry them still load. An engine-backed test pins the measured sizes.
4. **Which ledgers appear.** The export writes, for every notehead position
   in the engine's range, the ledgers the preview draws for a note there,
   as `cnb:ledger-overrides` (and `cnb:ledger-positions` if the overrides
   need them), linear and pitch-axis alike, so the engraving shows the
   preview's ledgers, in-gap ledgers included. An engine round trip
   compares the engraved ledger positions with the preview's for the
   default, Kite 4-369, 45deg-369 and Twinline fixtures and every gallery
   file. This retires the "in-gap ledger difference" listed under "Limits
   kept on purpose".
5. **Key-scoped notehead rules.** Section C dispatches on the key the engine
   passes (the key's pitch-class list), so a rule whose `match.keys` names
   a key definition engraves as the preview draws it. Validation stops
   warning that such rules are preview-only. An engine round trip checks one
   key-scoped colour rule in two keys.
6. **The rest.** The key-signature gutter follows the engine's spacing and
   its setting leaves the editor; the repeat counts leave the editor (the
   engine's counts are fixed, session 18). The baselines (export and
   preview) are regenerated and every change is listed.
7. LY spec 1.3.9 records the ledger and key exports and §5.2a's shorter
   preview-only list; the architecture plan's display, staff and ledger
   sections say what the preview now draws. The README's "Preview-only
   settings" list shrinks to what remains (the colour-blind palette toggle,
   which the score selects).

### Session 35: The UI is stable

**Why.** The release waits for a stable UI (operator, 2026-11-06).

1. Register.
2. The operator rebuilds Kite 4-369 and 45deg-369 from scratch in the new
   UI, and while doing so checks the colour pickers by hand (drag in the
   field, type a full hex value) in each editor that has one, the check
   session 21 left owed. The rough edges found are fixed in this session,
   or planned as sessions before 36 if they are large.
3. README text and pictures follow the new UI. Its "Preview-only settings"
   list matches the Export section's sentence as session 34 leaves it, and
   it no longer introduces the unused repeat counts as settings that change
   the preview (session 18 review). The full UAT runs.
4. The operator declares the UI stable, which is the condition for
   session 36. *(Amended during session 35: the rough edges went to
   sessions 36–39, so the declaration moves to session 40.)*

### Session 36: Rough edges from the rebuilds

**Why.** The operator's rebuilds in session 35 (`docs/uat-status.md`).

1. Register.
2. **Save where the designer chooses.** Save and Export .ly open the
   browser's save dialog where it has one (Chrome and Edge), suggesting the
   name they use today; a browser without one (Firefox) keeps the
   download.
3. **Repeat mode where the durations are.** The choice between distinct
   shapes per duration and repeated heads sits beside the duration buttons
   on the staff, in a designer's words, and leaves Advanced → Durations and
   engine.
4. **Colour fields apply once.** While a designer drags in a colour field,
   only the swatch and the notehead change; the colour is applied when the
   drag ends. Only the colours a config uses keep a name in
   `palette.schemeSymbols`.
5. **An unused shape does not warn.** Validation's warnings about a shape's
   paths name only shapes some notehead uses.
6. **The signature on the staff.** The canvas has a key and mode picker and
   draws the chosen key's signature. One button turns on the default
   signature, the scale stack (the stacked notehead chords the engine
   draws). Its messages are in a designer's words: with keys on and none
   defined it says so without naming `config.keys.definitions`.

### Session 37: Colours chosen directly

**Why.** Palettes are more than a designer needs (operator, 2026-11-08):
many systems stay black, and a colour-blind variant is simply a second
config.

1. Register.
2. A notehead's colour is chosen on the notehead (or its rule) and carried
   there; the config has no palette to fill. Palettes become suggestions a
   designer can apply from help, colour-blind-safe sets among them.
3. The colour-blind alternative and the export's accessible-colour branch
   go: a variant is a config saved under another name (session 36's save
   dialog). The exporter registers the colours the noteheads use. No engine
   change: `cnb:use-accessible-colors` is simply never set.
4. A config with a palette still loads, its colours moved onto the
   noteheads, so it previews and exports as before. The baselines and the
   LY spec say what changed.

### Session 38: Selecting several noteheads, found at once

**Why.** The operator gave each notehead its look in turn, not knowing the
canvas already selects several with Shift+click and the notehead panel's
"Give this look to" copies a look to many (session 35,
`docs/uat-status.md`).

1. Register.
2. The canvas and the Noteheads section say how to select several
   noteheads; Ctrl+click selects as Shift+click does, and a selection can
   be cleared in one move. "Give this look to" says what it does before it
   is used.
3. The operator tries it on a fresh rebuild of Kite 4-369 and judges
   whether it is now found without being told.

### Session 39: The workflow in the order a notation is designed

**Why.** In the session-38 rebuild the operator judged a notehead's height
against the staff before they had set either, and asked for the sections in
the order a designer settles them, each step resting on the last (operator,
2026-11-09).

1. Register.
2. The page starts, as now, from a conventional notehead on the 4-8 staff.
   The first step sets the general notehead height, for every notehead, on
   that staff, and the notehead drawn is that height.
3. The sections follow in this order: notehead height, Staff, Ledger lines,
   Noteheads (the shape, colour, fill and size of selected noteheads), Key
   signature, Clef. Pitch stays beside Staff, and Advanced and Export stay
   last.

### Session 40: Stems where the notehead's SVG puts them

**Why.** Since session 33 a stem's edge sits on its anchor, as LilyPond's
does, so a stem drawn centred in the notehead's SVG (Kite 4-369, 45deg-369)
previews and engraves half a stem off centre. Session 33 left this to the
operator, who chose: a stem goes where the SVG's stem rect puts it, and the
default notehead's stems take the conventional positions, up on the right
and down on the left (operator, 2026-11-09).

1. Register.
2. A stem rect in an imported SVG places the stem itself, in the preview
   and in the engraving: the Kite and 45deg stems are centred.
3. The default notehead's up stem is on its right and its down stem on its
   left, in the preview and the engraving. The operator may supply the
   positions.
4. The fixtures and export baselines follow, with an engine round trip,
   and the LY spec records the change.

### Session 41: Undo and redo

**Why.** A wrong change can only be put right by hand (operator,
2026-11-08).

1. Register.
2. Undo and redo of every change to the config, several levels, with
   buttons and Ctrl+Z / Ctrl+Shift+Z. A colour drag or a typed value is one
   step. Opening a config is a step too.

### Session 42: The UI is stable

**Why.** The release waits for a stable UI (operator, 2026-11-06).

1. Register.
2. The operator tries sessions 36–41 in the app. Rough edges found are
   fixed here, or planned as sessions before 43 if they are large.
3. The README's text and picture follow the UI as it now is. The full UAT
   runs.
4. The operator declares the UI stable, which is the condition for
   session 43. *(Amended during session 42: the operator's try-out found
   four large rough edges (`docs/uat-status.md`, session 42) and asked
   that all of them come before the 1.1.0 release. They are sessions
   43–46 and on, and the declaration moves to the session before the
   release, which is numbered once session 46 has said how many sessions
   the key-signature designer takes.)*

### Session 43: Nudges you can see and drag

**Why.** The operator's try-out in session 42 (`docs/uat-status.md`): the
notehead in the middle of the staff cannot be nudged, and the sliders crowd
the number fields so that each sits nearer the next pitch class than its
own.

1. Register.
2. Any notehead can be nudged, the one in the middle of the staff
   included; nudges are no longer measured from a fixed C.
3. The sliders go. A notehead is nudged by dragging it up and down on the
   canvas, and by its number field. Each pitch class's field is framed (a
   light grey border or background) so it is clear which notehead it
   belongs to.

### Session 44: The breve as tied semibreves

**Why.** In repeat mode the semibreve and the breve both show 4 heads, the
engine's fixed counts (session 18). Doubling to 8 for the breve strings too
many heads together; the operator prefers a breve written as tied
semibreves (session 42).

1. Register.
2. With the engine's repository: in repeat mode a breve engraves as two
   semibreves tied, and the preview draws it so. Longer values, if any, as
   more tied semibreves.
3. The engine's golden files, the export baselines and the LY spec follow,
   with an engine round trip.

*(Amended during session 44, 2026-11-10: the operator chose to keep the
breve as one note whose repeat-mode stencil is two semibreve groups with a
tie between them, and to have the engine work done as engine session 25,
"The breve as tied semibreves", in the engine repository's plan. That
session makes the engine change and regenerates its goldens. This
session's round trip waits for it to land.)*

### Session 45: Clefs

**Why.** The engine's dozenal clef is not drawn in the preview, and the
standard clefs take an import to use (operator, 2026-11-08). In the
session-42 try-out the operator found the clef not yet working: an imported
clef symbol should be resizable and placed vertically, and shown over a
range of semitones.

1. Register.
2. The preview draws the dozenal clef, and buttons choose it or a standard
   clef (treble, bass, alto), each placed at the pitch it marks, from
   glyphs whose licence allows it (Bravura, SIL OFL, for example).
3. An imported clef symbol is resized and moved up and down on the canvas
   or by its fields, and a clef says over which semitones it is shown,
   in the preview and the engraving (engine work, if the engine has no
   such setting).

### Session 46: The breve's tie below the noteheads

**Why.** In the session-45 try-out the operator found the breve's tie wrong
(2026-11-11): it should be below the noteheads, not in the gap between the
two groups on the heads' centre line. Ideally one tie spans from the centre
of the first notehead of the first group to the centre of the last notehead
of the last group.

1. Register.
2. With the engine's repository (engine 1.3.0 draws the tie, so this is an
   engine session and an engine patch release, 1.3.1): in repeat mode a
   breve's tie is one tie under each notehead, its ends at the centres of
   the first head of the first group and the last head of the last group,
   below the heads, curving down as LilyPond's ties under a note do. The
   two groups and the gap between them stay as they are. The preview draws
   it so (`CNBCard.tiedGroups`, `CNBCard.tiePath`), the tie still black,
   and the ledgers and column still the breve's whole width.
3. The engine's golden files, the LY spec (§4.1d) and the engine round
   trip in `cnb/tests/cnb-card-tests.js` follow, the round trip measuring
   the tie's ends and lowest point against the preview.

*(Amended during session 46, 2026-11-11: the engine work is engine
session 28, "The breve's tie below the noteheads", in the engine
repository's plan, followed by its session 29, the 1.3.1 release. The
tie's ends sit at the bottom of the heads (the group's lower edge), where
LilyPond's own ties under a note start. This session's round trip waits
for engine session 28 to land.)*

### Session 47: Designing the key-signature designer

**Why.** A signature should be as easy to design as the noteheads, and
reach Clairnote's, traditional ones and the scale stack alike (operator,
2026-11-08), without a designer defining every key in every mode
(operator, session 42).

1. Register.
2. A design document only, no code, from the operator's outline in
   `docs/uat-status.md` (session 42): two kinds of signature, **traditional
   accidentals** or **scale notes**. Scale notes have the shape, colour and
   size of their noteheads for naturals, flats and sharps across all
   pitches; the upper tonic shown or hidden; the option of only the tonic
   and the notes a half step apart; the stacking (two stacks of odd and
   even notes, optionally with the gold stem, or a new stack to the right
   at each half step, optionally alternating fill, colour or shape, enough
   for Clairnote's); and how the signature repeats across the staff's line
   groups (once, placed on the bottom group, the top group or near the
   notes; or repeated across every visible group, the root as a double
   notehead). It names the engine work (the mark-list hook of the engine
   backlog §2.3).
3. The design goes to a cross-provider consult (GPT and Gemini) before the
   operator approves it, and it plans the sessions that build it.

*(Done in session 47: the design is
[`docs/planning/key-signature-designer-design.md`](../planning/key-signature-designer-design.md),
approved by the operator on 2026-11-11 after two consult rounds (GPT and
Gemini, then Sol and Argon at the operator's request,
[`key-signature-designer-consult.md`](../planning/key-signature-designer-consult.md))
and a review of mock-ups
([`key-signature-mockups/`](../planning/key-signature-mockups/index.html)).
It plans sessions 48–51 below; the UI-stable session is 52 and the 1.1.0
release 53.)*

### Session 48: Scale notes on the canvas, and the engine's hook planned

**Why.** The approved key-signature design (session 47), first its scale
notes: the operator's outline, their four stacking rules and placement on
the staff's line sets. Its engine contract is settled here, before
anything is built on it (both consult rounds).

1. Register.
2. First, a LilyPond probe (`cnb/tests/engine-probe.js`) confirms that the
   engine can read the tonic's spelling and the key's pitch classes from
   real `\key` events, for a sharp key, a flat key and an enharmonic pair.
   If it cannot, the session stops and the design is revisited.
3. The `keys.keySignature` fields of design §6, each defaulting to today's
   signature, with validation, and the architecture plan's §4.9.
4. `CNBKeySignature.marks` (design §8) for every scale-note choice of
   design §4: the looks of all marks, flats, sharps and every second stack;
   the upper tonic; the whole scale or the tonic and the half steps; the
   four stacking rules; the direction; the gold stems, with their colour,
   thickness and shared thickness; and the middle, bottom, top and every
   line set, centred. `render` draws from it, with the overlap warning's
   test. The staff's picker offers each mode's 15 spellings (design §3).
   Tests in `cnb/tests/cnb-key-signature-tests.js` and
   `cnb/tests/cnb-preview-display-tests.js`: each choice, C major, A minor,
   odd and even tonics under each rule, a sharp and a flat key, and every
   fixture and gallery file drawing exactly as before.
5. *Engine work:* insert the engine's session 30, the mark-list hook
   (design §9: `cnb:keysig-style 'marks` and `cnb:keysig-marks` with column
   offsets and bars, heads, Emmentaler sharps and flats, no cancelling
   naturals; tests for a key change, enharmonic spellings, a transposed
   score and system starts; goldens on LilyPond 2.24 and 2.26; the
   handoff), and its session 31, the 1.4.0 release, into the engine's plan.

*(Done in session 48, 2026-11-11: the probe read the tonic's spelling and
the key's pitch classes from `\key`, F♯ and G♭ major told apart, at a key
change, a system start and under `\transpose`, so the design stands. The
engine work is engine sessions 30 and 31 in the engine repository's plan,
"Key signatures from a mark list" and its release 1.4.0; session 49's
export and round trip wait for engine session 30 to land.)*

### Session 49: Scale notes reach LilyPond

**Why.** The engraving has to draw what the canvas draws (design §9).

1. Register.
2. Once engine session 30 has landed (otherwise the step is blocked): the
   exporter writes the mark table, 105 keys, for any signature whose
   effective settings are not today's; today's signature exports byte for
   byte as before. LY spec 1.3.15 §5.6a, the architecture plan, the README.
3. An engine round trip on a representative set (the default and
   Clairnote DN fixtures; each stacking rule; the upper tonic on and off;
   the half steps alone; the bottom, top and every line set; several gold
   stems) holds each engraved mark's height, column and look, each bar,
   and the signature's width to the preview's within 0.001 staff spaces. A
   key the table lacks engraves no signature and warns. The five export
   baselines stay byte-identical.

*(Done in session 49, 2026-11-11: the table exports and its marks, bars
and ledger lengths engrave as drawn, at any magnification. At the
operator's request the preview was made as true as possible: a mark-table
signature is spaced by its ink as the engine spaces it, and every
signature's gold stems have round caps and its ledgers their engraved
length. The round trip also found that the engine's signature heads take
ledgers from its own rule rather than the notation's, so the ink was held
only where the two agree; at the operator's choice the fix is engine
session 33 (engine 1.4.1, session 34 its release), and session 51 holds
the rest once it lands.)*

### Session 50: The Key signature panel

**Why.** A designer sets the signature in the panel, in a designer's words
(design §7).

1. Register.
2. The panel of design §7: what is drawn, the notes, the stacks and the
   gold stem, the looks (the notehead panel's own controls), the place,
   and the overlap note.
3. The Clairnote SN and DN gallery files take Clairnote-style signatures:
   dot and tailed-dot symbols, each placed by the dot's centre, tails thick
   and steep enough to read; a new stack at each change of parity, going
   left in sharp keys; no upper tonic; no gold stem. They are checked at
   concert size on an engraved page.
   *(Amended 2026-11-11, at the operator's choice, after that check.)* The
   sharps and flats are the dot with a slash through it, rising (/) for a
   sharp and falling (\) for a flat, not a one-sided tail. Engraved at
   concert size, a one-sided tail steep enough to read ran into the next dot
   of a whole-step stack. Placing the dot by its centre also needed hidden
   balancing geometry, because the engine centres a mark's box on its stack,
   and that geometry printed as specks. The slash is symmetric about the
   dot, so the dot is placed by its centre with no hidden geometry, and it
   clears the next dot (`docs/sessions/session-050/notes.md`).
4. A UAT driver for each choice on the canvas; screenshots at 1440 and
   1280 px, judged against the mock-ups. *Engine work:* none.
5. *(Moved from session 51 item 4 on 2026-11-11, at the operator's choice,
   when engine session 33 landed before this session ran.)* The
   key-signature round trips hold every signature head's ledgers to the
   canvas's, and every signature's ink, the scale stack and the mark table
   alike; the preview spaces the scale stack by its ink, the export gives
   each mark beyond the cards' pitches its ledger entry, and LY spec §5.6a
   drops its known divergence (1.3.16).

### Session 51: Accidentals

**Why.** Traditional accidentals, which may help pianists (operator,
session 42), the design's second kind of signature (design §5).

1. Register.
2. `CNBKeySignature.marks` for accidentals: in the traditional order, each
   sign at the pitch it makes, in its own column, each copy's columns
   starting again on every line set, no ledgers; Emmentaler's sharp and
   flat (SIL OFL 1.1, its licence already in `cnb/assets/fonts/`); the
   panel's "Sharps or flats".
3. The export writes them through the mark table; an engine round trip for
   C, a sharp key and a flat key, on the bottom line set and on every line
   set; tests and the UAT. *Engine work:* none beyond engine session 30,
   which draws sharps and flats.

*(The signature-ledger item that was 4 here moved to session 50, item 5,
when engine session 33 (engine 1.4.1) landed before session 50 ran.)*

### Session 52: Sharps and flats sized to the noteheads

**Why.** Session 51 draws the signs at LilyPond's size, 3 staff spaces
tall for a sharp. On the default staff, at 4 semitones a staff space, that
is 12 semitones, an octave, far too big beside its noteheads (operator,
2026-11-11). The signs are to be sized in semitones, as the noteheads are,
and the size is to be adjustable.

1. Register.
2. **The size.** `keys.keySignature.signs.heightSemis`: the sharp's height,
   measured from the top left of its upper bar to the top left of its lower
   bar, in semitones (axis units under a pitch axis, as a notehead's
   height). `null`, the default, is automatic: the least of the
   noteheads' mean height (the twelve pitch classes' crotchet noteheads as
   they resolve with no key), one staff space, and 3 semitones (operator,
   2026-11-11, after seeing 2 and 3 semitones on the default staff). Each
   part covers one kind of staff. The 3-semitone cap holds back very large
   noteheads, such as Kite 4-369's 4 semitones, which would otherwise make
   enormous signs. The noteheads set the size on most staffs. A staff space
   sets it on very dense staffs (0-5-7 and Avique, a line every semitone),
   where it gives LilyPond's own proportion, the bars a staff space apart.
   The rule gives 2.72 on the default staff, 3 on Kite, 1 on 0-5-7 and
   Avique, and 2 on the rest of the gallery. A number set by hand stays as
   it is when the noteheads or the staff change. The flat is scaled by the
   same factor as the sharp. The factor is the size ÷ the sharp's bar
   spacing (about 1.05 staff spaces; measure it from the outline in each
   optical size) ÷ the semitones per staff space. The columns are the
   scaled signs' widths apart. Validation: `null`, or a finite number
   greater than 0, with a warning outside 1–12 semitones. On the default
   staff the sharp comes out 7.77 semitones tall instead of 12.
3. **The panel.** Under "Sharps or flats", a Size row: "Automatic (2.72)",
   showing the size the rule gives, or a number in semitones that
   overrides it, with a way back to automatic. The Place row's hint stops
   mentioning the tonic and the half steps under sharps or flats (left over
   from session 51).
4. **The export.** Once the engine draws sized signs (otherwise the step is
   blocked): each sign mark carries its factor, `(semi column sharp
   0.6473)`. The factor is left out when it is 1, so an export from an
   engine without the field still parses. LY spec §5.6a (1.3.18), the
   architecture plan and the README are updated. The five export baselines
   stay byte-identical.
5. An engine round trip, for the default and Kite 4-369, middle and every
   line set, C, D and B♭ major, at the automatic size and one set by hand, and
   magnifications 1, 7/4 and 5/2: every sign's origin, its box and the ink
   are within 0.001 staff spaces of the preview's, and the spacing is
   within 0.005. Tests, and UAT screenshots at 1440 and 1280 px.
   *Engine work:* a sign mark's optional fourth element scales the glyph
   about its origin (engine session 35, engine 1.5.0, released in engine
   session 36).
6. **The magnification a config sets.** Engine session 35 also makes a
   plain score engrave at the exported `cnb:default-magnify`, where today
   only a staff that magnifies itself with `\magnifyStaff
   #cnb:default-magnify` does (found in session 51). Once it has landed, the
   round trips drop that prefix where the engine's handoff says they can,
   and LY spec §5.6a's paragraph on the magnification a score engraves with
   is rewritten to match.

### Session 53: Designing the key-signature editor

**Why.** A signature is set today in the panel's rows. It is either "the
key's notes", one shape per mark centred on its stack, or "sharps or
flats", Emmentaler's signs and nothing else. The operator wants an editor
for signatures (2026-11-11): the signature shown magnified, its marks
noteheads, sharps and flats or imported symbols, each of which can be resized
and moved, with rules for stacking and offsets. It starts from the notehead
signature, and for accidentals the arrangement is the cycle of fifths.

Clairnote shows the need (operator, 2026-11-11). A mark on a line or a
ledger is solid and one in a space hollow; a flat has a diagonal tail up and
a sharp a diagonal tail down. So a mark is one to three shapes. Session 50
tried one-sided tails and dropped them for two reasons
(`docs/sessions/session-050/notes.md`). The engine centres a mark's box on
its stack, so a one-sided symbol needed invisible balancing geometry, which
LilyPond printed as specks. And a steep tail ran into the next dot of a
whole-step stack.

1. Register.
2. A design only, no code: an amendment to
   `docs/planning/key-signature-designer-design.md`.
   - **One model for every signature,** in place of the two styles. A
     signature is four choices:
     - which notes get a mark: every note of the scale, or the altered notes
       only;
     - what each mark is drawn with;
     - how the marks are arranged;
     - their sizes and offsets.

     The notehead signature is the default, and the traditional signature is
     a starting point: altered notes only, Emmentaler's signs, the cycle of
     fifths, no gold stem. A config with either of today's styles loads and
     draws as it does now.
   - **Symbols.** A mark's symbol is a notehead (the notehead's own look or a
     chosen shape), Emmentaler's sharp or flat, or an imported SVG. It is
     chosen separately for naturals, flats and sharps, and imports are
     separate for flats and sharps. A mark is a base plus up to two added
     symbols, such as a tail, so one tail serves a solid dot and a hollow one.
     Each symbol has a reference point that sits on its pitch, such as a
     flat's bowl line, and says whether it takes ledger lines (a notehead
     does, a sign does not). An imported symbol has both set when it is
     imported.
   - **When a look applies.** Natural, flat or sharp; on a line or a ledger,
     or in a space; every second stack.
   - **Arrangement.** Today's stacking rules, or the cycle of fifths with one
     sign to a column. Traditional signatures zigzag (treble sharps F high, C
     lower, G high, then D, A, E, B) to stay within the staff, where session
     51's signs climb, each in the scale's octave above the tonic. The design
     gives a chromatic staff a zigzag rule, for example each sign within a
     window around its line set.
   - **The editor.** The signature magnified on a canvas, starting from the
     notehead panel's thumbnails, controls and SVG import. A drag moves or
     resizes a symbol, in semitones. An edit applies to its category, not to
     one mark in one key: dragging one flat moves every flat, and resizing a
     sharp sets session 52's size. A key picker, and small previews of other
     keys, show what an edit does across the 105 keys, where an offset that
     fits B♭ may collide in G♭.
   - **Placing a mark.** By its reference point plus an offset, rather than
     by centring its box, so no hidden geometry is needed.
   - **Tails.** How a tail clears the next dot of a stack.
   - **The rest.** The config, which panel rows the editor replaces, the
     preview, the mark table's format, and the engine's work: imported
     symbols as signs, placement by reference point and offset, and layered
     marks.
3. Mock-ups, made before the design goes for approval: the editor at 1440
   and 1280 px, with its key picker and its previews of other keys; the
   notehead signature, a traditional one with the zigzag, and Clairnote SN
   and DN with tails, each in sharp and flat keys at concert size. The
   operator reviews them.
4. A cross-provider consult before the operator approves the design. The
   design plans the sessions that build it, and the engine session they
   need. The operator decides whether they come before the 1.1.0 release.

*(Done in session 53: the amendment is §13 of
[`docs/planning/key-signature-designer-design.md`](../planning/key-signature-designer-design.md),
with mock-ups in
[`docs/planning/key-signature-editor-mockups/`](../planning/key-signature-editor-mockups/index.html)
and a consult with Sol and Argon in
[`docs/planning/key-signature-editor-consult.md`](../planning/key-signature-editor-consult.md).
The operator approved it on 2026-11-11 and put the sessions it plans, 54–56
below, before the UI-stable session (57) and the 1.1.0 release (58): "No
one is using this yet; so, no need to worry about release-related stuff.")*

### Session 54: One model for the key signature, on the canvas

**Why.** The approved key-signature editor design (session 53, design §13)
replaces the two styles with one model. It is built on the canvas first, and
the engine's work is planned.

1. Register.
2. The config of design §13.9 with its validation, and
   `CNBConfig.signatureStyleToModel`, called by `CNBConfigIO.mergeLoaded`
   before the defaults are merged. It converts a saved `style`: the
   accidentals style becomes the sharps or flats only, black signs and the
   cycle of fifths, climbing (§13.2).
3. In `CNBKeySignature.marks` and `render` (§13.3–§13.6):
   - the looks for naturals, a line or ledger and a space;
   - the signs as a look, black unless a look colours them;
   - added symbols, each `offset` and `added` replaced whole;
   - shapes' `reference` and `ledgers`;
   - placement by reference point plus offset;
   - the column step;
   - the sharps or flats only, with the cycle of fifths and both heights,
     the window shared by the key's family.
4. Tests in `cnb/tests/cnb-key-signature-tests.js` and
   `cnb/tests/cnb-config-tests.js`:
   - the window's zigzag on the default and Kite staffs, in sharp and flat
     keys, with the window raised;
   - a one-sided symbol placed by its reference point, and its ledgers;
   - every fixture and gallery file, and both of today's styles after
     conversion, drawing exactly as before.
5. Today's panel keeps working on the model, its Draw row setting the
   traditional starting point or the defaults, until session 56.
6. *Engine work:* insert into the engine's plan the session of design
   §13.10 and its release, 1.6.0: engine sessions 37 and 38. Session 37
   covers:
   - `(at dx . dy)` on every mark;
   - a colour on `sharp` and `flat`;
   - the `symbol` kind, solid or hollow, with no ledgers;
   - every ledger drawn before the marks.

### Session 55: The key signature's model reaches LilyPond

**Why.** The engine's contract is proved before the editor is built on it
(design §13.11, from the consult).

1. Register.
2. Once engine session 37 has landed and engine 1.6.0 is released (engine
   session 38; otherwise the step is blocked), the mark table carries
   (design §13.10), as engine 1.6.0 reads it:
   - the `at` placement;
   - signs' colours;
   - the `symbol` kind;
   - layered marks.

   LY spec 1.3.19 §5.6a, the architecture plan and the README are
   updated. The five export baselines stay byte-identical.
3. The Clairnote SN and DN gallery files take Clairnote's own signatures,
   their tails imported as filled shapes. Dots are solid on a line or ledger
   and hollow in a space (SN through the line and space looks, DN through
   its noteheads). Flats have a tail up and sharps a tail down, each an
   added symbol shallow enough to clear (design §13.7). They are checked at
   concert size on an engraved page, as session 50 checked them.
4. An engine round trip holds every symbol's placement, size and colour,
   every stack's ledgers and the ink to the preview's within 0.001 staff
   spaces. It covers:
   - the default, Kite 4-369 and both Clairnote files;
   - the traditional starting point on the bottom and every line set;
   - C, D and B♭ major;
   - an asymmetric head with a reference point;
   - offsets in x and y;
   - added symbols of other sizes;
   - a hollow base without ledgers;
   - a coloured and moved sign;
   - the Twinline pitch axis;
   - the seam between two line sets' copies.

   *Engine work:* engine sessions 37 and 38, planned in session 54.

### Session 56: The key-signature editor

**Why.** A signature designed on a magnified canvas, an edit moving a
whole category in every key (design §13.8).

1. Register.
2. The editor of design §13.8:
   - the magnified canvas, its height capped, with selection (a mark's
     spelling or the picked layer; the base or an added symbol), the drags,
     their snapping, one drag one step of undo, and the fields;
   - Edit and the look card, with the signs' thumbnails;
   - Import from SVG with its reference point and "Takes ledger lines";
   - the key picker, the mode's 15 keys previewed, and the list of keys
     whose marks touch;
   - the touch check over the 105 keys, by ink, as a warning (§13.7);
   - Start from.
3. The rows the editor replaces are removed: Draw, Looks, Size and the
   overlap note. A UAT driver covers each drag and choice; screenshots at
   1440 and 1280 px, judged against the mock-ups. *Engine work:* none.

### Session 57: The UI is stable

**Why.** The release waits for a stable UI (operator, 2026-11-06); the
declaration moved here in session 42.

1. Register.
2. The operator tries sessions 43–56 in the app. Rough edges found are
   fixed here, or planned as sessions before 58 if they are large.
3. The README's text and picture follow the UI as it now is. The full UAT
   runs.
4. The operator declares the UI stable, which is the condition for
   session 58. *(Amended during session 57: the operator's try-out found
   rough edges too large for it (`docs/uat-status.md`, session 57) and
   delayed the release: "This is too complicated as it stands. It needs to
   be more user friendly before a release." They are sessions 58–61 and
   the sessions 61 plans, and the declaration moves to the session before
   the release, numbered once session 61 has planned the build.)*

### Session 58: The repeated noteheads' overlap and the breve's tie

**Why.** The operator's try-out in session 57 (`docs/uat-status.md`,
items 2 and 3): the overlap of repeated heads is slightly too much with the
sample noteheads, may matter per shape, and its one control (Multinote
padding, in staff spaces) is out of sight in Advanced; and the breve's tie,
under all eight heads, looks a little odd.

1. Register.
2. Mock-ups first: the tie from the middle of the first semibreve group to
   the middle of the second, beside today's, and the heads at 1/3 overlap
   beside today's. The operator picks.
3. The overlap is set as a fraction of each head's width, beside repeat
   mode, for each shape if the mock-ups show it is needed; the tie as
   picked. Preview and engraving alike, with an engine round trip.
   *Engine work:* both (the engine builds the repeated stencil and its tie).

*(Amended during session 58, 2026-11-12: from the mock-ups in
`docs/planning/repeat-overlap-mockups/` (`shots/overlap.png`,
`shots/tie.png`) the operator picked the breve's tie from the middle of the
first semibreve group to the middle of the second, a default overlap of 1/3
of each head's own width, and one fraction for every shape, with no value
per shape. The engine work is engine session 39, "The repeated noteheads'
overlap and the breve's tie" (`cnb:multinote-overlap`, default `#f`, and
the tie between the groups' centres), in the engine repository's plan,
followed by its session 40, the 1.7.0 release. This session's round trip
waits for engine session 39 to land.)*

### Session 59: Clefs sized about an anchor

**Why.** The operator's try-out in session 57 (item 4): the clefs are too
big, as the sharps and flats were, and their height should be adjustable
without the clef leaving its pitch.

1. Register.
2. Each clef has an anchor point (the treble clef's curl, the point between
   the bass clef's dots, the alto and dozenal clefs' middle; an imported
   clef's picked by a click, as the key signature's reference point is) and
   the pitch it sits on. Resizing scales the clef about its anchor, so the
   anchor stays on its pitch. The default size follows the staff, as the
   signs' does.
3. Preview and engraving alike, with an engine round trip. *Engine work:*
   the dozenal clef's size; a glyph clef needs none.

*(Amended during session 59, 2026-11-13: from the mock-up in
`docs/planning/clef-size-mockups/` (`shots/clefs.png`) the operator picked
the automatic size, LilyPond's size with each staff space drawn as the
least of the noteheads' mean height, one staff space and 3 semitones (the
signs' rule; 68% of today's size on the default staff, unchanged on Kite
4-369's), and confirmed the four anchors as marked. The engine work is
engine session 41, "The dozenal clef sized about the middle line"
(`cnb:clef-size-semitones` scaling the dozenal numeral's offsets with its
height), in the engine repository's plan, followed by its session 42, the
1.8.0 release. This session's round trip waits for engine session 41 to
land.)*

### Session 60: Noteheads centred by their shape's reference point

**Why.** The operator's try-out in session 57 (item 1): some shapes are
better placed by their centre of mass than their vertical centre. The
consult ([`nudge-staff-lines-consult.md`](../planning/nudge-staff-lines-consult.md))
put it on the shape.

1. Register.
2. A shape's reference point (`shapes[name].reference`), which the key
   signature already reads, is the point a notehead puts on its pitch too;
   it can be picked when a shape is imported and changed after. Staff lines
   and ledgers stay at the pitch; the stem follows the drawn head.
3. Exported as a vertically translated shape variant, as sized variants
   are, the key signature not applying it twice; stems, dots and repeated
   heads with an asymmetric shape checked by an engine round trip.
   *Engine work:* none.

### Session 61: Designing the step-by-step Configurator

**Why.** The operator's try-out in session 57 (item 5): the key-signature
designer is too complicated, and the Configurator should read as a
sequence of steps.

1. Register.
2. A design document only, no code, from the operator's outline in
   `docs/uat-status.md` (session 57): the steps Notehead height, Staff,
   Pitch, Ledger lines, Noteheads, Key signature symbol type (noteheads,
   accidentals or custom marks), Custom key signature symbols (21 spelled
   notes, multi-select, imported symbols, six for Clairnote; only when
   needed), Key signature designer (stacking, column spacing, the gold
   stem), Key signature preview (every key and mode), Clef symbol import and
   sizing, Clef semitone/staff assignment; without the whole-staff canvas in
   the key-signature steps. It considers grouping the navigation panel (as
   `darndestdabbler/uat-checklist-editor` does) and numbering the steps or
   enabling them in order.
3. **The tutorial notation** (operator, 2026-11-13). One notation of the
   project's own, built from the default config to an exported `.ly`: a
   3-5-7-9 staff with ledgers at B and C♯ in the gap; diamond noteheads
   about 1.5 times as wide as tall, drawn by the reader in Inkscape with
   the toolkit; C♯, D♯, F♯, G♯ and A♯ red; minims as repeated heads first,
   then switched to hollows; a key signature of the same noteheads in
   Clairnote's stacks, credited; the operator's own C clef
   (`D:\sample-c-clef.svg`, to be checked in, its leftover font style
   removed), its anchor at its left middle, on middle C. An optional
   section draws a diamond twice as wide as tall and makes it the key
   signature's symbol, which exercises the custom symbols step.
4. **The walk-through.** A Playwright script that builds that notation, one
   stage per step, saving a screenshot at each; it is the stepped UI's
   golden-path UAT. It imports the finished SVGs, checked in as fixtures
   and made by following the tutorial. The steps come from one registry
   that the navigation, the walk-through and the tutorial read, so a
   renamed or reordered step fails a test.
5. **The tutorial.** In `docs/playbook/` and on the site, one section per
   step in the registry's order and words, illustrated by the
   walk-through's screenshots, with the fixtures as downloads. Its
   notehead-drawing chapter recommends starting from flat ovals for the
   head and the hollow (a rounded rectangle also serves for the hollow),
   grouping, rotating and ungrouping them, and says where the reference
   point (session 60) goes. The design says which session writes it.
6. **Importing a hand-drawn SVG.** The importer applies a path's ancestor
   transforms (a layer's or a group's), which it does not read today
   (`cnb/ui/svg-importer.js`), so a file straight from Inkscape, the
   operator's clef among them, imports where it was drawn. The design says
   which build session carries it.
7. **AI-assisted designing.** The step boundaries are drawn so each step
   edits one component of the config, the unit a schema describes and a
   partial import replaces. The design specifies the schemas, partial
   import at a step, a prompt per step in the AI-assisted workflow guide
   (`docs/playbook/ai-assisted-workflow.md`), and command-line validate,
   export and render-to-image for an agent working in the repository. It
   is built at 1.2.0 ("Published schemas and partial configs", below)
   unless the operator moves it.
8. Mock-ups, and a cross-provider consult, before the operator approves it;
   it plans the sessions that build it.

*(Done in session 61: the design is
[`docs/planning/step-by-step-configurator-design.md`](../planning/step-by-step-configurator-design.md),
with mock-ups in
[`docs/planning/step-by-step-mockups/`](../planning/step-by-step-mockups/index.html)
and a consult with Sol and Argon in
[`docs/planning/step-by-step-configurator-consult.md`](../planning/step-by-step-configurator-consult.md).
The operator approved it on 2026-11-13 (design §14): short labels under
static group headings, numbered steps with Next and Back and no enforced
order; the importer's transforms and path commands in session 62; the
diamonds drawn by the operator in session 67; the tutorial in session 68;
AI-assisted designing at 1.2.0; sessions 62–69 below before the 1.1.0
release, then session 70, now session 74 after the fixes planned in
session 69.)*

### Session 62: Importing a hand-drawn SVG

**Why.** A file straight from Inkscape does not import where it was drawn:
the importer reads no group's or layer's transform, and the export skips
relative and arc path commands. The operator's C clef has both (design
§8).

1. Register.
2. `cnb/ui/svg-importer.js` normalises each imported path to absolute M,
   L, C and Z with the transforms of the path and every ancestor applied
   (every transform kind, skew included), arcs within 0.01 stored units,
   basic shapes converted, the hollow, stem rects and reference point
   transformed with the head, and text, stroke-only paths, `use`, images,
   nested `svg`, clipping, masks and filters refused by name. A path
   already absolute and untransformed, as toolkit output is, is stored as
   it is.
3. The operator's clef (`D:\sample-c-clef.svg`) checked in as
   `docs/playbook/tutorial/downloads/c-clef.svg`, its leftover style
   properties removed, and imported in `uat-clef-editor.mjs`, engraved
   where the canvas draws it. The five export baselines unchanged.

### Session 63: The steps and the navigation

**Why.** The Configurator reads as a sequence of steps (design §1, §2, §4).

1. Register.
2. The step registry, `cnb/ui/steps.js`: twelve steps, their groups,
   labels, titles, components and availability, `next` and `back`, with
   `cnb/tests/cnb-steps-tests.js`.
3. The sidebar built from it (static group headings, numbers, short
   labels), a sticky Next/Back bar, steps greyed by availability with
   their reasons, the key-signature and clef panels shown as their steps,
   the whole-staff canvas hidden in steps 6–9, and the key definitions
   moved to Advanced.
4. "Hollow minims" beside the canvas's longer-durations choice, adding or
   removing one ordinary rule (design §5.1).
5. The drivers whose sections moved updated to the steps, opened by
   keyboard and at 1280 px.

### Session 64: The key signature's spelled looks

**Why.** Custom marks are chosen per spelled note, and their columns can
be tightened (design §3.5).

1. Register.
2. `keys.keySignature.looks.spelled` (the 21 spelled notes, laid over the
   line and space looks and under `alternate`), `columnGap`, and the
   built-in parallelogram, through `CNBConfig`, `CNBKeySignature.marks`
   and the mark table.
3. The Clairnote SN and DN gallery files redrawn with the six symbols,
   their mark tables byte for byte as before; the five export baselines
   unchanged; an engine round trip of a spelled look and a negative gap.
   *Engine work:* none.

### Session 65: Key-signature steps 6 and 7

**Why.** The key signature's kind of mark, and custom symbols on the 21
spelled notes (design §3.1–§3.3).

1. Register.
2. Step 6: Show a key signature, and the starting points Noteheads,
   Accidentals and Custom marks over the 21 spelled notes; a card
   highlighted only when the signature is exactly that starting point.
3. Step 7, available for any other signature: the 21 spelled notes
   selected by click, Shift or Ctrl and keyboard, the Select row, and the
   look card on the selection with mixed fields; an imported symbol added
   to the shapes by name.
4. `uat-key-signature.mjs` rewritten to the steps, building Clairnote SN's
   signature from its six symbols; undo after each starting point and
   import.

### Session 66: Key-signature steps 8 and 9

**Why.** The designer and the preview of every key (design §3.4).

1. Register.
2. Step 8: notes, stacks (the column gap by field and by dragging the
   second column, one step of undo), the gold stem and the place.
3. Step 9: the 7 modes' 15 keys each, with the touch check, a key opening
   in step 8.

### Session 67: The walk-through

**Why.** The tutorial notation built step by step is the stepped UI's
golden-path UAT (design §5, §6).

1. Register.
2. A draft of the tutorial's drawing chapter; the operator draws the
   diamonds (2 × 3 semitones, and the optional 2 × 4) in Inkscape with the
   toolkit, checked in as the tutorial's downloads.
3. `cnb/uat/uat-tutorial.mjs`: one stage per step, its stages written by
   hand and held to the registry; `tutorial.json`, `tutorial.ly` and
   `tutorial-custom.ly` checked in and compared; screenshots into
   `docs/playbook/tutorial/shots/` on request. An engine render of
   `tutorial.ly`.

### Session 68: The tutorial

**Why.** One notation built from start to finish, for a designer to follow
(design §7).

1. Register.
2. `docs/playbook/tutorial/index.html`: before you start, drawing the
   notehead, one section per step in the registry's order and words with
   the walk-through's screenshots, the optional custom symbol, and
   engraving it; held to the registry by `cnb-steps-tests.js`.
3. `cnb/site/assemble-site.mjs` copies it to `/tutorial/`; the app's
   header, the README and the playbook link to it; `uat-site.mjs` checks
   it on the site and opened from the repository.

### Session 69: The UI is stable

**Why.** The release waits for a stable UI (operator, 2026-11-06; moved
here in session 61).

1. Register.
2. The operator tries sessions 58–68 in the app and the tutorial. Rough
   edges found are fixed here, or planned as sessions before 70 if they
   are large.
3. The README's text and picture follow the UI as it now is. The full UAT
   runs.
4. The operator declares the UI stable, which is the condition for
   session 70.

*(Session 69: the operator's try-out found seven rough edges
([`docs/uat-status.md`](../uat-status.md), session 69). The operator chose
to fix them in sessions of their own and then try the UI again
(2026-11-14), so they are planned as sessions 70–73 below, and the release
moves to session 74. The UI is not yet declared stable.)*

### Session 70: Ledgers by one rule

**Why.** The operator's try-out (session 69, rough edges 2–5): automatic
ledgers stop at C, the default ledgers stay when the staff changes, and a
designer's own ledger rules draw a ledger across the staff and differ by
octave (in the key-signature designer too). The operator chose the rule
(2026-11-14, `docs/planning/ledger-rule-consult.md`).

1. Register.
2. `cnb/src/cnb-ledger-set.js`, linear and on a pitch axis: a ledger
   answers a note only when no staff line lies between them, the note
   included, and a line lies beyond it; automatic ledgers by rule A (the
   note strictly nearer the ledger than any staff line, a tie taking both
   sides); no octave-region gate, for automatic and own rules alike; the
   ledger spots built an octave beyond the drawn range. Tests in
   `cnb-ledger-set-tests.js`. The export writes the preview's ledgers
   (LY spec §5.7), so its format does not change; the architecture plan's
   and `CLAUDE.md`'s "octave-aware" wording, the gallery and fixture export
   pins, and the tutorial's downloads follow.
3. `cnb/ui/staff-rule-editor.js`: a staff pattern change switches the
   ledgers to Automatic while they are still the default notation's own
   rules (or already Automatic); a designer's or a gallery file's rules
   stay, and the hint under My own rules says so. Tests in
   `cnb-staff-rule-editor-tests.js`.
4. The tutorial's step 2 chooses 3–5–7–9 rather than building it by hand;
   `cnb/uat/uat-tutorial.mjs` clicks the pattern, and its shots
   (`02-staff.png` and any whose ledgers change) are recaptured.

### Session 71: Back, Forward and work kept

**Why.** The operator pressed the browser's Back button and lost the
notation; and a key opened from the key preview has no clear way back to
it (session 69, rough edges 6 and 7).

1. Register.
2. Each step opened is an entry in the browser's history (the step after
   `#` in the address), so Back and Forward move between steps, and a page
   opened at an address with a step opens it.
3. The notation in progress is kept in the browser (`localStorage`, every
   access guarded, as the canvas size is) after each change, with its
   step, and a page opened again restores it; New starts afresh. Leaving
   the page with changes not saved to a file asks first
   (`beforeunload`).
4. Step 8 opened from a key in step 9 shows "Back to every key" above the
   canvas. The UAT covers Back, Forward, a reload and the link.

### Session 72: A repeated minim's stem on its notehead

**Why.** In repeat mode a minim's stem is placed at the anchor's share of
the whole group of heads, so with the tutorial's diamonds it stops in the
notch between two heads, in the air (session 69, rough edge 1). The engine
places the stem the same way (`cnb:stem-attachment` in its `cnb/stems.ly`),
so it changes too, in engine session 43 (released as engine 1.9.0, engine
session 44), after this session decides the rule; session 73 runs the
engine round trip once that release is out, as sessions 58 and 59 did.

1. Register.
2. The rule, from the operator's study of stem placements: a repeated
   minim's stem attaches to one head of its group as a single head's stem
   does, the last head when the stem is up and the first when it is down.
   Where a centred stem goes (the same rule, or a side chosen once) is
   decided with mock-ups, the tutorial's diamonds, Kite 4-369 and the
   default notehead among them, before it is built.
3. `CNBStem.geometry` draws the rule in the preview, and the export writes
   what the engine needs to engrave it: the setting engine session 43 adds,
   in repeat mode (LY spec §4.4c amended; the five export baselines change
   only where they are in repeat mode). The engine session's brief, the
   rule and the figures it is to measure, is written for it in
   `docs/planning/`.

*(Amended during session 72, 2026-11-15: engine session 43 ran first, from
the operator's decision of 2026-11-14, and engine 1.9.0 is released with
`cnb:multinote-stem-on-head`, a boolean. From the mock-up in
`docs/planning/repeat-minim-stem-mockups/` (`shots/stems.png`) the operator
confirmed that a centred stem follows the same rule, on the chosen head's
centre, with no side chosen once, so this session's export writes
`#(set! cnb:multinote-stem-on-head #t)` in repeat mode. They also chose
that the stem attaches at the same place on a notehead however the minim is
drawn, so the Kite 4-369 fixture's minim stem points, 0.73 semitones off
centre for the old placement across the group, become its centred crotchet
points (`kite-up.svg`, `kite-down.svg`, the fixture config and its export
baseline).)*

### Session 73: The UI is stable, a second try

**Why.** The release waits for a stable UI; the operator tries it again
once sessions 70–72 are in, and engine 1.9.0 is released (2026-11-14).

1. Register.
2. The engine round trip for session 72's stems, against engine 1.9.0:
   every card's stem, crotchet and minim, up and down, in repeat mode,
   within 0.001 staff spaces of the preview for the default, Kite 4-369
   and the tutorial's diamonds.
3. The operator tries sessions 70–72 and anything left from session 69's
   try-out. Rough edges found are fixed here, or planned as sessions before
   74 if they are large.
4. The README's text and picture follow the UI as it now is. The full UAT
   runs.
5. The operator declares the UI stable, which is the condition for
   session 74.

*(Session 73, 2026-11-16: the operator found the notehead panel changing
every duration while the canvas showed one, and asked for a simpler model of
the noteheads, conventional or custom, and for a custom notehead, duration
shown by hollows or by repeated heads
([`docs/uat-status.md`](../uat-status.md), session 73). It is a redesign of
the Noteheads step, planned as sessions 74–77 below, and the release moves
to session 78. The UI is not yet declared stable.)*

### Session 74: Designing how noteheads show duration

**Why.** The operator's try-out (session 73, rough edge 1): the notehead
panel edits one look a pitch class for every duration, the duration buttons
above the canvas only choose the rows drawn, and with one duration shown a
designer expects to edit that one. The operator's model (2026-11-16), with
very few options:

- **A. Conventional noteheads**: the conventional crotchet, minim, semibreve
  and breve; only the colour varies by pitch; the designer sets the
  notehead's height.
- **B. A custom notehead**, its shape, colour and fill varying by pitch, and
  duration shown either way:
  - **i. Hollows**, crotchets always solid: a minim one hollow head with a
    stem, a semibreve one hollow head without, a breve a double notehead or
    two tied semibreves, as the designer chooses.
  - **ii. Repeated heads**: the pitch alone gives the notehead, the same for
    every duration; a minim two heads with a stem, a semibreve four without,
    a breve two tied groups of four (today's repeat mode).

1. Register.
2. A design document in `docs/planning/` with mock-ups the operator looks
   at before approving it: the Noteheads step opening with the choice of
   design, and for B the way duration shows; what the notehead panel offers
   under each (no Fill under A and B.i; the colour alone, and the height,
   under A); what becomes of the duration buttons, the Shape or Repeat
   choice and the Hollow minims tick above the canvas; where the
   conventional noteheads come from (the operator will draw them in SVG if
   the app needs them); how the choice is stored and exported (today's
   `durations.representationMode` and rules where they suffice); and how a
   saved notation that fits none of the three opens (several gallery files
   vary fill by pitch with hollow minims), as the key signature's starting
   points show "your own symbols".
3. The engine session's brief for B.i's breve, in `docs/planning/`: in shape
   mode, a breve drawn as a double notehead or as two tied semibreves, the
   designer's choice, and the figures the engine is to measure, as session
   72's brief did. The engine session runs after this one, released as an
   engine minor version.

*(Done in session 74, 2026-11-17: the design,
[`docs/planning/notehead-duration-design.md`](../planning/notehead-duration-design.md),
approved by the operator that day after looking at the mock-ups,
[`docs/planning/notehead-duration-mockups/`](../planning/notehead-duration-mockups/);
the engine's brief,
[`docs/planning/shape-mode-breve-brief.md`](../planning/shape-mode-breve-brief.md),
for `cnb:breve-style` (`'single`, `'double`, `'tied`) in engine 1.10.0. The
operator's decisions (design §10): the conventional noteheads are the
operator's SVGs drawn from Emmentaler (`crotchet-and-minim.svg`,
`semibreve.svg`, `breve-with-bars-01.svg`, single bars), built in; two tied
semibreves first; Show one duration, crotchets first; New starts from
conventional noteheads; the gallery files stay as their own noteheads.
Labelled breve bars in the toolkit are a follow-up, under "After 1.1.0".)*

### Session 75: The notehead design, built

**Why.** Session 74's design, approved.

1. Register.
2. The operator's three conventional SVGs checked in under
   `cnb/assets/shapes/conventional/` and built in
   (`cnb/ui/builtin-shapes.js`), the breve's head with its labelled bars
   joined to it; `designOf` and `withDesign`
   (`cnb/ui/notehead-inference.js`); `durations.breveStyle` validated, and
   drawn as one head until session 76 (design §5, §6, §8).
3. The Noteheads step's two cards and their choices, the notehead panel's
   rows by design, the Show choice; the Shape or Repeat choice and the
   Hollow minims tick removed; New and the first open starting from
   conventional noteheads; with each module's tests, the UAT and the
   tutorial (its step 5, its notation made B.i, its downloads and shots)
   following.
4. Every editor that keeps a copy of the notehead rules is re-seeded after
   any change to them (session 73, rough edge 2: the pitch-axis editor is
   not re-seeded after the Hollow minims tick).

### Session 76: B.i's breve reaches LilyPond

**Why.** Session 74's brief, once the engine release that engraves it is
out.

1. Register.
2. The preview draws B.i's breve as a double notehead or two tied
   semibreves, as `durations.breveStyle` says, and the export writes
   `cnb:breve-style` (with `cnb:multinote-overlap` for the double notehead)
   in shape mode (LY spec 1.3.24, §4.1d). An engine round trip, against
   engine 1.10.0, holds every card's breve, its heads, width, height and
   tie, to the preview within 0.001 staff spaces, on the default notehead
   and the tutorial's diamond, at overlaps 1/3 and 0.25.

### Session 77: The UI is stable, a third try

**Why.** The release waits for a stable UI.

1. Register.
2. The operator tries sessions 74–76 in the app and the tutorial. Rough
   edges found are fixed here, or planned as sessions before 78 if they
   are large.
3. The README's text and picture follow the UI as it now is. The full UAT
   runs.
4. The operator declares the UI stable, which is the condition for
   session 78.

*(Session 77, 2026-11-18: the operator tried sessions 74–76 and found the
choices that switch (the way duration shows, the breve) unclear about which
is on, and the Noteheads step's Rules list not needed; both are fixed here.
They asked for the Clef steps to be reworked, as simpler, with a larger
preview that shows what each choice does, and for dropdowns where a row of
buttons or radio buttons is busy, the key-signature designer's Stacks first
([`docs/uat-status.md`](../uat-status.md), session 77). It is planned as
sessions 78 and 79 below, the UI's fourth try is session 80, and the release
moves to session 81. The UI is not yet declared stable.)*

### Session 78: Designing the Clef steps, and dropdowns

**Why.** The operator's try-out (session 77): the Clef steps are more
complicated than they need to be. "Choose a clef" offers the built-in clefs
as buttons and "Clefs" lists them again with the imported ones; the preview
sits above the options rather than beside them; nothing on the canvas marks
the clef's anchor, and the highlighted bar at its bottom edge (the resize
handle) reads as one. And the page uses rows of buttons and radio buttons
where a dropdown would be more economical, the key-signature designer most
of all.

1. Register.
2. A design document in `docs/planning/` with mock-ups the operator looks
   at before approving it, for the Clef steps (10 and 11):
   - **one list** of clefs, built-in and imported, with Import, in place of
     "Choose a clef" and "Clefs";
   - **the options on the left and the preview on the right**, larger than
     today's, with the pitch names to the left of the staff as the canvas
     draws them, and changing as each option changes: the anchor marked,
     and the clef moved and resized live;
   - the options in order: **a.** the clef, chosen or imported; **b.** its
     anchor, top, middle, bottom or a point picked on the glyph; **c.**
     where the anchor sits on the staff, one of the pitches or a semitone of
     the designer's own, also by dragging; **d.** the space after the clef
     (none is needed before it: the engine pads the right only, and the
     preview follows);
   - what the two steps become, and what the export writes for each choice
     (LY spec §5.5, §5.5a), unchanged where it can be.
3. In the same document, the page's rows of buttons and radio buttons that
   would be more economical as dropdowns, each with its mock-up: the
   key-signature designer's Stacks first (operator), then its other rows,
   and the other steps' choices. A choice whose options are pictures, or a
   one-at-a-time choice the designer flips while watching the canvas, may
   stay as buttons; the document says which and why.

*(Done in session 78, 2026-11-18: the design,
[`docs/planning/clef-steps-design.md`](../planning/clef-steps-design.md),
approved by the operator that day after looking at the mock-ups,
[`docs/planning/clef-steps-mockups/`](../planning/clef-steps-mockups/).
The operator's decisions (design §5): the Clef steps stay two, 10 (the
clef, its anchor, its height) and 11 (where it sits); no setting for the
space after the clef, since an engine measurement showed the engraved clef
0.75 staff spaces after the staff's start and its gutter moving nothing
after it; the export unchanged.)*

### Session 79: The Clef steps and the dropdowns, built

**Why.** Session 78's design, approved.

1. Register.
2. The Clef steps as designed, with each module's tests, the UAT, the
   tutorial (its clef steps, shots and downloads) and the LY spec's §5.5
   *Gutter* note following. The export is unchanged; an engine round trip
   holds the preview's clef, 0.75 staff spaces after the staff's start, and
   the key signature after it to the engraving (design §4).
3. The dropdowns as designed, with their tests and the UAT following.

### Session 80: The UI is stable, a fourth try

**Why.** The release waits for a stable UI.

1. Register.
2. The operator tries sessions 78–79 in the app and the tutorial. Rough
   edges found are fixed here, or planned as sessions before 81 if they
   are large.
3. The README's text and picture follow the UI as it now is. The full UAT
   runs.
4. The operator declares the UI stable, which is the condition for
   session 81.

*(Session 80, 2026-11-19: the operator declared the UI stable. The release
session refused to start, since `version.json` said 1.0.2: a release never
bumps the version, an ordinary session does. The changelog and the version
became session 81, as 1.0.1's did in session 13, and the release moved to
session 82.)*

### Session 81: The changelog and version 1.1.0

**Why.** A release publishes the version on the trunk; it does not set it.

1. Register.
2. Take over the withdrawn 1.0.2 `CHANGELOG.md` entry and `version.json`,
   renamed to 1.1.0, and add the notehead-first editor, the clef and
   key-signature export, and sessions 36 onward, to the entry.

### Session 82: Release 1.1.0 (release: 1.1.0)

**Why.** The first release since the UI work, and the site's first deploy.

1. Register.
2. The tag deploys the site. Confirm it is up and that the README and the
   `file://` notice link work.

### Session 83: Investigating Oval-4-3579, and 45deg-369 renamed Oval-4-369

**A placeholder**, planned 2026-11-23 at the operator's request; its steps
are made exact before it starts. Release version proposed: with 1.2.0, a
minor version, since it adds a reference notation and renames a fixture and
breaks no config. The trainer (`chromatic-notation-trainer`, its session
24) copies these fixtures from a Configurator ref and waits for this.

**Why.** The operator drew a third sample notation, **Oval-4-3579**:
4-semitone ovals, solid and hollow by turns up the chromatic scale, on a
staff with lines at 3, 5, 7 and 9 semitones. The mockup,
`C:\Users\denmi\OneDrive\Documents\Music\LilyPond\Oval-4-3579-Notation.svg`
(a LilyPond engraving), shows one chromatic octave three times, the ovals
turned 45, 60 and 90 degrees. 45deg-369 is renamed **Oval-4-369**, so that
the reference notations are named alike, by head, height and staff, as
Kite 4-369 is; 45 degrees is then documented as a rotation at which its
ovals look reasonable, not as the notation's name. *(Step 2 found the
mockup's heads to be 3 semitones tall. The operator confirmed that this was
intended, so the notation is Oval-3-3579, and step 4 is amended to match.)*

What is to be written down, for ovals and for any notehead shape:

- **Proportions are a trade.** A wider head is easier to see when the
  music is drawn small, and takes more room along the staff.
- **Rotation changes the proportions of a head held to a fixed height.** A
  shape that is not a circle, turned, has a different height and width at
  each angle. The Configurator fixes the height in semitones
  (`heightSemis`), so the same oval turned steeper is scaled down and
  comes out narrower: the mockup's heads at 90 degrees are much narrower
  than at 45. For an ellipse with half-axes *a* and *b* turned by θ, the
  height is 2√(a²sin²θ + b²cos²θ) and the width 2√(a²cos²θ + b²sin²θ).
- **A rotation control, perhaps.** For ovals above all, a designer may want
  to turn a shape in the Configurator and look for the rotation that
  balances the two, rather than redraw the SVG at each angle. Whether to
  build it is this session's question, not its work.
- **Stacking.** There is theory on the proportions and the rotation of an
  oval notehead that let heads stack well, in chords and on neighbouring
  pitches. The session finds it and says what it gives for a 4-semitone
  head on these two staves.

1. Register.
2. An investigation document in `docs/planning/`, with the operator's
   mockup checked in beside it and engravings or previews the operator
   looks at: the oval's proportions and rotation for Oval-4-3579 (45, 60,
   90 degrees and what the stacking theory suggests), judged for
   legibility drawn small against room on the staff; the four points
   above, written for a designer; whether the Configurator and the engine
   draw the 3-5-7-9 staff, its ledgers and the mockup's clef as they are;
   whether a rotation control is worth building, and where it would sit
   (the notehead panel, the export) if so. The operator's decisions are
   recorded in it, and what is to be built becomes numbered sessions after
   this one.
3. The rename: `45deg-369` becomes `Oval-4-369` in the fixtures
   (`cnb/fixtures/`, the config's name, label, footnote and description,
   the export baseline, the round-trip score), the tests and the UAT that
   name them, the README, the LY spec and the `CHANGELOG.md` entry for the
   next version. Whether the shape's own name, `ellipse-45deg`, and
   `45deg.svg` change is decided in step 2; a saved config that names the
   shape still opens. The README and the tutorial say that the ovals look
   reasonable at 45 degrees, and say why the angle matters.
4. If step 2 settles the rotation, the sample notation as a checked-in,
   test-gated fixture as Kite 4-369 and Oval-4-369 are (the SVG, the config,
   the export baseline and the engine round trip); otherwise that is the
   first of the sessions step 2 plans. *(Amended 2026-11-29, by the
   operator's decision in step 2: the fixture is **Oval-3-3579**,
   `cnb/fixtures/oval-3-3579*`, not Oval-4-3579. The operator confirmed
   that the mockup's heads are 3 semitones tall, as intended, and that its
   file "should have been labelled Oval-3-3579". The session keeps its
   registered title, and the investigation keeps the mockup's name. The
   operator chose this amendment of the plan's text on 2026-11-29, when the
   fixture's name was questioned in review.)*

*(Session 83, 2026-11-29: the operator's decisions are recorded in
`docs/planning/oval-4-3579-investigation.md`. The mockup's heads are 3
semitones tall, as intended, so the notation is **Oval-3-3579**. Its pitch sits
2/3 of the way up the head, which the shape's reference point (session 60)
already does. Its oval is turned 45°, axes 1.42 : 1. Its ledgers are as drawn
(C takes B's ledger, C♯ its own), which the Staff step's own ledger rules
already allow, so the Automatic ledgers are unchanged. The rotation is
settled, so step 4 is done in this session, as Oval-3-3579. `ellipse-45deg`
and `45deg.svg` keep their names. A rotation control is to be built: session
84.)*

### Session 84: Ovals at five angles among the built-in noteheads

**Why.** A designer looking for the balance between legibility drawn small
and room on the staff chooses an oval's angle: held to its height, a turned
oval changes its width and its stacking (session 83's investigation, §2.2,
§2.4). The investigation's §5 proposed a *Turn* control, and the operator
first chose to build it. The operator set it aside the same day
(2026-11-29): a turned copy has to guess where each stem anchor goes, and a
stem on the head's side and one through its middle need different answers.
Instead the notehead panel offers the oval drawn at 20, 25, 30, 45 and 60
degrees, each with its stems through the middle and with its stems on its
sides, placed in its SVG. The unturned oval's proportions are fixed, and so
is the turned oval's height, at the target height in semitones (operator,
2026-11-29). Release version proposed: with 1.2.0, a minor version, since
it adds built-in shapes and breaks no config.

1. Register.
2. A mock-up sheet in `docs/planning/oval-angles-mockups/`: the ten ovals
   on the 4-8, 3-6-9 and 3-5-7-9 staffs, solid and hollow, crotchet and
   minim, stems up and down, at 3 and at 4 semitones tall. The operator
   confirms them before they are built in.
3. One oval, axes 1.42 : 1, its hole as `ellipse-45deg`'s, turned 20, 25,
   30, 45 and 60 degrees and each drawn 4 semitones tall, as SVGs in
   `cnb/assets/shapes/ovals/`:
   - `ellipse-20deg`, `ellipse-25deg`, `ellipse-30deg` and `ellipse-60deg`,
     stems through the middle as `ellipse-45deg`, which is unchanged;
   - `ellipse-20deg-side`, `ellipse-25deg-side`, `ellipse-30deg-side`,
     `ellipse-45deg-side` and `ellipse-60deg-side`, the up stem's right edge
     on the head's right side and the down stem's left edge on its left,
     where the outline is widest, placed for a staff of 3 semitones per
     staff space. On another staff or at another height the stem's edge is
     off the side by at most about 0.07 semitones, as the default
     notehead's is.

   All are built in and offered among the noteheads. A rule's height
   resizes each as it does any shape. Tests hold each shape's angle, its
   height, its width ÷ height against the investigation's §2.2, and its
   stems in an engine round trip against the preview, the side stems' edges
   on the head's sides on the 3-6-9 staff.
4. The tutorial and the README say what the angle does to a head's width
   and stacking, after the investigation's §2, and that another angle is
   drawn in Inkscape and imported.
5. The operator's two reference drawings, `D:\45DegNoteheads.svg` and
   `D:\60DegNoteheads.svg` (added 2026-11-29), are checked in beside the
   mockup in `docs/planning/oval-4-3579-mockups/`. Each shows "3 - 48, 2/3
   pitch point" and "4 - 369, 1/2 pitch point", at 45 and at 60 degrees. A
   line in the investigation says what they show: a head an odd number of
   semitones tall takes its pitch 2/3 of the way up, and an even one in its
   middle. A note there says its decision 4, to build a rotation control,
   was reversed in this session, and why.

**Non-goals.** No control that turns a shape in the Configurator. No change
to the export or the engine.

### Session 85: Oval-3-48, a fourth reference notation

**Why.** The operator's reference drawings (session 84, step 5) show
3-semitone ovals on the 4-8 staff, the pitch 2/3 of the way up the head, as
Oval-3-3579 has it. The operator asked for it as another reference notation
(2026-11-29). Release version proposed: with 1.2.0, a minor version, since
it adds a reference notation and breaks no config.

1. Register.
2. The operator confirms from the drawings:
   - the angle, 45° or 60°;
   - the ledgers on the 4-8 staff, as drawn or the Automatic ones;
   - solid and hollow by turns, and the clef.
3. Oval-3-48 as a checked-in, test-gated fixture as Oval-3-3579 is (the
   SVG, the config with the pitch point as the shape's reference point, the
   export baseline and the engine round trip), with the README and the
   1.2.0 `CHANGELOG.md` entry following.

### Session 86: The README, with its place among the four projects

**Why.** The README describes the Configurator as the middle of a
three-tool pipeline, and says nothing of the purpose the tools share or of
the fourth project, the Chromatic Notation Trainer. The operator asked for
a review that adds what is missing (2026-12-03): the context that the
Configurator is one of four projects meant to make custom chromatic
notations easier to create and to help people learn them, and a current
screenshot. The operator's screenshot, `D:\chromatic-notation-configurator.png`,
is byte for byte `docs/images/configurator.png` (session 80), taken before
session 84 added More ovals to the Shape row. Release version proposed:
with 1.2.0, since it changes documentation only.

1. Register.
2. A section near the top, in place of *Three-Tool Pipeline*: why the
   projects exist (conventional notation is built around the diatonic
   scale, and a casual player stalls once a key leaves C; people have
   proposed chromatic notations for a long time, and the Music Notation
   Project collects them), and the four projects, each with what it does
   and its repository:
   - the [Inkscape Music Glyph Toolkit](https://github.com/darndestdabbler/inkscape-music-glyph-toolkit):
     draw a notehead and mark its stems, and it writes the LilyPond path
     code and the false hollows;
   - the Configurator: the notation as one configuration (noteheads, staff,
     ledgers, colours, clef, key signature), exported for LilyPond;
   - the [LilyPond Chromatic Notation Base](https://github.com/darndestdabbler/lilypond-chromatic-notation-base):
     renders any LilyPond score in the notation a configuration describes;
   - the [Chromatic Notation Trainer](https://github.com/darndestdabbler/chromatic-notation-trainer),
     a work in progress: reads the same configuration and drills a student
     a bar or two at a time, above a piano keyboard or a mandolin fretboard.

   The pipeline diagram stays, with the Trainer beside the engine as a
   second reader of the configuration. The operator's blog-post draft,
   `D:\the-notion-of-a-new-notation.md`, is the source for the purpose and
   the four descriptions. The README states facts and links to the post
   only if it is published by then. It has no confession and no sales
   pitch. The Trainer's own README is the reference for what the Trainer
   does today.
3. A review of the rest of the README against the Configurator as it is
   after session 85: what it does, Getting Started, the walkthrough, the
   reference notations, Known limitations, Architecture, Project Structure
   and Current Status. Each section is made accurate, and gains detail only
   where a newcomer would need it (for example, what a chromatic staff is
   and what an octave-chord card shows, before the steps). Each stale claim
   found is listed in the session's notes.
4. The screenshot is retaken through the UAT's server and Chromium, at the
   same view as the current one (Kite 4-369 at step 5, C♯, F and A
   selected), if the UI it shows has changed since session 80. The alt text
   says what it shows. Otherwise the current one stays, and the notes say
   why.
5. A link check: every relative link and anchor in the README resolves.

**Non-goals.** No change to the code, the export or the other projects'
READMEs.

### Session 87: The changelog and version 1.2.0

**Why.** The Chromatic Notation Trainer's packs builder (its session 70)
builds its notation packs from the Configurator release that carries the
four reference notations, and waits for it (operator, 2026-12-06). They
are on the trunk since sessions 83–85, with the ovals of session 84 and the
README of session 86, under a changelog entry headed "1.2.0 (unreleased)",
while `version.json` says 1.1.0. A release publishes the version on the
trunk; it does not set it (sessions 13 and 81). Release version proposed:
**1.2.0**, a minor version: the work adds noteheads and reference
notations, and a config saved in 1.1.0 opens as before. *Published schemas
and partial configs*, first proposed for 1.2.0, is not built and moves to
1.3.0, below.

1. Register.
2. `version.json` says 1.2.0, and wherever else the version is stated
   follows it. `CHANGELOG.md`'s entry is headed "1.2.0", without
   "(unreleased)", opens with a sentence saying what the release is, as
   1.1.0's does, and gains what it lacks: session 86's README, and a
   *Before you upgrade* section. That section says which engine version
   the new reference notations' exports need, read from what their round
   trips run against, and that a 1.1.0 copy of `45deg-369-config.json`
   still opens while the checked-in files are renamed. Each of its claims
   is checked against the code or a test and not taken from this plan.
3. The README's *Current Status* says 1.2.0 is the latest release and no
   longer in progress, and its line on Oval-4-369's old name still reads
   true. The link check of session 86 is run again.

**Non-goals.** No change to the code, the fixtures or the export. No tag
and no deploy: those are session 88's.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as the run of record;
no test is added unless one states the version.

### Session 88: Release 1.2.0 (release: 1.2.0)

**Why.** The second release on the site, and the one the Trainer's packs
are built from.

1. Register.
2. The framework packs the trunk and tags it; the tag deploys the site.
   Confirm the site is up and runs 1.2.0: More ovals is under the Shape
   row, and Oval-3-3579 and Oval-3-48 open among the reference notations.
3. Confirm the source archive holds what the Trainer's packs builder
   reads: for each of Kite 4-369, Oval-4-369, Oval-3-3579 and Oval-3-48,
   its config and its export baseline under `cnb/fixtures/`. The session's
   notes name the tag and the archive, for the Trainer's session 70 to pin.

**Non-goals.** No change to any file the release carries: a fault found
here is a session before this one, and the release starts again.

### Session 89: Kite 4-369 without its ledger

**Why.** The operator (2026-12-10): 4-369 needs no ledger lines, for kites
or ovals. Kite 4-369's config has one ledger template, at C, triggered by
C, C♯ and D, so its preview and its export draw a ledger there. The
Chromatic Notation Trainer draws what the pack says, and its session 107
waits for this one: it pins the commit that lands this session's work. Release
version proposed: **1.2.1**, a patch, since it corrects a reference
notation and breaks no config. The release is its own session, scheduled
when the operator wants it. The Trainer's app takes the fix from the commit
and does not need the release. Only the packs its site hosts, which are
built from a release tag, wait for it.

1. Register.
2. `cnb/fixtures/kite-4-369-config.json` has no ledger template
   (`"templates": []`, as Oval-4-369 already has). Its export baseline
   (`cnb/fixtures/kite-4-369-export-baseline.ly`, through
   `export-kite-4-369.mjs`) is generated again and has no ledger for any
   pitch. The other files generated from this config follow it: the
   preview baseline, `joy-to-the-world-configurator.ly` and the engine
   round trips. The tests and UATs that pin Kite's ledger at C (a search
   for `kite-4-369` and `ledger` finds them) now pin that it draws none,
   with its staff lines as before.
3. The README's *Kite 4-369* section and the built-in shapes' notes say
   it has no ledger, where they say anything about its ledgers. Nothing
   else in their text changes. `CHANGELOG.md` gains a "1.2.1 (unreleased)"
   entry that says so.

**Non-goals.** The other reference notations are left as they are:
Oval-4-369 already has no ledger, and the 3-3579 and 4-8 staves keep
theirs. The engine repository's own golden
baseline is not changed. No version bump and no tag.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as the run of record.

*(After session 89, 2026-12-11.)* The export's ledger table covers the
cards' pitches, semitones 0–24, and LilyPond's own rule takes every other
pitch, with a ledger every staff space beyond the staff. So on the 4-369
staff (Kite 4-369 since session 89, and Oval-4-369 all along) C at 0 and
24, one staff space beyond the outer lines, engraves no ledger, while B at
−1 and C♯ at 25 engrave one at the C position. The operator consulted Sol
and Argon on ledger models for staves whose line groups repeat by octave
(the brief and both replies are kept, untracked, in
`.dabbler/scratch/ledger-models-consult/`). Both recommend, for 4-369 now,
no ledger at a gap's centre in any octave and, beyond the staff, ledgers
only where the octave groups' lines would be. The operator agreed
(2026-12-11) and decided two things for the longer-term model: a line drawn
where a staff line would be is as thick as a staff line, not a ledger; and
there is one for every staff line the note passes on its way from the staff.
Sessions 90 and 91 follow.

### Session 90: Beyond the staff, the 4-369 ledgers continue its octave groups

**Why.** The edge inconsistency above, in the reference notations the
Chromatic Notation Trainer draws. The fix is the consultants' interim rule,
in today's ledger style, chosen per notation, so the 3-48 and 3-3579 staves
and every other config export as they do until session 91's mock-ups decide
their model. Release version proposed: still **1.2.1**, a patch: the
setting is optional, corrects the reference notations and breaks no config.

1. Register.
2. A config may set `ledgers.beyondStaff`: `"ledgers"` (the default, and
   what a config without it means: LilyPond's ledger every staff space
   beyond the staff) or `"octave-groups"`. Validation accepts only those.
   With `"octave-groups"` a note beyond the engraved staff's outer lines
   takes, as ledgers: every line of the staff's pattern repeated by octave
   that it passes on its way from the staff; the one it is on; the next one
   beyond it when it lies between two lines of a group; the nearest one
   beyond it when it lies in a gap and is strictly nearer that line than the
   last line before the gap; and the ledgers the notation's own rules give
   it in that octave (none on 4-369). On 4-369, below the staff: C at 0
   none, B to A (−1 … −3) −3, G♯ to F♯ (−4 … −6) −3 −6, F to C (−7 …
   −12) −3 −6 −9, B at −13 −3 −6 −9 −15; above it likewise. The rule is a
   function of `CNBLedgerSet`, named and tested in its tests file.
3. The export writes the table over the piano's range, engine semitones
   −39 (A0) to 48 (C8), for a config with `"octave-groups"`, each pitch
   beyond the cards' 0–24 with the rule's ledgers; beyond that range
   LilyPond's own rule, as before. A config without the setting exports
   byte for byte as before. The preview's cards (0–24) are unchanged.
4. `kite-4-369-config.json` and `oval-4-369-config.json` set
   `"octave-groups"`. Their export baselines, the Kite and Oval-4-369 probes
   of the hashed baselines and any inline hashes that pin them are captured
   again. An engine round trip engraves single notes over the piano's range
   on both and holds every note's ledgers to the rule.
5. The LY spec gains 1.3.26 (§5.7: the table over the piano's range, the
   rule) and the architecture plan §4.4 the setting. The README's reference
   notations and the CHANGELOG's 1.2.1 entry say what 4-369 now engraves
   beyond the staff. No editor control yet: session 91 decides how the
   settings are offered.

**Non-goals.** No new line style and no engine change: the lines are
LilyPond's ordinary ledgers. The 3-48 and 3-3579 staves, the default and
the gallery files are not changed. No version bump and no tag.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as the run of record.

### Session 91: Ledger models: the consult, and mock-ups

**Why.** The operator's longer-term model (2026-12-11): on a staff whose
line groups repeat by octave, beyond the staff a ledger is drawn where the
next group's lines would be, as thick as a staff line and longer than a
ledger, so the reader sees where the note falls in that group. The operator
approves pictures, not a description. No release: the session writes
documents and mock-ups.

1. Register.
2. `docs/planning/ledger-models-consult.md` records the consult as the
   earlier consults are recorded: how it was run, a synthesis, the brief
   and both replies verbatim (from
   `.dabbler/scratch/ledger-models-consult/`), the measured tables, and the
   operator's decisions so far (the staff-line thickness, a line for every
   staff line passed, session 90's interim rule).
3. Mock-ups in `docs/planning/ledger-models-mockups/`, drawn with the app's
   own modules, a `screenshot.mjs` and its shots, as the earlier mock-ups
   are: on the 4-369, 3-48 and 3-3579 staves, at the canvas's size and at
   75%, (a) LilyPond's ledgers, (b) the octave groups in ledger style
   (session 90's rule), (c) the octave groups as group lines (staff-line
   thickness, at two lengths), and (d) the nearest two lines only, for
   comparison. The cases the consult asked for: a chromatic sweep across
   each edge of the staff (about −24 to 48), enlarged strips around 0, 12
   and 24, a melody crossing each edge, octave chords and close clusters in
   the next group, a run of sixteenths there, a leap from inside the staff
   to the far edge of the next group, and on 3-48 a note that takes both
   its C gap ledger and a group line.
4. The operator's decisions are recorded in the consult document: the
   model for each staff, the group line's length, how a designer chooses
   (the consultants' two settings, a gap rule and a beyond-the-staff rule,
   and their words), and whether the engine is to draw the lines. If it is,
   `docs/planning/ledger-group-lines-brief.md` is the engine brief (the
   engine draws the staff's ledgers itself, a chord's merged, each line
   with its own thickness and length), as the earlier briefs are. The
   sessions that build it are planned after this one.

**Non-goals.** Nothing is built in the Configurator or the export; the
engine is not changed.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as the run of record.

*Done in session 91 (2026-12-11).* The consult is recorded in
`docs/planning/ledger-models-consult.md`, the mock-ups are
`docs/planning/ledger-models-mockups/`, and the engine brief is
`docs/planning/ledger-group-lines-brief.md`. The operator chose group lines
(model c) for the 4-369, 3-48 and 3-3579 staves, 2 notehead widths long,
each note column's own and a chord's merged, a notation's gap ledgers
staying ledgers; two settings in Sol's words, *Gap guides* and *Outside the
staff*; and the engine to draw the lines. The sessions that build it are
planned next.

*(After session 91, 2026-12-12.)* Working in the Chromatic Notation
Trainer's chat, the operator looked again at the lines beyond the staff,
with a mock-up drawn from the Trainer's own engraving (a chromatic sweep and
a melody above and below the staff, on the four reference notations) and a
follow-up consult of Sol and Argon. The handoff, the brief, both replies,
the sources, the mock-up's page and script and the operator's pitch-point
examples are kept, untracked, in `.dabbler/scratch/ledger-models-consult-2/`
(`handoff.md` is the summary). The operator decided (2026-12-12):

- **Joined, staff-styled lines are the default look.** A line beyond the
  staff is as thin as a staff line and runs as one line across the
  neighbouring notes that need it. This reverses session 91's decision 3
  ("per column only… never joined"), which rested on a caution of Sol's
  about engine code, and which no mock-up had shown joined. Both consultants
  now recommend lifting it. Dodeka and Muto, in print, draw such lines.
- **The whole next group is the default reveal** (rule D): a note in a gap
  beyond the staff takes the whole next group once its head floats clear of
  the last line, or it is at least as close to the next line. **Line by
  line** (rule B) is the compact alternative, with the same float trigger.
  Session 90's strictly-nearer rule is replaced by them.
- **The line's style is a setting of its own:** like the staff lines (the
  default, a live link: thickness, colour and dash follow the staff line the
  continued line repeats, joined), like ledgers (separate, per note), or
  custom.
- **Joined lines break** where no voice has a note, at a note that does not
  need the line, at clef and key changes, at double and final bars and at
  system breaks. They run on across ordinary bar lines, accidentals and
  voices. There is no distance cap.
- **A continued line copies its staff line's style, dash included**, and a
  notation's own gap guides stay ledgers beside the continued lines (3-48
  keeps its C gap guide).
- **Session 91's other decisions stand:** the octave pattern continued
  beyond the staff, the cumulative lines from the staff to the note, the
  staff-line thickness, an isolated line 2 notehead widths long, *Gap
  guides* as an independent setting, and the engine drawing the lines.
- **Release 1.3.0, no 1.2.1.** Sessions 89 and 90 and the new settings go
  out together as one minor version, so session 90's interim
  `"octave-groups"` value never ships as a setting on its own. In the
  consult of 2026-12-12 the operator also decided that the value is
  replaced outright, with no migration and no alias (no release carried it,
  and the Trainer's fixtures are pinned before it); that the published
  schemas follow this work, as 1.4.0, since the schema is about to change;
  and that the record (session 92) and the design (session 93) are separate
  sessions.

Sessions 92 and 93 follow. The sessions that build the design are outlined
under "Toward 1.3.0" and numbered when session 93's design is approved.

### Session 92: Lines beyond the staff: the second consult's record, and the pitch point

**Why.** The second consult and the operator's decisions reverse one of
session 91's recorded decisions and replace session 90's rule, and they
exist only in an untracked folder. The engine brief in the repository still
says "never joined". The pitch point (a 3-semitone notehead moved so that a
staff line crosses it at 1/3 or 2/3 of its height) is recorded as a
mechanism and nowhere as a principle, and the float trigger depends on it.
No release: the session writes documents.

1. Register.
2. `docs/planning/ledger-models-consult-2.md` records the follow-up consult
   as the first is recorded: how it was run (the models, the script), a
   synthesis (where Sol and Argon agree and differ), the precedent from the
   operator's books (Dodeka and Muto, with the page references of
   `sources.md`), the three reveal rules and three line styles the mock-up
   compared, the operator's six decisions of 2026-12-12 and the three of
   the consult that planned this session, and the brief and both replies
   verbatim, all from `.dabbler/scratch/ledger-models-consult-2/`. It says
   which coordinates it uses (the Configurator's, 12 the staff's middle)
   and that the brief sent counted from 0 there. The Trainer mock-up's page
   and script (`ledger-mockup.src.html`, `gen2.ts`) are copied beside it,
   in `docs/planning/ledger-models-consult-2/`, with a line saying they
   draw with the Trainer's core and are kept as the record of what the
   operator saw.
3. `docs/planning/ledger-models-consult.md` gains a dated note under *The
   operator's decisions after the mock-ups*: decision 3 is reversed and the
   strictly-nearer reveal of decision 1 replaced, by the second consult,
   with a link. Its text is otherwise left as the record of session 91.
4. `docs/planning/ledger-group-lines-brief.md` is revised for the engine,
   as the handoff's section 7 says, and dated: one line for each run of
   neighbouring note columns that need it at each height, from half a head
   width before the first head to half after the last, an isolated line
   still 2 head widths; the breaks and the non-breaks decided above; the
   line's thickness, colour and dash per line, the staff line's by default;
   which lines a note takes still given per pitch by the export; the lines'
   vertical extent reserved in layout; LilyPond's ledgers suppressed where
   the engine draws, gap guides still drawn as ledgers; and the
   `LedgerLineSpanner` stencil replaced, as both consultants recommend. The
   settings' names and the export's tables are marked as session 93's to
   settle, so the brief is not sent to the engine before that session.
5. `docs/planning/pitch-point.md` records the pitch point as the operator's
   design judgment: the principle, the project's term, that the operator
   knows no published notation that does it, the mechanism it already has
   (a shape's `reference`, LY spec §4.1e), and why it bears on the float
   trigger. With it, one consolidated figure made from the operator's
   examples in `pitch-point-examples/` (the reference drawing beside the
   45°, 60° and 90° ovals, each staff labelled), and the operator's
   original SVGs kept beside it. `docs/planning/oval-4-3579-investigation.md`
   and the README's reference notations point to it.
6. `CHANGELOG.md`'s "1.2.1 (unreleased)" heading becomes "1.3.0
   (unreleased)", its entries unchanged.

**Non-goals.** No schema, rule, editor, export or fixture changes, and no
design of the settings: session 93. The engine is not changed and the brief
is not sent. No version bump and no tag.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as the run of record.

### Session 93: Designing the lines beyond the staff, with mock-ups

**Why.** The decisions say what a reader sees. They do not yet say what a
config stores, what the editor offers, what the preview's cards draw or
what the export hands the engine, and four points are open. The operator
approves pictures, drawn with the app's own modules, before anything is
built. No release: the session writes a design and mock-ups.

1. Register.
2. `docs/planning/lines-beyond-the-staff-design.md`, for the operator's
   approval. It settles:
   - **The schema.** *Outside the staff* (ordinary ledgers, or the octave
     pattern continued), *Reveal* (whole group, the default when continuing,
     or line by line) and *Line style* (like the staff lines, like ledgers,
     or custom: thickness, colour, an isolated line's length, join
     neighbouring notes) as fields of `ledgers`, with their validation and
     defaults. `"octave-groups"` is replaced outright: no migration and no
     alias. A config without the settings draws and exports as it does now.
     *Gap guides* (None, Regular spacing, Custom…) as the editor's words
     for the ledger templates, as session 91 decided.
   - **The nominal head.** The float trigger measures the notation's
     nominal head extent, with its pitch point, not a drawn glyph. The
     design defines it; the proposal to weigh is one extent for a notation,
     as `CNBStaff.symbolSpace` takes one figure, so that noteheads that
     differ by pitch class cannot move a reader's landmarks. It gives the
     rule exactly (the float test, the midpoint test independent of it, the
     tie revealing, the tolerance) and the tables it yields for Kite 4-369,
     Oval-4-369, Oval-3-3579 and Oval-3-48 under D and under B.
   - **The style link.** Which properties "like the staff lines" ties to
     the staff line (Sol's question), written so that a continued line
     copies the line it repeats. Staff lines are all solid today, so the
     dash is copied when staff lines can have one; a configurable dash
     pattern for staff lines (Muto 2-06) is not part of 1.3.0 and stays
     under "After 1.1.0".
   - **The preview.** What the cards draw: under the whole-group rule a
     card at the staff's edge takes a group (Kite's C at 0 and 24), so the
     card rows grow; a card is one note column, so joining shows only in
     the engraving. Whether the Staff step also shows a short passage
     beyond the staff is the design's to propose.
   - **The export.** What the engine needs beyond
     `cnb:ledgers-by-semitone`: which of a note's lines are continued lines
     and which are gap guides, and the continued lines' style and joining.
     The engine brief's settings are completed from it, and the engine
     release it needs is named.
   - **The Trainer.** A fixture of the per-pitch lines for the four
     reference notations, under each reveal rule, which the Trainer pins
     instead of deriving the rule again, and what else of the settings the
     Trainer reads from a pack's config.
   - **The editor's words**, reconciling the operator's (*by line groups*,
     *staff-styled*), Sol's and Argon's, in the Staff and Ledger lines
     steps.
3. Mock-ups in `docs/planning/lines-beyond-the-staff-mockups/`, drawn with
   the app's own modules, a `screenshot.mjs` and its shots, as the earlier
   mock-ups are: the editor's controls in their steps at 1440 and 1280 px;
   the cards of the four reference notations under D and under B, with
   today's beside them; and, since the cards cannot show joining, the
   sweep and the two melodies of the Trainer's mock-up in the three line
   styles, so that the record has them in the Configurator's own drawing.
4. The operator reviews the design and the mock-ups; the decisions are
   recorded in the design. `docs/planning/ledger-group-lines-brief.md` is
   completed from them and is then the brief for the engine's session. The
   build sessions outlined under "Toward 1.3.0" are numbered in this plan,
   with the engine release they wait for.

**Non-goals.** Nothing is built in the Configurator or the export; the
engine is not changed. No dash pattern for staff lines. No version bump and
no tag.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as the run of record.

**Done in session 93** (2026-12-12). The design is approved
(`docs/planning/lines-beyond-the-staff-design.md`, its decisions in §11),
after two review forms in Form App and a third consult with Sol and Argon
(`lines-beyond-the-staff-consult.md`). The operator made every reading
choice a setting of the notation, their answers the defaults: a floating
note brings in the next line group (`ledgers.floating`), a gap ledger the
notehead touches holds it (`ledgers.gapLedgersHold`), beside
`beyondStaff`, `reveal` and `lineStyle`. The words are *core staff*,
*staff extensions*, *line group* and *gap ledgers*; step 2 becomes *Core
staff* and step 4 *Staff extensions and gap ledgers*, its choices shown as
small pictures. The engine brief (`ledger-group-lines-brief.md`) is ready
to send, for engine 1.11.0. The build is sessions 94–98 below.

---

## Toward 1.3.0

Decided by the operator on 2026-12-12: 1.3.0 is sessions 89 and 90 with the
lines beyond the staff, a minor version, since it adds settings and no
released config breaks (session 90's `"octave-groups"` was never released).
There is no 1.2.1. The sessions follow session 93's approved design,
`docs/planning/lines-beyond-the-staff-design.md` (§9 the build).

**The engine's session and release** come first, in
`lilypond-chromatic-notation-base`, from
`docs/planning/ledger-group-lines-brief.md`, which session 93 completed and
marked ready to send: engine **1.11.0**, a minor version after 1.10.0.
Sessions 94 and 95 do not need it; session 96 waits for its release.

### Session 94: The staff extensions' rule and schema

**Why.** The design's rule, with its settings and the nominal head, replaces
session 90's `octaveGroupLedgers`, and the four reference notations take
the staff extensions. Everything after it (the editor, the export, the
Trainer) reads the rule from `CNBLedgerSet`. No release.

1. Register.
2. `CNBLedgerSet` gains the rule of the design's §1: the continued lines,
   their line groups, the nominal head (`nominalHead(config)`, the mean of
   the twelve crotchet heads with their pitch points), the trigger (reaches,
   or floats touching no line, gap ledgers holding under
   `gapLedgersHold`), `reveal` `"group"` and `"line"`, the gap ledgers
   beside them; `octaveGroupLedgers` goes. The prototype
   (`docs/planning/lines-beyond-the-staff-mockups/rule.js`) and the
   design's tables are the specification: a test holds the module to every
   row of §1.5, and to the other settings' changes the design names.
3. `CNBConfig.validate` takes `beyondStaff` (`"ledgers"`,
   `"octave-pattern"`), `reveal`, `floating`, `gapLedgersHold` and
   `lineStyle` (design §2), errors and warnings as listed; `"octave-groups"`
   is refused, naming it. `createDefault()` does not gain them.
4. The Kite 4-369, Oval-4-369, Oval-3-3579 and Oval-3-48 fixtures set
   `beyondStaff: "octave-pattern"` with the defaults; their export
   baselines are regenerated as the export stands until session 96 (the
   continued lines in `cnb:ledgers-by-semitone`, as *like ledgers*), and
   the LY spec's §5.7 notes that the rule changed.
5. The cards draw each note's lines in its style (like the staff lines: 0.1
   staff spaces, 2 notehead widths, square ends; like ledgers; custom) and
   the card rows' grid grows to hold them (`CNBCollection.gridRange`).
6. `cnb/fixtures/lines-beyond-the-staff.json`, the Trainer's fixture (design
   §7): for each of the four notations its nominal head and, for each
   combination of `reveal`, `floating` and `gapLedgersHold` and each
   semitone from −39 to 48, the continued lines and the gap ledgers; a test
   pins it to `CNBLedgerSet`.
7. The architecture plan's §4.4 and Module 5 describe the rule and the
   fields.

**Non-goals.** No editor controls (session 95) and no new export tables
(session 96). No dash pattern for staff lines. No version bump.

**Tests.** `cnb-ledger-set-tests.js` (the rule, the tables, each setting),
`cnb-config-tests.js` (validation), `cnb-card-tests.js` and
`cnb-collection-tests.js` (the cards' lines and grid), the fixture test, the
export baselines; suites `cnb-unit` and `cnb-uat`, whole.

### Session 95: The Core staff and Staff extensions steps

**Why.** The operator decided the steps and words in session 93: step 2
holds the core staff alone, and step 4 the gap ledgers and the staff
extensions together, each choice a small picture. No release.

1. Register.
2. Step 2 is named **Core staff** in the sidebar and the step bar ("The
   lines always drawn"); nothing beyond the staff is set there.
3. Step 4 becomes **Staff extensions and gap ledgers** (design §5.2): *Gap
   ledgers* (None, Regular spacing, Custom…: the Automatic / My own rules
   choice in new words), then *Staff extensions*: Above and below the core
   staff (Ordinary ledger lines, Staff extensions), and with them on Show,
   A note floating in the gap, A gap ledger the notehead touches (only with
   gap ledgers) and Line style (with Custom…'s four fields), under a pitch
   axis Ordinary ledger lines only, with why.
4. The picture cards (design §5.3): each choice drawn on the notation being
   edited with `CNBLedgerSet`, its label above, the chosen one outlined, a
   click or Enter choosing it, and a line where a choice changes no note.
5. The strip of a short passage beyond the staff (design §4.2), shown while
   the staff extensions are on, joining the lines as the engraving will.
6. The walk-through and the tutorial follow, where they show steps 2 and 4.

**Non-goals.** No change to the rule or the export. No version bump.

**Tests.** The staff and ledger editors' tests (each control writes its
field, the pictures draw each choice), the steps' tests (the names); the
browser UAT at 1440 and 1280 px; suites `cnb-unit` and `cnb-uat`, whole.

### Session 96: The staff extensions reach LilyPond

**Why.** The export hands engine 1.11.0 the continued lines, and the
engraving is held to the preview. Waits for the engine's 1.11.0 release. No
release.

1. Register.
2. The export writes, with the staff extensions like the staff lines or
   custom, `cnb:continued-lines-by-semitone` and the gap ledgers alone in
   `cnb:ledgers-by-semitone`, over engine semitones −39 to 48, and for
   custom the four `cnb:continued-line-*` settings when not at the
   engine's defaults (design §6); like ledgers, one table as session 94
   left it. A key signature's marks keep their lines as ledgers.
3. The LY spec gains §5.7's continued lines (1.3.27) and the architecture
   plan's §4.4 and §9 follow.
4. The four reference fixtures' baselines are regenerated; every other
   baseline and gallery file exports byte for byte as before.
5. An engine round trip (`cnb/tests/engine-probe.js` measuring the
   continued lines beside the ledgers): every note from −39 to 48 on the
   four notations, chords and runs, each line's height, thickness and
   length, and the joined runs, within 0.001 staff spaces of the preview,
   at `cnb:default-magnify` 1, 7/4 and 5/2 and under `\magnifyStaff`.

**Non-goals.** No change to the rule or the editor. No version bump.

**Tests.** `cnb-lilypond-tests.js` (the tables, the settings, the
baselines, the round trip); suites `cnb-unit` and `cnb-uat`, whole.

### Session 97: The changelog and version 1.3.0

**Why.** 1.3.0 is complete once session 96 lands. No release: the next
session publishes.

1. Register.
2. `CHANGELOG.md`'s "1.3.0 (unreleased)" gains sessions 94–96 and is dated;
   `package.json` and the page's version say 1.3.0; the README's reference
   notations and the tutorial name the staff extensions.

**Non-goals.** No feature work.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as before a release.

### Session 98: Release 1.3.0 (release: 1.3.0)

The framework packs and publishes what is on the trunk.

---

## Toward 1.4.0

Written in the operator's consultation of 2026-12-19 (in the Trainer). The
operator designed a new notation, Oval-4-48: 4-semitone tilted ovals in
three colours, solid and hollow by turns, on the 4-8 staff, with the
dozenal clef and the key signature. Joy to the World was engraved in it
and the operator asked for two things before it joins the reference
notations: white-filled (false) hollows, a setting the Configurator has,
and each stem drawn behind its notehead, which neither the Configurator
nor the engine could set. Comparing the trial with Clairnote's scores,
the operator then asked for the time signature's size and placement on
the staff to be configurable as well. The operator's config, its export
and the trial engravings are in `docs/planning/oval-4-48/`
(`oval-4-48.cnb.json`, `oval-4-48.ly`, `joy-to-the-world-trial.png`,
`time-signature-trial.png`; the trials set the stem's layer and the time
signature in the score by hand). Release version proposed: **1.4.0**, a
minor version, since settings and a reference notation are added and no
released config breaks. The published schemas,
proposed for 1.4.0 until now, follow as 1.5.0.

**The engine's session and release** come first, in
`lilypond-chromatic-notation-base`: its session 50 adds
`cnb:stems-behind-heads`, its session 51 the time signature's size and
placement, and its session 52 releases engine **1.12.0**. Sessions 99 and
100 wait for that release. The Trainer's session 133 builds its fifth
pack from this release and waits for session 103.

### Session 99: Stems behind the noteheads

**Why.** A designer chooses whether a stem is drawn over its notehead, as
today, or behind it; the preview shows it and the export hands it to
engine 1.12.0. Waits for the engine's 1.12.0 release. No release.

1. Register.
2. `engine.stemsBehindHeads`, a boolean, `false` in
   `CNBConfig.createDefault()` beside `falseHollow`. `CNBConfig.validate`
   and `CNBConfigIO.mergeLoaded` refuse a value that is not a boolean in
   the words they use for `falseHollow`; a config without the field loads
   as `false`.
3. The common properties editor (`cnb/ui/common-props-editor.js`) gains a
   checkbox under *False hollow*, **Stems behind noteheads**, with a line
   saying that a stem anchored at a notehead's centre is then hidden by
   the notehead. It writes the field and shows the badge the other rows
   show when a value is not the default.
4. The preview's cards (`CNBCard`) draw a note's stem before its notehead
   when the field is set, and after it as today otherwise, so the preview
   draws what the engine engraves.
5. The export (`CNBLilypond`) writes `#(set! cnb:stems-behind-heads #t)`
   with the other engine settings when the field is set, and nothing when
   it is not: every existing baseline and gallery file exports byte for
   byte as before.
6. The LY spec gains the setting among the engine settings (1.3.28), and
   the architecture plan's engine section names the field.
7. An engine round trip (`cnb/tests/engine-probe.js`): a stemmed solid
   head and a stemmed hollow head, in true-hollow and false-hollow mode,
   engraved with the setting on and off; the stem is found before the
   head in the engraved drawing order when on and after it when off.

**Non-goals.** No change to where a stem attaches, its length or its
thickness. No fixture sets the field yet (session 101). No version bump.

**Tests.** `cnb-config-tests.js` and `cnb-config-io-tests.js` (the field,
its default, its refusal), `cnb-common-props-editor-tests.js` (the
checkbox, the badge), `cnb-card-tests.js` (the drawing order),
`cnb-lilypond-tests.js` (the export line, the baselines, the round trip);
the browser UAT at 1440 and 1280 px; suites `cnb-unit` and `cnb-uat`,
whole.

### Session 100: The time signature's size and placement

**Why.** The operator, 2026-12-19, comparing the trial with Clairnote's
scores (`https://clairnote.org/`, the Blue Danube excerpt): LilyPond's
own time signature fills the staff from its lowest line to its highest,
centred on the middle, and is heavy on Oval-4-48; Clairnote's stands
about two thirds of the staff high and sits low, in the lower octave
(`clairnote.ly` moves it with a `Y-offset` and leaves its size, on a
staff compressed to three quarters). A designer sets the time
signature's size and its placement on the staff, as the clef's size is
set. The consultation's second trial,
`docs/planning/oval-4-48/time-signature-trial.png`, shows a signature at
two thirds of its size moved down. Engine 1.12.0 takes both settings
(its session 51). Waits for the engine's 1.12.0 release. No release.

1. Register.
2. A `timeSignature` section of the config: `sizeSemis`, the height of
   the whole signature, both digits, in semitones, and `centreSemis`, the
   height of its centre above the staff's midpoint in semitones, negative
   below; each `null` by default, the engine's own size and placement.
   `CNBConfig.createDefault()` gives the section with both `null`,
   `CNBConfig.validate` refuses a value that is neither a number nor
   `null` and a size that is not positive, and warns when the signature
   would stand wholly outside the staff; a config without the section
   loads as the default.
3. The editor: in the step that holds the clef, under it, **Time
   signature** with *Size* and *Placement*, each "As LilyPond sets it" or
   a number of semitones, and a picture of the staff's opening (clef, key
   signature where enabled, a 2/4 and a 6/8 signature, a first note) that
   follows the fields. The layout is mocked up and shown to the operator
   before it is built, as layout changes are.
4. The preview draws the time signature where the notation's opening is
   shown, at the size and placement set, with the engine's digits'
   proportions (`cnb/tests/engine-probe.js` measures them once, and the
   figures are pinned in a test).
5. The export writes `#(set! cnb:time-signature-size-semitones …)` and
   `#(set! cnb:time-signature-centre-semitones …)` with the other engine
   settings, each only when set: every existing baseline and gallery file
   exports byte for byte as before. The LY spec gains the section
   (1.3.29) and the architecture plan names the fields.
6. An engine round trip: 2/4, 3/4 and 6/8 engraved on the 4-8 and the
   3-6-9 staves with a size, a centre and both, the signature's height
   and centre within 0.001 staff spaces of the preview, at
   `cnb:default-magnify` 1, 7/4 and 5/2.

**Non-goals.** No new digits, signs or fonts, no horizontal placement,
no change to the clef or the key signature. No fixture sets the fields
yet (session 101). No version bump.

**Tests.** `cnb-config-tests.js` and `cnb-config-io-tests.js` (the
section, its defaults, its refusals), the clef step's editor tests (each
field writes its value, the picture follows), `cnb-lilypond-tests.js`
(the export lines, the baselines, the round trip); the browser UAT at
1440 and 1280 px; suites `cnb-unit` and `cnb-uat`, whole.

*(Amended during session 100, 2026-12-20: from the mock-up in
`docs/planning/time-signature-mockups/` (`shots/step-10-1440.png`,
`shots/step-10-1280.png`) the operator kept the layout, the Time
signature card under the clef's in step 10 with the picture beside its
fields, and the words *Size* and "As LilyPond sets it", in American
spelling ("center", not "centre", in everything the Configurator writes;
the engine's released `cnb:time-signature-centre-semitones` keeps its
name). Placement is set as the clef's is, by an anchor point:
`timeSignature` is `{ sizeSemis, anchor, anchorSemi }`, `anchor` the
point of the signature that sits on the pitch, `"bottom"` (the default),
`"middle"` or `"top"`, and `anchorSemi` the semitone it sits on, `null`
for LilyPond's placement, centered on the middle. `centreSemis` goes
before it is released. The editor gives *Anchor* (Bottom, Middle, Top)
and *Sits on* (As LilyPond sets it, the canvas's pitches, or a semitone
of the designer's own), and the export writes the center the engine
reads, the anchor's semitone above the staff's middle less the anchor's
distance from the center (half the height for the bottom). The trial,
10 semitones high with its bottom on the 4-8 staff's lowest line
(semitone 4), exports a center of −3. Step 2's fields change in the
editor step. Anchor points marked in an imported SVG, as its stem
attachments are, are planned for later (Toward 1.5.0, *Anchor points
marked in the SVG*).)*

### Session 101: Oval-4-48, the fifth reference notation

**Why.** The operator's Oval-4-48 joins Kite 4-369, Oval-4-369,
Oval-3-3579 and Oval-3-48 as a reference notation, with false hollows,
stems behind the noteheads and its time signature sized and placed, so
that the Trainer can build a pack from it. No release.

1. Register.
2. `cnb/fixtures/oval-4-48-config.json`, from
   `docs/planning/oval-4-48/oval-4-48.cnb.json`: `engine.falseHollow` true
   as the operator's file has it, `engine.stemsBehindHeads` true, the name
   Oval-4-48 in `meta` as given, and the `timeSignature` the operator sets
   in the Configurator once session 100 has landed and saves over that
   file before this session starts; if the file has no `timeSignature`,
   the session asks the operator and does not choose one. It keeps the
   one shape its notehead rules name, `oval-hollow-half`; the four
   unused built-in shapes
   (`crotchet-minim`, `conventional-crotchet`, `conventional-semibreve`,
   `conventional-breve`) are left out, as the other reference fixtures
   carry one shape each, and because the Trainer's loader refuses a shape
   whose `anchors` is null. The staff, the gap ledger (the C ledger for
   B, C and C♯), the notehead rules, the clef and the key signature stay
   as the operator set them, and the file carries the staff extensions as
   the other four fixtures do (the operator, 2026-12-19):
   `beyondStaff: "octave-pattern"`, `reveal: "group"`,
   `floating: "next-group"`, `gapLedgersHold: true`, `lineStyle: "staff"`.
   `cnb/fixtures/lines-beyond-the-staff.mjs` and
   `cnb/fixtures/lines-beyond-the-staff.json`, the Trainer's fixture,
   gain Oval-4-48 as a fifth notation, its nominal head and its lines for
   every combination of settings and every semitone from −39 to 48, and
   the test that pins the fixture to `CNBLedgerSet` takes it.
3. `cnb/fixtures/oval-4-48-export-baseline.ly`, written by
   `cnb/fixtures/export-config.mjs`, with a baseline test beside the other
   four's in `cnb-lilypond-tests.js`, which also asserts the 4-8 staff,
   `cnb:false-hollow` and `cnb:stems-behind-heads` in it.
4. `cnb/fixtures/joy-to-the-world-oval-4-48.ly`, as the other reference
   notations have, engraved on engine 1.12.0 and looked at beside
   `docs/planning/oval-4-48/joy-to-the-world-trial.png`: the hollows
   white, no line showing through them, every stem behind its head.
5. The tests that walk the reference notations (`cnb-card-tests.js`,
   `cnb-lilypond-tests.js`) take the fifth, and the README's reference
   notations and `CHANGELOG.md`'s "1.4.0 (unreleased)" name it.

**Non-goals.** No change to the staff extensions' rule or to the other
four fixtures, whose entries in `lines-beyond-the-staff.json` stay byte
for byte. No version bump.

**Tests.** `cnb-lilypond-tests.js` (the baseline, the continued-lines
table in it, the round trip on the fixture with a run beyond the staff),
`cnb-ledger-set-tests.js` and the fixture test (the fifth notation),
`cnb-card-tests.js`, `cnb-config-tests.js` (the fixture is valid); suites
`cnb-unit` and `cnb-uat`, whole.

### Session 102: The changelog and version 1.4.0

**Why.** 1.4.0 is complete once session 101 lands. No release: the next
session publishes.

1. Register.
2. `CHANGELOG.md`'s "1.4.0 (unreleased)" gains sessions 99 to 101 and is
   dated; `package.json` and the page's version say 1.4.0; the README and
   the tutorial name five reference notations and the new settings.

**Non-goals.** No feature work.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as before a release.

### Session 103: Release 1.4.0 (release: 1.4.0)

The framework packs and publishes what is on the trunk.

### Session 104: Two stem places in one shape

**Why.** The operator's consultation of 2026-12-21 and 2026-12-22 (in
the Trainer, with Sol's and Argon's advice) rebuilt the sample notations'
noteheads on new outlines and settled that a stem's place, in the middle
of the notehead or at its side, is a choice within a notation and not a
notation of its own: nine sample notations, each offering both, in place
of one for each place. The Inkscape toolkit names the stems it places
(`stem-up-side`, `stem-down-side`, `stem-up-middle`, `stem-down-middle`)
and warns, renaming nothing, when a name and a stem's position disagree.
This session gives a shape room for both sets and reads them. It does
not wait for the toolkit: the four names are fixed here, its tests draw
their own SVGs, and the toolkit's release that writes the names (its
sessions 17 and 18, version 1.2.0, planned 2026-12-23) runs beside it
and is waited for by session 107. Sessions 104 to 109
make 1.5.0; release version proposed: **1.5.0**, a minor version, since
fields are added and a config written before loads unchanged. No
release.

1. Register.
2. **The schema** (`CNBConfig`, `CNBConfigIO`). A shape keeps `anchors`
   and `lilypondAnchors`, the set its stems are drawn from, and may carry
   `anchorsPlace`, `"middle"` or `"side"`, naming where that set is, and
   `otherAnchors` with `lilypondOtherAnchors`, the same points at the
   other place. A shape with `anchors` alone validates and loads as
   today. Validation refuses, naming the shape and the field, an
   `anchorsPlace` that is neither word, an `otherAnchors` without an
   `anchorsPlace`, and an `otherAnchors` missing `crotchetUp` or
   `crotchetDown`. In either set `minimUp` and `minimDown` may be left
   out and are then read as the crotchet points, in the preview
   (`CNBStem`) and the export (`CNBLilypond`), which today reads a
   missing point as the origin.
3. **The importer** (`cnb/ui/svg-importer.js`) reads the four named
   rects by the rule it reads `stem-up` and `stem-down` by, into a side
   set and a middle set; a file with both gives a shape with `anchors`
   the middle set, `anchorsPlace` `"middle"` and `otherAnchors` the side
   set, and a file with one named pair a shape with that set and its
   place. A file with `stem-up` and `stem-down`, as every file before
   this, imports as today, with no place. A named pair with one rect
   missing, or a file with both named and unnamed stems, is refused in
   the importer's words for a missing stem. The optional
   `stem-minim-up` and `stem-minim-down` belong to the unnamed pair
   only.
4. **The notehead panel** (`cnb/ui/notehead-panel.js`) shows, for a shape
   with two sets, both stems on the enlarged shape and which is in use,
   and for a shape with one set and a place, the place.
5. The architecture plan's shape section and the README's import section
   name the fields and the four ids.

**Non-goals.** No choice of place yet (session 105). No change to the
export (session 106). No place inferred from a stem's position: the
names say it, and an unnamed pair has none. No built-in shape gains a
second set.

**Tests.** `cnb-config-tests.js` and `cnb-config-io-tests.js` (the
fields, each refusal, a config without them unchanged),
`cnb-svg-importer-tests.js` (both pairs, one pair, the unnamed pair,
each refusal), `cnb-stem-tests.js` (the minim points' fallback),
`cnb-notehead-panel-tests.js`; suites `cnb-unit` and `cnb-uat`, whole.

### Session 105: The stem's place chosen, every stem behind its notehead and clipped to it

**Why.** The same consultation. A designer chooses the notation's stem
place where every shape in use has both; the preview draws what engine
1.13.0 engraves: every stem behind its notehead, with no setting, and
clipped to the outside of every notehead it passes, so no stem shows
inside a hollow, true or false; and a false hollow filled with the
colour of the surface it is on, not always white. Session 99's
`engine.stemsBehindHeads` goes. Waits for the engine's 1.13.0 release
(its sessions 53 to 55), since the suite's engine round trips hold the
engraved stems to the preview's. No release.

1. Register.
2. **The choice** (`cnb/ui/common-props-editor.js`): where every shape a
   notehead rule names has two sets, a control, **Stem**, *Middle* or
   *Side*, beside *False hollow*; elsewhere the row is not shown.
   Choosing a place swaps `anchors` with `otherAnchors` (and their
   LilyPond pairs, and `anchorsPlace`) on every shape with two sets
   whose `anchors` is at the other place, in one undoable change, so
   `anchors` is always the set in use and a reader that knows only
   `anchors` draws the designer's choice. The control's place among the
   common properties is mocked up and approved before it is built.
3. **The stems' order.** `engine.stemsBehindHeads` is retired:
   `CNBConfig.createDefault()` no longer writes it, a config that has it,
   `true` or `false`, loads with it dropped and no warning, and the
   checkbox *Stems behind noteheads* is removed. The cards (`CNBCard`)
   and the passage (`cnb/ui/passage.js`) draw every stem before its
   notehead.
4. **Clipped.** Each stem is drawn clipped to the outside of the outline
   of every notehead on it: its own, a chord's, a repeated minim's
   group. Its attachment, length and thickness are unchanged.
5. **The false hollow's colour.** A false hollow (`CNBNotehead`) is filled
   with the colour of the card or the passage it is drawn on; and
   `engine.falseHollowColor`, a colour, `"#ffffff"` by default, is what
   the export hands the engine for the engraved page, set beside *False
   hollow* and shown only while that is on. Validation refuses a value
   that is not a colour in the words it uses for a notehead colour.
6. The preview baseline (`cnb/fixtures/preview-baseline.json`) is
   regenerated and the report says what changed: the stems' order and
   their clipped shapes, and no notehead, stem end or line moved.
   Session 99's engine round trip (`cnb/tests/engine-probe.js`) runs on
   engine 1.13.0 and holds the stem before its head in the engraved
   drawing order for every config, with the old field `true`, `false`
   or absent.
7. The LY spec (1.3.31) says that `engine.stemsBehindHeads` and its
   line are retired and that the preview draws every stem behind its
   noteheads and clipped to them, as engine 1.13.0 engraves it; the
   architecture plan's engine section drops the field.

**Non-goals.** No change to what the export writes for the stem's place
or the hollow's colour (session 106); the retired field's line is no
longer written, and `oval-4-48-export-baseline.ly` loses it here. No
place for a
single shape apart from the notation's. No setting to draw a stem over
its notehead.

**Tests.** `cnb-common-props-editor-tests.js` (the control shown and
hidden, the swap, undo, the checkbox gone, the colour),
`cnb-config-tests.js` and `cnb-config-io-tests.js` (the retired field
dropped, the colour), `cnb-card-tests.js` and `cnb-passage-tests.js`
(the order, the clip, the hollow's fill), `cnb-notehead-tests.js`; the
browser UAT at 1440 and 1280 px; suites `cnb-unit` and `cnb-uat`, whole.

### Session 106: Both stem places and the hollow's colour reach LilyPond

**Why.** The operator, 2026-12-21: the export carries both stem places
where a notation has both, so one exported file serves either. Waits for
the engine's 1.13.0 release (its sessions 53 to 55). No release.

1. Register.
2. **The attachment records** (`CNBLilypond`). A shape with a place
   writes `(cons 'place 'middle)` or `'side` in its
   `cnb:register-attachment!` record, and a shape with two sets also
   `(cons 'other …)`, the other place's points in the same form; a shape
   without a place writes its record as today. A minim point left out of
   the config is left out of the record, which engine 1.13.0 reads as
   the crotchet point.
3. **The settings.** Where the notation offers the choice, the export
   writes `#(set! cnb:stem-place 'middle)` or `'side`, the place in use,
   with the other engine settings, and a comment above it naming the
   other value. `cnb:stems-behind-heads` is never written.
   `#(set! cnb:false-hollow-color "…")` is written after
   `cnb:false-hollow` when the colour is not white.
4. The LY spec (1.3.32; session 105 writes 1.3.31, the retired setting):
   the record's keys, the two settings, and that every stem is engraved behind its noteheads and
   clipped to them from engine 1.13.0. The export's header names engine
   1.13.0 as the least it needs.
5. **Engine round trips** (`cnb/tests/engine-probe.js`) on engine 1.13.0:
   a shape with two sets engraved at each place, stems up and down,
   crotchet and minim, each attachment within 0.001 staff spaces of the
   preview's; a chord of solid and hollow heads, in true-hollow and
   false-hollow mode, the stem's drawn pieces outside every head as the
   preview clips them; the hollow's colour.
6. **The baselines.** Every export baseline changes where it named engine
   1.12.0. The report lists each baseline's changed lines.

**Non-goals.** No new reference notation (sessions 107 and 108). No
export of one place only.

**Tests.** `cnb-lilypond-tests.js` (the records, the settings, the
baselines, the round trips), `cnb-config-export-tests.js`; suites
`cnb-unit` and `cnb-uat`, whole.

### Session 107: The six oval reference notations on the new notehead

**Why.** The operator's ovals are one outline now, 3.19 semitones tall so
that two a minor third apart just touch, in four colours by pitch class
from C, repeating every 4 semitones (`#000000`, `#50b4e9`, `#cc79a7`,
`#725def`), by three fills, repeating every 3 (solid, split hollow,
backslash hollow), with false hollows and both stem places. Oval-4-369,
Oval-3-3579, Oval-3-48 and Oval-4-48 are rebuilt on it and Oval-3-369
and Oval-2-3579 are new. The Trainer builds its packs from these
(its session 134). Waits for the toolkit's 1.2.0 release (its sessions
17 and 18), which writes the four named stems the operator's files
carry. No release.

1. Register.
2. **The starting configurations, built here** (the operator, 2026-12-23,
   in place of files saved before the session). The session writes the six,
   `oval-4-369`, `oval-3-369`, `oval-2-3579`, `oval-3-3579`,
   `oval-3-48` and `oval-4-48`, straight to `cnb/fixtures/`, from the
   heads in `D:\notehead-configs`, the Trainer's mock-ups of 2026-12-21
   and the configurations this repository had. The heads go through the
   toolkit's 1.2.0, which names the operator's middle stems and adds the
   side stems, into `cnb/fixtures/heads/`. Oval-4-369 and Oval-4-48 take
   the head at 4⁄3 of its size, so that two a major third apart just
   touch, and Oval-2-3579 at 2⁄3, a whole tone; Oval-4-369 and
   Oval-3-3579 take the head narrowed until it is as wide as it is tall
   (the `Oval-45` files). The operator's defaults:
   - four colours by three fills, C solid black; false hollows in the
     background's colour; every stem behind its notehead;
   - gap ledgers only where notes could not be told apart without them,
     none on 4-369;
   - beyond the staff, part of the next staff-line group in place of
     ledger lines, on every one of these staffs;
   - the dozenal clef; a key signature of real noteheads in seventh
     chords; a time signature an octave tall with its bottom on the
     lowest line of the lower staff-line group;
   - minims and longer as repeated heads overlapping by 33%.
3. **The fixtures.** `cnb/fixtures/<id>-config.json` for the six, each
   with the shapes its notehead rules name and no other, `anchorsPlace`
   and `otherAnchors` on each, `engine.falseHollow` true, and the staff,
   ledgers, staff extensions, clef, key signature and time signature as
   step 2 gives them. `cnb/fixtures/lines-beyond-the-staff.mjs`
   and `.json` gain Oval-3-369 and Oval-2-3579 and take the four others'
   new nominal heads; the report says which of their entries changed.
4. **The baselines and the scores.** `cnb/fixtures/<id>-export-baseline.ly`
   for the six, by `cnb/fixtures/export-config.mjs`, and
   `cnb/fixtures/joy-to-the-world-<id>.ly`, each engraved on engine
   1.13.0 at both stem places and looked at beside the consultation's
   mock-ups: the hollows filled, no stem inside a head, the heads of each
   notation's own interval just touching in a chord.
5. The tests that walk the reference notations take the six; the README's
   reference notations and `CHANGELOG.md`'s "1.5.0 (unreleased)" name
   them and say what changed in the four rebuilt.

**Non-goals.** No Kite, heart or parallelogram (session 108). No change
to the staff extensions' rule. The old oval SVGs in `cnb/fixtures` stay
until nothing reads them.

**Tests.** `cnb-lilypond-tests.js` (the six baselines, each round trip at
both places), `cnb-ledger-set-tests.js` and the fixture test,
`cnb-card-tests.js`, `cnb-config-tests.js` (each fixture valid and
offering the choice); suites `cnb-unit` and `cnb-uat`, whole.

### Session 108: Kite with both stem places, Heart-4-369 and Para-3-3579

**Why.** The operator, 2026-12-22: a heart and a parallelogram join Kite
as sample noteheads that are not ovals, so Kite is not alone in that.
Heart-4-369 is the heart 4 semitones tall on the 3-6-9 staff, and
Para-3-3579 the parallelogram 3 semitones tall, narrowed until it is as
wide as it is tall, on the 3-5-7-9 staff; both take the ovals' four
colours by three fills (solid and the head's two hollows: the left half
and the right half for the heart, split and backslash for the
parallelogram). Two hearts a major third apart do not touch: they leave
a gap of about half a semitone, the upper heart's point dropping into
the lower one's cleft, and the operator keeps it. Kite 4-369 keeps its
three colours, two fills and two orientations and gains its side stems.
With session 107's six this makes nine, listed with the ovals first and
Kite, Heart and Para last. No release.

1. Register.
2. **The starting configurations, built here**, as in session 107 (the
   operator, 2026-12-23): `kite-4-369`, `heart-4-369` and
   `para-3-3579`, from the heads in `D:\notehead-configs` through the
   toolkit, each shape with both stem places, with session 107's defaults
   for the hollows, the gap ledgers, the staff extensions, the clef, the
   key signature and the time signature. Heart and Para take the three
   fills and the four colours; Kite the two fills, the down and up kites
   in the sequence it has, and its three colours. Middle C is solid black
   in each where the scheme allows it: the operator would like it and
   does not require it. Minims and longer are repeated heads overlapping
   by 33%, except Para's, which overlap only enough to leave a little
   white between the two heads, about 10%, settled by looking at it.
3. **The fixtures, baselines and scores**, as session 107's steps 3 and 4
   give them for the ovals: `cnb/fixtures/<id>-config.json`,
   `<id>-export-baseline.ly` and `joy-to-the-world-<id>.ly` for the
   three, `lines-beyond-the-staff` gaining Heart-4-369 and Para-3-3579
   and taking Kite's entries unchanged unless its head changed, which
   the report says. The engraving of Heart-4-369 is looked at for the
   gap the operator chose, not held to touching.
4. **The order.** Wherever the Configurator lists its reference notations
   (the README, the tests that walk them, the site's examples) the order
   is Oval-4-369, Oval-3-369, Oval-2-3579, Oval-3-3579, Oval-3-48,
   Oval-4-48, Kite 4-369, Heart-4-369, Para-3-3579.
5. The README's reference notations and `CHANGELOG.md`'s "1.5.0
   (unreleased)" name the nine.

**Non-goals.** No built-in heart shape in the shape list unless the
operator asks for one. No change to the built-in parallelogram
shape. No size for the heart that closes its gap.

**Tests.** `cnb-lilypond-tests.js` (the three baselines, each round trip
at both places), `cnb-ledger-set-tests.js` and the fixture test,
`cnb-card-tests.js`, `cnb-config-tests.js`; suites `cnb-unit` and
`cnb-uat`, whole.

### Session 109: The changelog and version 1.5.0

**Why.** 1.5.0 is complete once session 108 lands. No release: the next
session publishes.

1. Register.
2. `CHANGELOG.md`'s "1.5.0 (unreleased)" gains sessions 104 to 108 and
   is dated; `package.json` and the page's version say 1.5.0; the README
   and the tutorial name nine reference notations, the stem's place, the
   four stem names the toolkit writes, and that every stem is drawn
   behind its notehead. The changelog says, for whoever reads the
   configs, that `engine.stemsBehindHeads` is gone and what `anchorsPlace`
   and `otherAnchors` are.

**Non-goals.** No feature work.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as before a release.

### Session 110: Release 1.5.0 (release: 1.5.0)

The framework packs and publishes what is on the trunk.

---

## Toward 1.6.0

Planned with the operator on 2026-11-08, then for 1.2.0, until 2026-12-12
for 1.3.0, until 2026-12-19 for 1.4.0, which went to Oval-4-48 and the
stems behind the noteheads, and until 2026-12-22 for 1.5.0, which goes to
the stem's place and the nine sample notations (sessions 104 to 110).
Release version proposed: 1.6.0, a minor version,
since the item adds a feature and breaks no config. 1.2.0 went to the
reference notations and the ovals, which the Trainer waits for (sessions 87
and 88, 2026-12-06), and 1.3.0 goes to the lines beyond the staff (operator,
2026-12-12): the schemas are published after that work, which changes the
`ledgers` section. The clefs and the key-signature designer, first planned
here, moved before 1.1.0 in session 42 (operator). The session is numbered
when it is scheduled.

### Session 111: Heads that just touch, in one column, reach LilyPond

**Why.** A notation's heads are sized so that two its own interval apart
just touch, and a chord of that interval should stack them in one column;
on engine 1.13.0 it does on Oval-4-369 and Oval-3-3579 only (*Heads that
just touch, in one column*, below, found in session 107). The engine's
session 56 fixes both causes, released as engine 1.14.0 by its session 57:
an exported `cnb:collision-threshold` takes effect, and
`cnb:collision-semitones` compares the heads' pitches in semitones. This
session exports the new setting and gives each of the nine its interval,
so that session 112's sheets show their thirds as they should be
(operator, 2026-12-24). Waits for engine 1.14.0 and reads its handoff
(`docs/session-sets/056-heads-that-touch/configurator-handoff.md` in the
engine repository) before anything else: if the engine's session stopped
without the setting, this session stops too and says so. Part of
**1.6.0**.

1. Register.
2. **The setting** (`cnb-config.js`): `engine.collisionSemis`, `null` by
   default, or a number above 0: heads in a chord that many semitones
   apart or more (axis units under a pitch axis) share a column, and
   closer ones part. `null` keeps LilyPond's comparison and
   `engine.collisionThreshold`. A number below the heads' height is
   allowed and not warned about: 3 on a notation whose heads are 4
   semitones tall stacks its minor thirds, overlapping, the higher head
   drawn over the lower as a notehead key signature's stack draws them
   (operator, 2026-12-24; the engine's session 56). Validation refuses
   anything else and warns outside 1 to 6. The common properties editor shows it beside the
   collision threshold, in a designer's words, with a note that the
   threshold is not used while it is set.
3. **The export** (`cnb-lilypond.js`, LY spec 1.3.33): among the engine
   settings, `#(set! cnb:collision-semitones N)` when it is a number,
   nothing when `null`. The header's engine line names 1.14.0. The
   preview draws no chord of close notes, so it draws nothing new.
4. **The nine fixtures** take their own interval: 4 for Oval-4-369,
   Oval-4-48, Kite 4-369 and Heart-4-369, 3 for Oval-3-369, Oval-3-3579,
   Oval-3-48 and Para-3-3579, 2 for Oval-2-3579. For the four at 4 the
   session engraves the thirds at 4 and at 3, minor thirds parted and
   minor thirds stacked and overlapping, beside each notation's key
   signature, and the operator chooses for each; 4 stands until then. Their baselines are
   regenerated, every other baseline changing by the header's line alone,
   and the report says so.
5. An engine round trip, through `cnb/tests/engine-probe.js`, on the
   nine: chords a semitone, a whole tone, a minor third and a major third
   apart, stem up and down; at the notation's interval and wider the
   heads share a column, closer they part, within 0.001 staff spaces of
   one column; and at magnifications 1, 7/4 and 5/2. On a notation of
   4-semitone heads set to 3, the overlapping heads of a minor third are
   drawn in the order the same two notes are drawn in its key signature,
   read from the page as `measureDrawingOrder` reads it.
6. The LY spec, the architecture plan's §4.10 and §9, the README and
   `CHANGELOG.md`'s "1.6.0 (unreleased)". The item below is struck as
   done.

**Non-goals.** No chord in the preview's cards or passages. No change to
how far a parted head moves. No sheets (session 112).

**Tests.** `cnb-config-tests.js`, `cnb-lilypond-tests.js` (the setting,
the baselines, the round trip), `cnb-common-props-editor-tests.js`; suites
`cnb-unit` and `cnb-uat`, whole.

### Session 112: A sheet and Joy to the World for each of the nine reference notations

**Why.** The operator, 2026-12-24: each reference notation should have a
picture of itself to show, as the Trainer's mock-ups of 2026-12-21 did,
only more polished: a chromatic scale, then major and minor thirds, and
Joy to the World beside it. Sessions 107 and 108 engraved each notation's
score and looked at it, and kept no picture. The sheets are engraved, not
drawn by the preview, so they show what a designer who exports a notation
prints. Each is engraved from its notation's checked-in export and
nothing else, so it carries the defaults the operator settled for the
nine in sessions 107 and 108, and the session checks each one is there
before it engraves: minims and longer as repeated heads (double heads
for a minim, four for a semibreve) overlapping by 33%, Para's by about
10%; a key signature of real noteheads in seventh chords; the dozenal
clef; beyond the staff, the next staff-line group continued in place of
ledger lines; gap ledgers only where notes could not be told apart
without them, none on the 4-369 staffs; the four colours by three fills
(Kite its three colours and two fills), false hollows in the page's
colour; every stem behind its notehead; the time signature an octave
tall with its bottom on the lowest line of the lower staff-line group;
and, from session 111, heads the notation's own interval apart in one
column. No release: the session adds documents and the script that makes
them, and changes no config, export or module.

1. Register.
2. **The sheet's score.** `cnb/fixtures/sheet-<id>.ly` for the nine, each
   including its notation's checked-in `<id>-export-baseline.ly`, as the
   Joy to the World scores do, and written by one script from one
   template, so the nine differ only in the include and the title. The
   template sets nothing the export sets: no clef, ledger, stem, hollow
   or duration setting of its own. Under the notation's label, in rows
   with a short caption each:
   - the chromatic scale, C to C over two octaves, up and down, in
     crotchets, the pitches the cards draw (engine semitones 0 to 24);
   - the chromatic scale up one octave in minims, then in semibreves,
     so the repeated heads show on every pitch class;
   - minor thirds as chords, on every semitone from C up an octave, in
     crotchets, then in minims;
   - major thirds as chords, likewise;
   - minor thirds, then major thirds, as melodic steps, each a beamed
     pair of eighths, up from every semitone of the octave.
   The sheet opens with the notation's clef, its key signature for C and
   its time signature, as its export gives them. Sharps spell the black
   keys, as the cards' labels do. A sheet is one page where it fits and
   two where it does not, never with a row split.
3. **The script.** `cnb/fixtures/engrave-reference-sheets.mjs` writes the
   nine `sheet-<id>.ly`, then engraves each sheet and each
   `joy-to-the-world-<id>.ly` on the engine (`CNB_ENGINE_DIR`, 1.14.0 or
   later) at both stem places, the side by the export's one
   `cnb:stem-place` line changed in a copy, never in the baseline. It
   writes, for each notation, a PDF and a PNG at 300 dpi of each piece at
   each place into `docs/reference-notations/<id>/`:
   `sheet-middle`, `sheet-side`, `joy-to-the-world-middle`,
   `joy-to-the-world-side`. Kite 4-369, Heart-4-369 and Para-3-3579 are
   engraved as the ovals are. It stops, naming what is missing, without
   LilyPond or the engine, or when a config lacks one of the defaults
   above. Polish is the page's: margins
   and system spacing set so no row is crowded or split, the title and
   captions in one face, nothing of the round trips' test ids on the page.
4. **The index.** `docs/reference-notations/README.md` lists the nine in
   the reference order (Oval-4-369, Oval-3-369, Oval-2-3579, Oval-3-3579,
   Oval-3-48, Oval-4-48, Kite 4-369, Heart-4-369, Para-3-3579), each with
   its sheet's picture at the stem place its config uses and links to the
   other place, the PDFs and its Joy to the World. The repository's README
   links to it from its reference notations.
5. **The operator reviews** the eighteen sheets and the eighteen scores.
   What the review changes in the template or the page is made here and
   every picture engraved again; what it finds wrong in a config or the
   engine is written into this plan as work of its own, not fixed here.
   On every sheet a chord of the notation's own interval and wider is one
   column, and a closer one parts: a notation of 4-semitone heads shows
   its minor thirds parted or stacked and overlapping, as the operator
   chose for it in session 111.

**Non-goals.** No change to a config, an export baseline, a Joy to the
World score's notes or the engine. No sheet drawn by the preview. No
pictures on the published site or in the tutorial (a later session, once
the operator has the sheets as they should be). No gallery notation beyond
the nine. No breves.

**Tests.** `cnb-lilypond-tests.js`: each checked-in `sheet-<id>.ly` is
what the script's template writes for its notation, includes that
notation's baseline, sets none of the export's settings, and holds the
pitches and durations step 2 names; each of the nine configs has the
defaults the Why lists; with the engine, each sheet compiles at both
places without a warning. The pictures are not pinned by hash: LilyPond
dates its PDFs. Suite `cnb-unit`, whole.

### Session 113: Oval-3-369 takes the pitch point

**Why.** The operator, 2026-12-24, reviewing session 112's sheets: the
heads of Oval-3-369 that should sit exactly in the spaces do not. The rule
was settled in session 92 (`docs/planning/pitch-point.md`, 2026-12-12): a
head 3 semitones tall sits on its pitch half a semitone above its centre, so
that a line crosses it at 1/3 or 2/3 of its height. Oval-3-3579, Oval-3-48
and Para-3-3579 have it. Session 107 added Oval-3-369 without it, centred on
its pitch, and recorded no reason; session 112's check of the defaults did
not look for it. Placed first so that 1.6.0 does not ship the misplaced
heads. No release.

1. Register.
2. **The config.** Both shapes of `cnb/fixtures/oval-3-369-config.json`
   take the reference point Oval-3-48's have, half a semitone above the
   centre. F and G♯ then sit exactly in the spaces.
3. **What follows from it.** Its export baseline, by
   `cnb/fixtures/export-config.mjs`, and its entries in
   `cnb/fixtures/lines-beyond-the-staff.json`, by its script, and any hash
   the tests pin; the report says which notes' continued lines changed.
   Its gap ledgers stay as they are, unless a note can no longer be told
   from its neighbour, which goes to the operator.
4. **The check.** `missingDefaults` in
   `cnb/fixtures/engrave-reference-sheets.mjs` also names a reference
   notation whose heads are 3 semitones tall and lack the pitch point, so
   the script and the tests refuse it.
5. **The words.** `pitch-point.md` names 3-369 and Para-3-3579 among the
   notations it applies to, and says the rule holds for every notation with
   heads 3 semitones tall; the README's sentence on the pitch point, the
   changelog's 1.6.0 and `docs/reference-notations/README.md` follow.
6. **The pictures.** `engrave-reference-sheets.mjs` engraves Oval-3-369's
   four pieces again and the operator reviews them. The other notations'
   pictures stay as approved.

**Non-goals.** No change to another notation, to the head's drawing or size,
or to the engine.

**Tests.** `cnb-lilypond-tests.js` (the baseline, the round trips, the
defaults, one of them a config whose pitch point is lost),
`cnb-ledger-set-tests.js` and the fixture test, `cnb-card-tests.js`,
`cnb-config-tests.js`; suites `cnb-unit` and `cnb-uat`, whole.

### Session 114: The changelog and version 1.6.0

**Why.** 1.6.0 is session 111's setting and the nine notations' chords,
with session 112's sheets beside them; the Trainer builds its packs from
the nine. Proposed as 1.6.0, a minor version: one setting is new and no
config breaks. The published schemas, proposed for 1.6.0 until
2026-12-24, follow in 1.7.0. No release: the next session publishes.

1. Register.
2. `CHANGELOG.md`'s "1.6.0 (unreleased)" is dated and says that an export
   now needs engine 1.14.0; `version.json` and the page's version say
   1.6.0; the README names the sheets.

**Non-goals.** No feature work.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as before a release.

### Session 115: Release 1.6.0 (release: 1.6.0)

The framework packs and publishes what is on the trunk.

---

## 1.7.0: used by hand or by an AI, and open to contributors (sessions 116–123)

From the operator's consultation of 2027-01-01, held in the Trainer with a
survey of the four repositories. The operator wants each of the four tools
usable in two ways: by a person working in the application, and by an AI
that works from published schemas, documents and commands, with no browser
open. And the four are to be a community's: people contribute, or clone
them and make something better. These sessions number *Published schemas
and partial configs*, under *Toward 1.7.0* below, and add what the survey
found missing. What it found here:

- **No JSON Schema.** The config is described in prose
  (`docs/CNB-ARCHITECTURE-PLAN-v2.md` §4) and in `cnb/src/cnb-config.js`.
- **A command that works and is hidden.**
  `node cnb/fixtures/export-config.mjs <config.json> [out.ly]` validates
  and exports as the page does, but sits among the fixtures, has no
  validate-only mode, and refuses a config that leaves the defaults out,
  which the page's Open (`cnb/ui/config-io.js`, `loadFromText`) fills in.
- **A misspelled key passes.** A config with an unknown key, or a staff
  key spelled wrong, validates with no warning.
- **No picture without a browser.**
- **An AI guide that teaches what is gone.**
  `docs/playbook/ai-assisted-workflow.md` (2026-07-10) tells the AI to
  write a `palette`, removed in session 37.
- **The LilyPond export is specified in two documents**, 1.3 as additions
  to 1.2, and the engine and the toolkit each keep a copy of 1.2.
- **Nothing says what the Trainer reads.**
- **No CONTRIBUTING, no test on a pull request**, and a README that says
  development runs as Dabbler sessions.

Proposed as **1.7.0**, a minor version: schemas, a command, an import and
documents are added, and no config breaks. The toolkit's sessions 19–22,
the engine's 59–62 and the Trainer's 141–146 are the same work in those
repositories. The engine's session 60 waits for session 120 here, and the
Trainer's session 143, the page that joins the four, waits for this
release.

### Session 116: The schemas, published, and unknown keys said

**Why.** A schema at a stable address is what an AI, an editor or another
program reads to write a config that loads. It is worth nothing if it and
the validator disagree, or if a misspelled key still passes. No release:
session 123 publishes.

1. Register.
2. **The schemas**, JSON Schema 2020-12, in `cnb/schemas/1.0/`: one for
   the whole config (`config.schema.json`) and one for each part a
   designer works on alone (`noteheads.schema.json`, with the shapes and
   their rules; `staff.schema.json`, with the ledgers;
   `clef.schema.json`; `key-signature.schema.json`; and the engine
   settings where they are a part of their own), the whole referring to
   the parts. Each carries its `$id`, its address on the site:
   `https://configurator.darndestdabbler.org/schemas/1.0/<name>.schema.json`,
   the `1.0` being the config's own `version`. Every property has a
   `description` a designer could read, with its unit and its default,
   and the schemas refuse a property they do not name. A config may carry
   `$schema` with the whole schema's address; the page and the exporter
   ignore it and a save keeps it.
3. **One answer.** A test holds the schemas and `CNBConfig.validate` to
   the same verdict for every fixture, every gallery config, the
   tutorial's config, each of them with its defaults left out and then
   filled in as `loadFromText` fills them, and a set of bad samples, one
   for each rule. What only the code can say (a rule that spans two
   parts) is listed in the schema's description of that part and in the
   test, so the difference is known and small.
4. **Unknown keys.** `CNBConfig.validate` reports a key it does not
   know, at any depth, as a warning that names the key's path and the
   nearest known name. The page shows the warnings on Open and opens the
   config all the same; a config from an older version, converted on
   load, draws none.
5. **On the site.** `.github/workflows/pages.yml` publishes
   `cnb/schemas/` at `/schemas/`, with an index page that lists each
   schema, what it describes and an example from the gallery. The check
   assembles the site as the workflow does and finds each schema at the
   path its `$id` names.

**Non-goals.** No change to the config's format or its version. No
schema for the LilyPond export, which is not JSON. No refusal of an
unknown key in the page.

**Tests.** `cnb-config-tests.js` and a new `cnb-schema-tests.js` (the
parity of step 3, the unknown keys, each `$id` and its file); a JSON
Schema validator as a devDependency, used by the tests and by session
117's command and not by the page. Suites `cnb-unit` and `cnb-uat`,
whole.

### Session 117: One command: validate, export, render

**Why.** An AI, or a person with a terminal, needs the three things the
page does, from a command that is meant to be used: is this config
right, give me its LilyPond file, and show me what it looks like. No
release.

1. Register.
2. **`node cnb/cli/cnb.mjs`**, with `npm run cnb --` for it and `--help`
   for each verb:
   - `validate <config.json>`: fills the defaults in as the page's Open
     does, converts an older config as it does, and validates with the
     schema and with `CNBConfig.validate`. It prints each error and
     warning with its path, and exits 1 on an error **and on an unknown
     key**; `--lenient` lets unknown keys pass as warnings. `--part
     noteheads` (and the other parts) validates a partial config against
     that part's schema. `--json` prints the findings as JSON.
   - `export <config.json> [out.ly]`: validates as above and writes the
     LilyPond file the page's Export writes, byte for byte.
     `cnb/fixtures/export-config.mjs` stays for the fixtures' scripts
     and calls the same code.
   - `render <config.json> [out.svg]`: the page's preview of the config
     as one SVG file, with the sample the preview shows by default and
     `--sample` for the others. Proposed without a browser, from the
     renderers run under Node as the tests run them
     (`cnb/tests/svg-stub.js`); the step's first task is to find whether
     that gives the preview's own drawing, and if it does not, `render`
     goes through the UAT's server and Chromium, as session 61's design
     §9.4 had it, and says so when Chromium is missing. `--png` through
     Chromium either way.
3. **An engraved page, when LilyPond is there.** `render --engrave`
   exports, then runs the engine's sample sheet (the engine's session
   59: `tools/sample_sheet.py`) where `CNB_ENGINE` or
   `../lilypond-chromatic-notation-base` holds an engine of 1.15.0 or
   later and `lilypond` is on `PATH`; without them it says what is
   missing and where to get it.
4. The README's section on the command, short, with one example of each
   verb on a gallery config.

**Non-goals.** No npm package: the command runs from a clone. No change
to what the page exports.

**Tests.** `cnb-cli-tests.js`: each verb on every fixture and gallery
config; `export` equal to the committed baselines; `validate` on the bad
samples, with the exit code and the path named; a partial config for
each part; `render`'s SVG well formed, with the noteheads and the staff
lines the config asks for. Suites `cnb-unit` and `cnb-uat`, whole.

### Session 118: Import this part

**Why.** A designer has an AI write one part of a notation, the
noteheads and their rules or the staff, and brings it into the config
they are working on (operator, 2026-11-08; session 61, design §9.2).

1. Register.
2. **A mock-up first**, for the operator to approve before it is built:
   *Import this part…* at each editing step, what it says it will
   change, and what it shows when the part is refused.
3. **The import.** At each editing step, *Import this part…* opens a
   JSON file that holds that part alone, validates it against the part's
   schema and as any config is, says what it will replace, and replaces
   it on the designer's word. Shapes the part names are added by name; a
   shape it names that the config lacks is said before anything changes.
   Open stays for whole configs, and refuses a partial one by naming the
   step that takes it.

**Non-goals.** No merge of two whole configs. No import from an address.

**Tests.** `cnb-config-io-tests.js` (or the file as it is named) for the
import's rules; a UAT driver for the button at each step, the refusal
and the undo. Suites `cnb-unit` and `cnb-uat`, whole.

### Session 119: The guide for an AI, and the examples named

**Why.** The guide an AI is given today teaches a palette that was
removed, and leaves the checking to a person in the page. With the
schemas and the command it can say the whole loop. No release.

1. Register.
2. **`docs/playbook/ai-assisted-workflow.md`, written again**, at the
   address the README links: what to give the AI (the schemas, the
   examples' index, this guide, by their addresses); the loop (write the
   config or one part, with `$schema`; `validate`; read the findings;
   correct; `render` and look, or have the person look; `export`); one
   prompt for each part, in the registry's order and words (session 61,
   design §9.3), and one for a whole notation from a description, each
   run in the session against the schemas with the result kept as an
   example; what an AI without a terminal does (writes the part, the
   person uses *Import this part…*, and the page says what is wrong);
   and what it should not invent (a palette, a key the schema lacks).
   Nothing in it names a removed feature: a test searches it for the
   names session 37 and later sessions removed.
3. **The examples' index**, `cnb/assets/examples/README.md`, and the same
   on the site: each gallery config, each reference notation and the
   tutorial's config, with a line on what it shows (its staff, its
   heads, what is unusual in it) and its address, so an AI can pick the
   nearest one to start from.
4. **`llms.txt`** at the site's root: what the Configurator is, in three
   lines, and the addresses of the guide, the schemas, the examples'
   index, the command's section of the README and the page on the
   Trainer's site that joins the four tools. The workflow publishes it.
5. **The playbook's walkthrough**
   (`docs/playbook/notation-builder-playbook.md`), which the README says
   predates the stepped page: its steps are brought to the page as it
   is, or it gives way to the tutorial and says so, whichever is less;
   the report says which.

**Non-goals.** No MCP server and no packaged skill: the guide, the
schemas and the command are what any AI can use. No change to the page.

**Tests.** A test that every address the guide, the index and
`llms.txt` name is a file the site's assembly holds or a page of a
companion's repository named in full; that every command in the guide
runs. Suites `cnb-unit` and `cnb-uat`, whole.

### Session 120: The contracts, each in one place

**Why.** Three programs read what this one writes or wrote: the
importer reads the toolkit's SVG, the engine reads the export, and the
Trainer reads the config. The first is described in a README section and
a source file's header, the second in two documents and two stale
copies, the third nowhere. No release.

1. Register.
2. **The LilyPond export, one document.**
   `docs/CNB-LY-EXPORT-SPEC.md`, whole, at the version the exporter
   writes: 1.2 and 1.3's additions joined, with every setting the
   exporter writes today and the engine reads, found by comparing the
   exporter's output for every fixture with the document and with the
   engine's README (*Configuration Model*, *Registration API*, *Engine
   Settings*). The two older files become one line each that points to
   it. The engine's session 60 and the toolkit replace their copies of
   1.2 with the same pointer; this session tells them the address.
3. **What the Trainer reads**, `docs/trainer-contract.md`: the parts of
   the config the Trainer's loader
   (`packages/core/src/pack/notation.ts` there) uses, what it ignores,
   and the shared fixture (`cnb/fixtures/lines-beyond-the-staff.json`)
   and what it fixes; written from the Trainer's code at its current
   release and checked against it by the Trainer's own test where one
   exists.
4. **What the importer reads**: the README's *End-to-end* step 1 and the
   header of `cnb/ui/svg-importer.js` agree with the toolkit's
   `docs/glyph-svg-format.md` (its session 19) and link to it as the one
   statement of the format; where the importer reads less or more than
   that page says, the difference is written in both repositories'
   reports.

**Non-goals.** No change to the exporter, the importer or the config.

**Tests.** `cnb-lilypond-tests.js`: every setting name the exporter can
write appears in the one document, and every setting the document names
is written by some fixture or is marked as read by the engine alone.
Suites `cnb-unit` and `cnb-uat`, whole.

### Session 121: Contributing, CI, and a word for a visiting AI

**Why.** Nothing tells a person how to contribute, how the maintainer
would have the work done (the operator's word of 2027-01-01: with
dabbler-ai-orchestration or its equivalent, strongly preferred and not
required), or that the code may be cloned and taken elsewhere; the
README says development runs as Dabbler sessions; no test runs on a pull
request; and a visitor's AI that opens the repository reads `AGENTS.md`
and takes itself for the orchestrator. The Music Glyph Toolkit has its
guidelines already (`../inkscape-music-glyph-toolkit/CONTRIBUTING.md`),
and the operator's word of 2027-01-01 is that this repository's are
modelled on them. No release.

**Before it starts**, the operator: turns GitHub Discussions on for the
repository; gives the address the Code of Conduct names for reports; and
confirms or changes the rule for outside pull requests proposed in
step 2.

1. Register.
2. **`CONTRIBUTING.md`**, modelled on the Music Glyph Toolkit's
   (`../inkscape-music-glyph-toolkit/CONTRIBUTING.md`): read it first,
   and keep its sections, their order, their headings and its manner,
   with a list of them at the top. *Where to ask, and where to report*
   (Discussions, Issues, `SECURITY.md`, the Code of Conduct); *The
   licence: CC0 1.0*; *Setting up*; *Running the tests*, a table of the
   suites in `dabbler.yaml`, each with what it covers and its command;
   *Adding a test*; *How the maintainer would have the work done*; *A
   pull request from outside*. What differs is what this repository is:
   how to set up (Node, no build step), run
   `npm test` and `npm run uat` with what the UAT needs, and add a test
   beside the file it tests. That the licence is CC0 1.0, with the
   bundled fonts and glyphs under their own, so a contribution is given
   to the public domain and anyone may clone the code and build
   something else from it, with no permission asked.
   **How the maintainer would have the work done**, a section of its
   own, worded as the toolkit's is, in the operator's
   words of 2027-01-01: the maintainer strongly prefers that a
   contributor work with dabbler-ai-orchestration, linked, or with
   something equivalent, which is to say something that ensures three
   things: all work is cross-verified by another AI agent, one that did
   not write it; all work is covered by automated tests; and all work is
   sufficiently documented. It is a strong preference and not a
   condition: a contribution made another way is still read, and is held
   to the same three things. That `AGENTS.md`, `dabbler.yaml` and
   `docs/sessions/` are how this repository does it, and what each is
   for. That the maintainer is happy to help any developer get set up
   with dabbler-ai-orchestration, and where to ask (Discussions).
   **Proposed rule for a pull request from outside:** it is opened
   against `main` and says how its work was cross-verified, which tests
   cover it and which documents it changed; CI runs the unit suite, the
   maintainer runs the UAT, reviews it and merges it between sessions,
   and a change too large to review in one reading is asked for in
   parts. A change that alters what the tool does also says so in the
   changelog and in the document that describes it. This repository's
   one section more than the toolkit's: a short map of the source
   for a newcomer: `cnb/src`, `cnb/ui`, `cnb/cli`, `cnb/schemas`, the
   fixtures and the tests.
3. **`CODE_OF_CONDUCT.md`**, the Contributor Covenant 2.1, with the
   operator's address for reports. **`SECURITY.md`**, short: the page
   runs in the browser and sends nothing; how to report a fault
   privately. Each follows the toolkit's file of the same name where it
   fits.
4. **`.github/`**, after the toolkit's (`ISSUE_TEMPLATE/fault.yml`,
   `idea.yml` and `config.yml`, `pull_request_template.md`,
   `workflows/tests.yml`): issue forms for a fault (the browser, the
   config, what happened) and for an idea or a notation to support, with
   blank issues off and links to Discussions and the security policy; a
   pull request
   template, which asks the three things of step 2 (how the work was
   cross-verified and with what, the tests that cover it, the documents
   changed) and has the contributor dedicate the change under CC0 1.0;
   and a workflow, apart from `pages.yml`, that runs
   `node cnb/tests/run-tests.js` on every pull request and every push to
   `main`.
5. **`AGENTS.md`, outside the managed fence**, and `CLAUDE.md`: a
   paragraph for an AI that was not started by Dabbler. It is not the
   orchestrator; to make a notation it reads
   `docs/playbook/ai-assisted-workflow.md`; to contribute it reads
   `CONTRIBUTING.md`. The check is that `dabbler bootstrap` leaves the
   paragraph where it is.
6. **The README**, which is over 900 lines: it opens with what the tool
   is, the two ways to use it, the three companions and the page that
   joins the four; the sentence on Dabbler sessions gives way to the
   preference of step 2 in a sentence and a link to `CONTRIBUTING.md`;
   and what is a maintainer's moves to
   `docs/maintaining.md`, linked, nothing lost.

**Non-goals.** No change to the page or the command. No UAT in CI: its
browsers are per machine.

**Tests.** The workflow's command is the suite's own, compared by a test
with `dabbler.yaml`; every link in the README and the new files leads
somewhere. Suites `cnb-unit` and `cnb-uat`, whole.

### Session 122: The changelog and version 1.7.0

**Why.** 1.7.0 is the schemas, the command, *Import this part…*, the
guide for an AI, the contracts and the community files. Proposed as
1.7.0, a minor version: all of it is added and no config breaks. No
release: the next session publishes.

1. Register.
2. `CHANGELOG.md`'s "1.7.0 (unreleased)" is written and dated, and says
   which engine an export needs and which `render --engrave` needs;
   `version.json` and the page's version say 1.7.0.
3. `dabbler packaging --rehearse`, and the archive's list read: the
   schemas, the command, the guide and the community files in.

**Non-goals.** No feature work.

**Tests.** Suites `cnb-unit` and `cnb-uat`, whole, as before a release.

### Session 123: Release 1.7.0 (release: 1.7.0)

The framework packs and publishes what is on the trunk. The site, with
`/schemas/` and `llms.txt`, is deployed by the `v1.7.0` tag.

**After it:** the operator opens
`https://configurator.darndestdabbler.org/schemas/1.0/config.schema.json`
and `https://configurator.darndestdabbler.org/llms.txt`; the Trainer's
session 143 may then name this release's addresses.

---

## 1.7.1: a rule that leaves out its durations or keys (sessions 124–125)

### Session 124: A rule that leaves out its durations or keys

**Why.** A notehead rule whose `match` leaves out `durations` or `keys`
matches no note: it opens, imports and validates without a word, and does
nothing. The schema says so, but a person or an AI that writes only
`"pitchClasses": "all"` means every duration and every key, and the Advanced
rule editor already reads it that way, so the same file is drawn one way on
the canvas and shown another in the editor. Found in session 118, whose own
test file fell into it; the operator asked for the fix on 2027-01-01.
Proposed as **1.7.1**, a patch: one fault mended and nothing added. No
release: the next session publishes.

1. Register.
2. **Left out means all.** `match.durations` and `match.keys`, left out, are
   `"all"`: in `CNBConfig.resolveNotehead`, and written into the rules when a
   config is opened (`CNBConfigIO.mergeLoaded`) or a part imported
   (`readPart`), so that the look table, the notehead designs, the rule
   editor and a save all read the same rule. An empty list still matches
   nothing, as it says.
3. **`match.pitchClasses` left out still matches nothing**, and the checks
   now warn, naming the rule: which notes a rule is for is not guessed. The
   warning does not block the export.
4. **The words.** The descriptions of the three settings in
   `cnb/schemas/1.0/noteheads.schema.json`; the architecture plan §4.5; the
   AI guide where it shows a rule. The schema accepts and refuses what it
   did, so its address and version stay.
5. **The changelog and the version.** `CHANGELOG.md` gains 1.7.1, dated: a
   rule that did nothing for this reason now applies, so a config written by
   hand may look different, and the engine an export needs is 1.7.0's.
   `version.json`, the one place the product's version is kept, says 1.7.1.
   `dabbler packaging --rehearse`, and the archive's list read.

**Non-goals.** No change to what a rule saved by the Configurator does: it
writes all three. No change to the rule editor or to the order rules apply.

**Tests.** `cnb-config-tests.js`: each of the two left out, both, an empty
list, and the warning for `pitchClasses`. `cnb-config-io-tests.js`: opened
and imported, the rules carry `"all"`. `cnb-lilypond-tests.js`: a config
with them left out exports as the same config with them written; every
export baseline is byte-identical. `uat-import-part.mjs`: the noteheads
file leaves both out, and the canvas takes its colour. Suites `cnb-unit`
and `cnb-uat`, whole, as before a release.

### Session 125: Release 1.7.1 (release: 1.7.1)

The framework packs and publishes what is on the trunk. The site, with the
schema's new words, is deployed by the `v1.7.1` tag.

**After it:** the operator opens
`https://configurator.darndestdabbler.org/schemas/1.0/noteheads.schema.json`
and sees that `durations` and `keys`, left out, mean all.

---

## 1.7.2: Oval-4-48 on the 45° head (sessions 126–127)

### Session 126: Oval-4-48 on the 45° head

**Why.** The operator, 2027-01-01, in the Trainer: Oval-4-48's heads are
far too big, and should be at 45°. Session 107 built it on the 30° head at
4⁄3 of its size, 4.25 semitones tall and 6.00 wide, the widest head of the
nine, as the mock-ups of 2026-12-21 had it; only Oval-4-369 and Oval-3-3579
took the head narrowed until it is as wide as it is tall (the `Oval-45`
files). Oval-4-48 now takes Oval-4-369's head, 4.25 tall and 4.25 wide, on
its own staff. Proposed as **1.7.2**, a patch: one reference notation's head
changed, and nothing added to the Configurator. No release: the next
session publishes.

1. Register.
2. **The notation.** `cnb/fixtures/oval-4-48-config.json` carries the
   shapes `oval-4-narrow-split` and `oval-4-narrow-backslash`, each with
   both sets of anchors, exactly as `oval-4-369-config.json` has them, in
   place of `oval-4-split` and `oval-4-backslash`, and its notehead rules
   name them. Its words in `meta` say ovals as wide as they are tall. The
   staff at ±4 and 8, C's ledger for B, C and C♯, the four colours by
   three fills, the false hollows, the clef, the key signature, the time
   signature and everything else in the file stay as they are. Two heads a
   major third apart still just touch.
3. **What is made from it**, made again: `oval-4-48-export-baseline.ly`,
   `joy-to-the-world-oval-4-48.ly` and `sheet-oval-4-48.ly`; the
   reference-notation pictures and PDFs under
   `docs/reference-notations/oval-4-48/`, both stem places; the example
   the site serves as `reference-notations/oval-4-48.json`; and
   `lines-beyond-the-staff.json` where Oval-4-48's head enters it. Where
   a sheet's column or overlap is set by the head's width
   (`engrave-reference-sheets.mjs`), Oval-4-48 takes what Oval-4-369 has.
   No other notation's file changes by a byte.
4. **The words.** `README.md`'s table (4.25 tall, 4.25 wide) and its
   paragraphs on the narrowed head; `cnb/assets/examples/README.md`;
   `docs/reference-notations/README.md`; `docs/maintaining.md` where it
   says which notations take which oval.
5. **The changelog and the version.** `CHANGELOG.md` gains 1.7.2, dated:
   Oval-4-48's head is narrower, so a score engraved from the new example
   looks different, and a config someone saved from the old one keeps the
   wide head it carries. `version.json` says 1.7.2.
   `dabbler packaging --rehearse`, and the archive's list read.

**Non-goals.** No change to any other reference notation. No change to the
Configurator's code, the schemas or what an export needs of the engine. The
wide heads `oval-4-split.svg` and `oval-4-backslash.svg` stay in
`cnb/fixtures/heads/`, used by no notation. No new name: it is still
Oval-4-48.

**Tests.** `cnb-config-tests.js`: Oval-4-48's row has the head as wide as
it is tall, and its shapes equal Oval-4-369's. `cnb-lilypond-tests.js`:
the new baseline, and every other export baseline byte-identical.
`cnb-ledger-set-tests.js`, `cnb-card-tests.js`, `cnb-svg-importer-tests.js`
and `cnb-schema-tests.js` hold with the new file. Suites `cnb-unit` and
`cnb-uat`, whole, as before a release.

### Session 127: Release 1.7.2 (release: 1.7.2)

The framework packs and publishes what is on the trunk. The site, with the
new example and pictures, is deployed by the `v1.7.2` tag.

**After it:** the operator opens
`https://configurator.darndestdabbler.org/assets/examples/reference-notations/oval-4-48.json`
in the Configurator and sees the narrow head; the Trainer then builds its
packs from `v1.7.2` in a session of its own.

---

## After 1.7.2: upkeep (sessions 128–129)

Session 128 is from the operator's request of 2027-01-01, in a consult on
his blog post about the four tools, on the day it went live with links
that lead here; session 129 is from what session 128 left open.

### Session 128: The Trainer as it is, in the README

**Why.** The README's table of companions calls the Trainer "a work in
progress: an app for the phone and the web that reads the same
configuration [...] and drills a student a bar or two at a time, above a
piano keyboard or a mandolin fretboard". Session 86 wrote that before the
Trainer's 1.0.0. At its 1.1.0 it is released, and teaches four instruments
(mandolin, piano, soprano recorder and ukulele) and Touch, an instrument on
the screen, through a training program, songs and a teacher's own programs.
The sentence under the table calls
`https://notationtrainer.darndestdabbler.org/guide/` the guide to the four
tools; the page there that takes a reader through them is
`https://notationtrainer.darndestdabbler.org/guide/make-your-own.html`,
*Make your own notation and lessons*. No release: nothing in the
Configurator or on its site changes, and the next release's archive carries
the words.

1. Register.
2. **The Trainer's row.** Read the Trainer's `README.md`, in its
   repository beside this one or on GitHub, for what it does now. The row
   drops "a work in progress" and says what the Trainer does in one
   sentence that names no count of instruments or notations, so it does
   not go out of date at the Trainer's next release. It keeps its link to
   `docs/trainer-contract.md`. Proposed: "an app for the phone and the web
   that reads the same configuration ([which parts of it](docs/trainer-contract.md))
   and teaches a student to play from the notation on their own
   instrument: each bar is heard and then played, with the fingering shown
   on a picture of the instrument".
3. **The guide's link.** The sentence under the table links *Make your own
   notation and lessons* at its own address, as the page that takes a
   reader through the four tools.
4. **The same words elsewhere.** Look through `README.md` (the diagram
   under *Four projects* among it), `CONTRIBUTING.md`, `docs/playbook/`,
   `docs/maintaining.md`, `cnb/assets/examples/README.md` and the site's
   `llms.txt` for another description of the Trainer or another link to
   the guide as the four tools' page, and bring each into line.

**Non-goals.** No change to the Configurator's code, the schemas, the
fixtures or the site's pages. `docs/trainer-contract.md` says that it
describes the Trainer's 1.0.0 and was checked against it: bringing it to
1.1.0 means reading the Trainer's loader again, which is a session of its
own if the operator asks for it; this one says in its close-out whether
the page still names 1.0.0. No changelog entry and no new version. Nothing
is written in the Trainer's repository.

**Tests.** `contributing-tests.js` already holds the README's links and
`ai-assisted-workflow-tests.js` its anchors; no new test, since one that
named the row's words would only repeat the file. Suite `cnb-unit`, whole.

**After it:** the operator opens the README on GitHub and follows the
guide's link to the page with the four tools.

### Session 129: What the Trainer reads, at its 1.1.0

**Why.** `docs/trainer-contract.md` says that it describes the Trainer's
1.0.0 and was checked against it in session 120, links the loader at the
`v1.0.0` tag, and says that the Trainer's copies of the fixture and the
nine configs came, for 1.0.0, from the Configurator's 1.5.0. The Trainer
released 1.1.0 on 2027-01-01, and session 128's close-out left the page
as an open item; the operator asked for this session the same day, in a
consult in the Trainer. Between the Trainer's `v1.0.0` and `v1.1.0`,
`packages/core/src/pack/notation.ts` and its test did not change by a
byte, so the three tables are expected to stand; its
`packages/core/fixtures/SOURCES.json` now names the Configurator's
`v1.7.2`, and its copy of `lines-beyond-the-staff.json` is the file this
repository holds today. The gallery's files have changed here since the
page was checked, so its counts are taken again. No release: nothing in
the Configurator or on its site changes, and the next release's archive
carries the page.

1. Register.
2. **The Trainer at `v1.1.0`.** Take the Trainer at its `v1.1.0` tag, from
   the repository beside this one or from GitHub, into
   `.dabbler/scratch/`, and write nothing in the Trainer's own
   repository. Confirm that `notation.ts` there is the file `v1.0.0` has.
   Read what else between the two tags reaches a config (`pack.ts` beside
   the loader gained a notation opened from a file): where the Trainer
   now reads, refuses or ignores a setting differently, the tables say
   so, and where nothing does, they stay as they are.
3. **How the page was checked, done again.** The Trainer's tests of its
   loader and of the shared fixture, run at the tag. Its loader over the
   nine reference configs, the default config, `sized-config.json`, the
   gallery's 18 files and the AI guide's examples, as they are in this
   repository today: what loads, what is refused and for which reason,
   counted. Its drawing against this repository's fixture, every pitch.
   *How this page was checked* carries the new counts, and says that the
   fixture is the one the Trainer holds, in place of "which has changed
   since 1.5.0", if that is what is found.
4. **The page's three places.** It describes the Trainer's **1.1.0**, and
   was checked against it on the session's date, with the session's
   number. The loader's link goes to `blob/v1.1.0`. The shared fixture's
   paragraph says that the copies, for 1.1.0, came from 1.7.2. The
   Configurator's own 1.1.0, where a palette is named, stays.
5. **The same words elsewhere.** Look through `README.md`, `CHANGELOG.md`,
   `CONTRIBUTING.md`, `docs/maintaining.md`, `docs/playbook/` and the
   site's `llms.txt` for the Trainer's 1.0.0 named as its current
   release, or a link into the Trainer at `v1.0.0`, and bring each into
   line. A changelog entry that records what was true at its own release
   stays as written.

**Non-goals.** No change to the Configurator's code, the schemas, the
fixtures, the gallery or the site's pages. Nothing is written in the
Trainer's repository: where the Trainer is found to refuse or misread a
config it should take, the close-out says so, for a session there. No
changelog entry and no new version.

**Tests.** `contributing-tests.js` and `ai-assisted-workflow-tests.js`
hold the links and anchors that lead to the page; no new test, since one
that named the page's version would only repeat the file. Suite
`cnb-unit`, whole.

**After it:** the operator opens `docs/trainer-contract.md` on GitHub and
follows the loader's link to the Trainer's `v1.1.0`.

---

## Toward 1.7.0

*(Numbered on 2027-01-01 as sessions 116–123 above: the schemas are
session 116, the command 117, the partial import 118 and the guide's
prompts 119. The item below is kept as it was written.)*

### Published schemas and partial configs

**Why.** With a published schema for each part of a config, a designer can
have an AI write that part and import it (operator, 2026-11-08).

1. Register.
2. One JSON Schema for each component (noteheads and their rules, staff
   and ledgers, clef, key signature) and one for the whole config,
   versioned, in the repository and on the site at stable addresses. A test
   holds the schemas and `CNBConfig.validate` to the same answer for every
   fixture, every gallery config and a set of bad samples.
3. Open imports a partial config into its own section, says what it will
   change first, and validates it as any config is. *(Session 61, design
   §9.2: "Import this part…" at each editing step, shapes added by name;
   Open stays for whole configs.)*
4. The AI-assisted workflow guide gains a prompt for each component, with
   the schema's address. *(Session 61, design §9.3: one prompt per step, in
   the registry's order and words.)*
5. *(Added in session 61, design §9.4.)* `node cnb/cli/cnb.mjs` with
   `validate`, `export` and `render` (to an image, through the UAT's server
   and Chromium), for an agent working in the repository.

### ~~Heads that just touch, in one column~~

*(Done in session 111, 2026-12-24, with engine 1.14.0:
`engine.collisionSemis`, LY spec 1.3.33 §5.9. The operator chose 3 for
Oval-4-369, Oval-4-48, Kite 4-369 and Heart-4-369, so their minor thirds
stack and overlap.)*

*(Found in session 107; engine work first. Scheduled 2026-12-24: the
engine's sessions 56 and 57, then session 111 here.)* An oval notation's heads just
touch at its own interval, and a chord should stack them in one column. It
does on Oval-4-369 and Oval-3-3579 only. Two causes, both measured on engine
1.13.0:

- `cnb:collision-threshold` has no effect from an export: the engine's
  `cnb/layout.ly` reads it when the engine is included, before the export
  sets it. Read live, the 1 that Oval-2-3579 and Oval-3-48 already carry
  stacks their heads and still parts closer ones.
- LilyPond takes whole half staff spaces only, so on Oval-3-369 and
  Oval-4-48 no value stacks heads their own interval apart and parts those a
  semitone closer. The engine would need its own comparison.

### Kite 4-369's notation label

**Why.** The operator, 2026-12-24, reviewing session 112's pictures: Kite's
scores are labelled "Kite 4-369 (Procedure)", from its config's
`meta.notationLabel`, where every other reference notation is labelled with
its name.

1. Register.
2. `cnb/fixtures/kite-4-369-config.json`'s `notationLabel` is
   "Kite 4-369", its export baseline follows, and
   `node cnb/fixtures/engrave-reference-sheets.mjs` engraves its Joy to the
   World again. The file suffix stays.

### Anchor points marked in the SVG

**Why.** The operator, 2026-12-20, reviewing session 100's mock-up: a
clef's or a time signature's anchor point, the point that sits on its
pitch, is better set where the symbol is drawn, in Inkscape, as its stem
attachments are, than picked in the Configurator. The operator will mark
the anchors of every built-in clef and time signature.

1. Register.
2. The music-glyph-toolkit's Inkscape extension marks an anchor point
   with a crosshair (a plus sign) whose `id` is `anchor`, as it marks the
   stem attachments; a task in that repository's plan.
3. The importer (`cnb/ui/svg-importer.js`) reads it for a clef and any
   imported symbol, as the symbol's reference point, at its crosshair's
   center, through the element's transforms. Without one an imported
   clef's anchor is the bottom of its box (today its center), and a
   time signature's the bottom, as session 100 sets it.
4. The built-in clefs' and the digits' SVGs carry the operator's marked
   anchors, and the preview and the export follow, with an engine round
   trip.

---

## After 1.1.0: work the records defer

Larger items that the v1 session sets (001–014), the gallery survey and
sessions 1–4 deferred, still open on 2026-11-07. None is scheduled. Each is
a feature or a research task that needs its own design, or a decision from
the operator, before it becomes numbered sessions; most serve the
full-gallery goal (`docs/research/gallery-survey/reproduction-report.md`,
"Strategic note"). Release versions are proposed when they are planned.

- **Export what engine session 24 adds** (operator, 2026-11-07): once the
  engine anchors a text clef, pads the clef gutter on both sides and picks
  the key-signature octave per tonic under a pitch axis, the exporter
  writes the new settings and LY spec §5.4d and §5.5 drop their "known
  divergence" notes. Needs that engine release first.
- **A summary of the notation** (operator, 2026-11-18; session 77): beside
  the LilyPond export, a page (HTML, or PDF) that documents a notation: its
  staff, ledgers, noteheads and their rules in words
  (`CNBNoteheadInference.ruleLines`), clef and key signature, with
  pictures. It replaces the Noteheads step's Rules list, removed in session
  77.
- **Labelled breve bars in the toolkit** (operator, 2026-11-17; session 74,
  `docs/planning/notehead-duration-design.md` §11): the music-glyph-toolkit
  sizes a glyph by its whole height, so a breve's bars take the semitone
  height and its head comes out too small. The toolkit labels the bars and
  reads the height from the head, and the importer
  (`cnb/ui/svg-importer.js`) joins them. The built-in breve uses the
  operator's workaround meanwhile.
- **Conventional noteheads as one choice** (operator, 2026-12-21): an
  option that takes LilyPond's conventional noteheads and stem positions
  whole, the designer still setting size, pitch point and colour but not
  shape or hollowness. Sol and Argon advised keeping it apart from the
  minim stem points, which stay, as optional (session 104). Needs its
  own design.
- **Off-key marking** (architecture §11 question 4; sets 005, 010): draw
  the mark in the preview and export it. The engine already takes it
  (`cnb:register-off-key-mark!`, the `off-key-mark` field). Key rows in
  the card collection (architecture §5 Module 10, "future") are likely
  part of it, since a mark depends on the key.
- **E3, stem and duration devices** (`enhancement-requirements.md` E3):
  several stems, auxiliary stems, new flags, direction-dependent ticks.
  Configurator and engine; blocks Tier-2 records 20, 22, 29, 34, 36, 38
  and 40. A program of its own.
- **E4, accidental marks** (E4; records 4, 27, 29). Configurator and
  engine; may share machinery with off-key marking.
- **Key signatures made of custom symbols, in the Clairnote style** (set
  010 s2 notes D11, D12 and its design consult; record 40). The engine
  backlog §2.3 says to reopen a mark-list rendering hook when this is
  scheduled. *Planned since 2026-11-08 as session 42 and on; since
  2026-11-09, 44 and on; since 2026-11-10, 46 and on; since 2026-11-11,
  designed in session 47 and built in sessions 48–51, the mark-list hook
  being engine session 30; Clairnote's tailed marks, through the
  key-signature editor designed in session 53, in sessions 54–56.*
- **Gallery fidelity** (`reproduction-report.md`):
  - Gap A, a ledger rule that hides a ledger when a staff line lies between
    it and the note, which would let the Clairnote SN/DN, Chromatic Lyre
    and AxLoMaFi fixtures drop their trimmed trigger lists (preview only);
  - Gap C, the Hass notehead's vertical offset, perhaps now possible with
    session 22's sizes and session 24's nudges (test that first);
  - Gap D, polished glyph SVGs for the Hass, AxLoMaFi, Schoenberg,
    Trilinear and Jazz-oval fixtures, and their real sizes through
    `heightSemis` (operator assets);
  - a configurable dash pattern for staff and ledger lines (preview only);
  - the 21 provisional verdicts of feasibility matrix §5 and per-system
    reproduction fixtures for records 32–40 (sessions 1–4 carried this
    forward).
- **Limits kept on purpose**, listed so they are not mistaken for
  backlog: invariants I1, I3, I4 and I5, non-monotonic axis maps (PA-8),
  mixed-offset chords across pitch classes, record 7's grouped far-side
  ledgers, and a glyph-internal clef anchor attribute (the float top anchor
  covers every surveyed clef). Session 34 retired two: the in-gap ledger
  difference (the ledgers export, LY spec 1.3.9 §5.7) and architecture §11
  question 8 (the preview draws the engine's stem).
