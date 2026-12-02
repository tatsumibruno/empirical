---
name: analyzing-results
description: Use after running an experiment — compares raw results with the frozen protocol, records deviations, gives a verdict (confirmed, refuted or inconclusive), reruns all checkpoints to catch a second cause, and decides the next step or escalation.
---

# Analyzing results

The protocol already decided what success looks like. Your job is to compare, not to reinterpret.

## 1. Compare

For each assert: protocol expectation vs. raw result. Use the criterion written in the protocol, not a new one.

## 2. Deviations

List every difference between what was planned and what was done under `## Deviations from protocol`. "None" is a valid entry. An undeclared deviation invalidates the verdict.

## 3. Verdict

| Verdict | When | Next |
|---|---|---|
| **confirmed** | All asserts meet the frozen criteria; W did not occur | Step 4 |
| **refuted** | W occurred, or Y did not | Record learning → back to `empirical:observing`; escalate if this is the second refutation (see `empirical:using-empirical`) |
| **inconclusive** | Variance too high, assert could not run, baseline not reproduced | **Improve the protocol**, not the interpretation. New protocol = new freeze |

At full level, do not conclude yet → `empirical:peer-review` first.

## 4. After confirming

1. **Rerun every checkpoint** — all asserts, all bisection boundaries, the related test suite. There may be a second cause.
2. **Regression fixture.** If evidence reproduced the problem (input file, request, record), turn it into a test fixture. Anonymize personal or sensitive data.
3. **Disposable experiment?** Delete the branch/folder. Write what was learned and, if needed, open the incremental experiment that implements it properly.

## 5. Record

Under `## Verdict`:

```
- Verdict: refuted
- Learnings: parse is correct for "1.234,56" when locale=pt-BR is passed; the CSV reader drops the locale header.
- Next step: EXP-004 — hypothesis on the CSV reader; carry observation about header handling.
```

Set `Status: concluded` and update the index line in `.empirical/notebook.md` with the verdict.

## Red flags

- Changing the criterion to fit the result ("well, 320 ms is basically 300").
- Calling "inconclusive" a "partial success".
- Stopping after the first green assert without rerunning all checkpoints.
- A refuted hypothesis without a learning.
- Concluding a full-level experiment without peer review.

## Hand-off

- confirmed (standard) → done; triage the next task with `empirical:using-empirical`.
- confirmed (full) → `empirical:peer-review`.
- refuted → `empirical:observing` (escalate if needed).
- inconclusive → `empirical:designing-protocol`.
