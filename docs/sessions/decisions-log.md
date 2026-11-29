# Decisions log — sessions

Every decision, human or AI, in order, with who made it and what it was.

**Written by `dabbler` as a fold of `activity-log.json`.**
Hand edits are overwritten by the next append. The record is the log;
this page is one view of it.

---

## Session 83 — Investigating Oval-4-3579, and 45deg-369 renamed Oval-4-369

### D1 · 2026-11-29 · Operator · Session 83's fixture is Oval-3-3579, not Oval-4-3579: the mockup's heads are 3 semitones tall, as intended

Session 83's plan named the operator's third sample notation Oval-4-3579 and
asked step 4 to check it in as a fixture if step 2 settled its rotation.
Step 2 measured the operator's mockup (`Oval-4-3579-Notation.svg`, checked in
under `docs/planning/oval-4-3579-mockups/`): its ovals are 3 semitones tall,
not 4. In the decisions step (2026-11-29) the operator answered that this is
as intended, and that the mockup "should have been labelled Oval-3-3579". For
a head an odd number of semitones tall, the pitch sits 2/3 of the way up the
head. The operator also chose the rotation, 45 degrees with axes 1.42 : 1,
and the ledgers as drawn (C takes B's ledger, C♯ its own).

So the fixture session 83 checks in under step 4 is **Oval-3-3579**
(`cnb/fixtures/oval-3-3579.svg`, `oval-3-3579-config.json`,
`oval-3-3579-export-baseline.ly`, `joy-to-the-world-oval-3-3579.ly`), and no
Oval-4-3579 fixture is to be made. A 4-semitone fixture would contradict the
operator's drawing and decision. Downstream, the trainer
(`chromatic-notation-trainer`, its session 24) takes Oval-3-3579 and
Oval-4-369 from this session.

The operator confirmed this record of the decision on 2026-11-29, when
verification round 3 asked for a formal amendment. The step's files were
renamed on the record with `dabbler session plan amend`. The session plan's
step 4 and the investigation's Decisions section
(`docs/planning/oval-4-3579-investigation.md`) say the same.
