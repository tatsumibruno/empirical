# Levels in detail

## micro

**When:** all four triage answers are yes.

**Flow:** H/E/A block → baseline → change → same assert → one notebook line.

**Example — add a field to an endpoint with a clear spec (Node/Express):**

```
empirical: micro — spec is explicit, route test exists
H: Adding `createdAt` to the GET /orders/:id serializer exposes it in the response
E: add `createdAt: order.createdAt.toISOString()` in serializeOrder()
A: npm test -- orders.get.test.js → "includes createdAt" passes
Baseline: A failed before E? ✅ (test added first, failed with "expected undefined")
```

**Example — known off-by-one (Java/Spring):**

```
empirical: micro — stack trace points to the loop, unit test reproduces it
H: Pagination skips the last item because the loop uses `< size - 1`
E: change the bound to `< size`
A: ./mvnw test -Dtest=PageServiceTest#lastItemIncluded → passes
Baseline: A failed before E? ✅
```

## standard

**When:** one or two triage answers are no. Typical: the cause is unknown but there is a cheap way to reproduce it; or the cause is known but there is no assert yet.

**Flow:** observing → inquiry (only if the filter fires) → forming-hypotheses (one main hypothesis) → designing-protocol (freeze) → running-experiment → analyzing-results → lab-notebook (`EXP-NNN` file + index line).

**Example triggers:**
- "Some orders are missing from the nightly report" — cause unknown, a query can count them.
- "Consumer lag on the `payments` Kafka topic grows after deploy" — reversible, measurable, but several possible causes → standard; if competing causes stay alive after observing, escalate to full.

## full

**When:** three or more no's, or the change is irreversible (data migration, deleting records, public API contract), or uncertainty is high (intermittent failures, multiple components, no reproduction).

**Flow:** standard, plus:
- 2–4 competing hypotheses, each with what would distinguish it from the others.
- Bisection across stage boundaries (`empirical:designing-protocol` → `bisection.md`).
- Blind peer review before concluding (`empirical:peer-review`).

**Example triggers:**
- "The ETL sometimes loses a batch after a retry" — intermittent, multi-stage, infra involved.
- "Backfill 2M rows with the new pricing rule" — irreversible.

## Escalation

| Signal | Action |
|---|---|
| micro baseline did not fail (bug not reproduced) | → standard |
| micro assert fails twice after changes | → standard |
| standard hypothesis refuted | → observe again; second refutation → full |
| standard: competing hypotheses survive observation | → full |
| Discovered the change is irreversible | → full immediately |

Carry the learning: the new experiment file starts with the refuted hypotheses and the evidence against them.

**Local escalation:** in a multi-step task (e.g., a feature with five parts), escalate only the part that failed. The rest stays micro.

**Never de-escalate mid-experiment.** Finish the current experiment at its level, then triage the next one fresh.

## User override

- "just do it", "no ceremony", "skip the method" → micro (or no notebook line if they insist). Record `override: user` in the notebook when you do log.
- "full mode", "be rigorous" → full, even if triage says micro.

## Negative control

Simple, well-specified work must not trigger ceremony. If you find yourself writing an experiment file for "rename this variable" or "add a column the ticket fully specifies", you are over-applying the method. Stay micro.
