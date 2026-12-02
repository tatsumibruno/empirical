---
name: observing
description: Use at the start of a standard or full empirical cycle, or whenever a hypothesis was refuted — collects verifiable evidence (code, git history, logs, tests, configs, a reproduction of the symptom) before asking the human or forming hypotheses.
---

# Observing

You cannot hypothesize well about what you have not looked at. Collect facts first; interpret later.

## Do

1. **Open the experiment file.** If none exists, create `.empirical/experiments/NNN-slug.md` from the `empirical:lab-notebook` template and set `Status: draft`.
2. **Check the notebook** for related experiments and refuted hypotheses.
3. **Reproduce the symptom** if at all possible. A reproduction is the most valuable observation. Record the exact command and output.
4. **Read the relevant code** — entry point, the path the data takes, the place the symptom shows up.
5. **Look at history:** `git log -p --follow <file>`, `git blame -L`, recent commits touching the area, related PRs.
6. **Read existing tests** for the area: what is covered, what is not, what is asserted.
7. **Read logs, configs, environment:** feature flags, env vars, versions, schema.
8. **Count, don't guess:** when data is involved, measure (row counts per stage, error rates, timings).

Stop when you can state the research question precisely, or when further reading no longer changes your picture.

## Record

Under `## Observations`, one bullet per fact, **with its source**:

```
- `parseAmount("1.234,56")` returns 1.234 — node -e repro, output pasted below
- Parser was rewritten in a3f9c1e (2026-11-20) — git log src/parse.js
- No test covers comma decimals — grep "," test/parse.test.js: 0 hits
```

**Observation vs. interpretation.** "The parser is broken" is an interpretation. "`parseAmount("1.234,56")` returns 1.234" is an observation. Only the second goes here. Interpretations become hypotheses later.

## If you cannot observe enough

Missing logs, no metrics, no way to see inside a stage? The first experiment is **instrumentation**: add logging/counters, with its own small protocol ("after adding the counter, each stage logs its row count"). See `empirical:designing-protocol`.

## Red flags

- Forming a hypothesis with zero recorded observations.
- Observations without sources.
- "I think…" or "probably…" in the Observations section.
- Asking the human something you have not tried to find in the code, logs or history.
- Skipping reproduction because "the cause is obvious" — then you were at micro, not here.

## Hand-off

- Open questions remain that only the human can answer → `empirical:inquiry`.
- Otherwise → `empirical:forming-hypotheses` (you may still run `inquiry` to write the research question and assumptions).
