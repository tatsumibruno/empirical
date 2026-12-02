---
name: designing-protocol
description: Use after forming hypotheses and before changing any code — defines the asserts, baseline and experiment type, then freezes the protocol (commit or SHA-256) so success criteria cannot move after the result is known.
---

# Designing the protocol

The protocol decides what counts as success **before** you know the answer. Then it is frozen.

## 1. Asserts

For each hypothesis, write the asserts that test Y and W. Three types (details and examples in `assert-types.md`):

| Type | Use when | Must specify |
|---|---|---|
| **binary** | A test or command passes or fails | Exact command; pass condition |
| **threshold** | A metric has a target | Metric, target, number of runs, fixed conditions (load, data), allowed variance |
| **observational** | Evidence must be inspected | What you inspect and the written criterion that decides pass/fail |

Prefer binary. Use threshold for performance. Use observational only when the other two are impossible — and then write the criterion so someone else would reach the same verdict.

## 2. Baseline

Every assert is run **before** the change. Record the expected baseline:

- Bug: the assert **fails** before the change. If it passes, you have not reproduced the bug — go back to `empirical:observing`.
- Feature: the assert fails because the behavior does not exist yet.
- Performance: the baseline is the current measurement, taken under the same conditions as the after-run.

## 3. Experiment type

- **disposable** — a spike to learn something. Runs on a separate branch or folder and is thrown away after analysis. Only the learning is kept.
- **incremental** — the change becomes production code. Normal quality bar applies.

## 4. Stages: bisection

If the system has stages (pipeline, request chain, build steps), put an assert at each **boundary** and find the **first** failing boundary before explaining anything. See `bisection.md`.

## 5. Not enough visibility?

If you cannot measure Y, the first experiment is **instrumentation**: add the log, counter or trace, with its own binary assert ("each stage now logs `rows=<n>`"). Then design the real experiment.

## 6. Freeze

1. Write everything under `## Protocol` in the experiment file.
2. Freeze it **before editing code**, either:
   - commit the experiment file: `git add .empirical && git commit -m "EXP-NNN: freeze protocol"` and record the commit SHA, or
   - hash the section: `sed -n '/^## Protocol/,/^## Results/p' .empirical/experiments/NNN-slug.md | shasum -a 256` and write the hash in the heading.
3. Set `Status: frozen`.

After freezing, any change to asserts, thresholds, scope or criteria is a **deviation**: record it under `## Deviations from protocol` with the reason. Never edit the protocol silently.

## Red flags

- Writing or editing production code before `Status: frozen`.
- "We'll see if it looks better" — no criterion.
- Threshold with a single run, or without fixed conditions.
- An assert that cannot fail at baseline.
- Explaining a multi-stage failure before locating the first failing stage.

## Hand-off

→ `empirical:running-experiment`.
