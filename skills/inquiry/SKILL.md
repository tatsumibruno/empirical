---
name: inquiry
description: Use after observing and before forming hypotheses — writes the research question, decides which questions (if any) are worth asking the human using a strict filter, and records everything else as explicit assumptions.
---

# Inquiry

Every question you ask the human costs their attention. Every assumption you make silently costs traceability. Inquiry balances both: ask only what passes the filter, and write down everything you assumed instead.

## 1. Research question

Write one precise question under `## Research question`:

- Good: "Why do orders with an empty `coupon` field disappear between `parse` and `persist`?"
- Bad: "Why is the pipeline broken?"

It must be answerable by an experiment.

## 2. The filter

For every open question, ask yourself all three:

| | Check |
|---|---|
| (a) | I **cannot** find this out myself (code, docs, logs, history, running something). |
| (b) | The answer **changes** the hypothesis or the protocol. |
| (c) | Getting it wrong is **expensive to undo** (irreversible change, wasted large effort, user-visible behavior). |

**All three yes → ask.** Any no → assume, record it, continue.

## 3. Asking

- At most **3 questions**, all **in one message**. Never drip them one at a time.
- Each question states **why it matters** and **what you will assume if they do not answer**.
- Prefer closed questions with your proposed default first.

```
Before I change the pricing rule, two things I couldn't determine from the code:
1. Should backfilled orders keep their original price? (decides whether this is a migration — irreversible). I'll assume yes, keep originals.
2. Is `coupon=""` valid input or a client bug? (changes whether the fix is in parse or in the client). I'll assume valid.
```

## 4. Assumptions

Under `## Assumptions`, for everything that did not pass the filter:

```
- Decimal separator follows pt-BR when the file header says `locale=pt-BR` — safe: README documents it, and wrong guess only affects test data.
```

Each assumption says **why it was safe** to assume. If the evidence later contradicts an assumption, that is an observation; record it and revisit the hypothesis.

## Red flags

- Asking something that was in the code, a README or the git log.
- Asking questions one at a time across several turns.
- More than three questions.
- A question whose answer would not change what you do.
- Assumptions made silently — not written down.

## Hand-off

→ `empirical:forming-hypotheses`. If you asked questions, continue with the stated defaults only where the user has had a chance to respond, or where the default is cheap to undo.
