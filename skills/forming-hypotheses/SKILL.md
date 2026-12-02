---
name: forming-hypotheses
description: Use after observing (and inquiry) in a standard or full empirical cycle — turns observations into falsifiable hypotheses in the form "If X, then Y, measured by Z. Refuted if W", including competing hypotheses and the hypothesis that the expected result itself is wrong.
---

# Forming hypotheses

A hypothesis is useful only if an experiment can prove it wrong.

## Required format

```
H1: If <X>, then <observable Y>, measured by <Z>. Refuted if <W>.
```

- **X** — the proposed cause or change.
- **Y** — something you can observe, not a feeling.
- **Z** — the exact instrument: test, command, query, metric.
- **W** — the outcome that kills the hypothesis. Write it **before** running anything.

Example:

```
H1: If the parser treats "," as a thousands separator, then parseAmount("1.234,56") returns 1.234,
    measured by node -e 'console.log(require("./parse").parseAmount("1.234,56"))'.
    Refuted if it returns 1234.56.
```

## How many

| Level | Hypotheses |
|---|---|
| standard | **One** main hypothesis. Mention runner-ups in one line if they exist. |
| full | **2–4 competing** hypotheses. For each, state what result would distinguish it from the others. |

Full example:

```
H1: Retry re-reads from the committed offset → lost batch is the one in flight during the failure.
    Distinguished by: the lost batch id always equals the batch in flight.
H2: Retry re-reads from the start but dedup drops the batch → lost batch is the one already partly persisted.
    Distinguished by: dedup log shows the batch id as "seen".
H3: The batch is never lost; the count query excludes it.
    Distinguished by: the batch is present in the table under another status.
```

## The oracle hypothesis

Whenever the task comes with an expected result ("it should return 42", "the report should show 1,000 rows"), add:

```
H-oracle: The expected result is wrong. Refuted if the documented rule / spec / source data produces the expected result.
```

Check it against the spec, documented business rules or source data. If it survives, **do not change the code**: report the mismatch with the evidence.

## Check against the notebook

Before you commit to a hypothesis, look in `.empirical/notebook.md`. If it was refuted before, you need new evidence; cite it.

## Write it down

Record under `## Hypotheses` in the experiment file.

## Red flags

- A hypothesis that cannot fail ("refactoring will improve the code").
- No W, or W written after seeing results.
- Y that is not observable ("the system will be more stable").
- Only one hypothesis at full level.
- Skipping the oracle hypothesis when an expected value was given.

## Hand-off

→ `empirical:designing-protocol`.
