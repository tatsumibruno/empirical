---
name: running-experiment
description: Use once the protocol is frozen — runs the baseline, applies the minimal change that tests the hypothesis (red → green when the assert is a test), reruns the exact same asserts and records raw results without interpreting them.
---

# Running the experiment

Change as little as possible, measure exactly as planned, record what happened.

## Preconditions

- Experiment file has `Status: frozen` with a commit SHA or hash. If not → `empirical:designing-protocol`.
- You know the experiment type: disposable or incremental.

## Steps

1. **Baseline first.** Run every assert from the protocol **before** changing code. Paste commands and raw output under `## Results` → `Baseline`.
   - Bug: the assert must fail. If it passes, stop: the problem is not reproduced. Record it and go back to `empirical:observing`.
2. **Isolate disposable experiments.** `git switch -c exp/NNN-slug` or a scratch folder. Nothing from it is merged.
3. **Minimal change.** Only what the hypothesis needs. No refactors, renames or drive-by fixes; note them as follow-ups instead.
4. **Same asserts, same conditions.** Rerun exactly the protocol's commands. Paste raw output under `Results` → `After`.
5. **Set `Status: run`.**

## With automated tests (TDD)

When the assert is a test:
- Write the test first → run → **red** (that is your baseline).
- Make it pass with the minimal change → **green**.
- Run the surrounding suite to catch collateral breakage; record the result.

## Deviations

If you must change anything that was frozen — a command that turned out wrong, a threshold, the scope — **stop**, record it under `## Deviations from protocol` with the reason, then continue. A deviation is allowed; a silent one is not.

## Red flags

- Changes beyond the scope of the hypothesis.
- Editing the assert, the test or the threshold so it passes.
- Running a different command than the protocol says ("close enough").
- Summarizing results instead of pasting raw output.
- Merging code from a disposable experiment.

## Hand-off

→ `empirical:analyzing-results`.
