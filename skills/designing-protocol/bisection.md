# Bisection across stages

When a system is a chain of stages, the first job is to find **where** the evidence first goes wrong — not to explain **why**. Explanations come after localization.

## Method

1. **List the stages and their boundaries.** Example pipeline: `upload → parse → rules → persist`. Boundaries: after upload, after parse, after rules, after persist.
2. **Pick one invariant you can check at every boundary.** Usually a count, a checksum or a specific record:
   - row count
   - sum of a numeric column
   - presence of a specific id
3. **Write one assert per boundary** in the protocol:
   ```
   [observational] rows after upload == wc -l input.csv - 1 (header)
   [observational] rows after parse == rows after upload
   [observational] rows after rules == rows after parse - rows explicitly rejected (logged with reason)
   [observational] rows in DB == rows after rules
   ```
4. **Run with a fixture that reproduces the problem.** Record the value at every boundary.
5. **The first boundary where the invariant breaks is the failing stage.** Everything before it is cleared; hypotheses that blame earlier stages are refuted.
6. **Recurse inside the failing stage** if it has sub-steps (functions, rules, batches).

With many stages, check the middle boundary first and halve the search space each time.

## Example

```
fixture: b2.csv (100 data rows, 7 with empty `coupon`)
after upload : 100
after parse  : 100
after rules  :  93   ← first break; 7 missing, none logged as rejected
after persist:  93
→ failing stage: rules. Next: bisect the rule chain.
```

## When you cannot see a boundary

If a boundary exposes nothing (no logs, no counts), your first experiment is to instrument it. Its protocol: "after the change, each stage logs `stage=<name> rows=<n>`" (binary: grep finds 4 lines). Only then run the bisection.

## Pitfalls

- Comparing different fixtures at different boundaries.
- Stopping at the stage where the symptom is visible (often persist) instead of the first break.
- Treating an explicit, logged rejection as a loss — or the opposite: a silent drop as an explicit rejection.
- Fixing the first break and not rerunning all boundaries: a second break may be downstream.

## Same idea elsewhere

- **Request chains** (gateway → service → DB): assert at each hop with a correlation id.
- **Kafka**: produced count vs. consumed count vs. committed offsets vs. sink rows.
- **Builds/CI**: `git bisect run <assert>` across commits.
