---
name: peer-review
description: Use at the full empirical level before concluding an experiment, or when the user asks for an independent check — sends only the research question, hypotheses, frozen protocol and raw results to the blind-reviewer subagent, and blocks the conclusion on critical findings.
---

# Peer review

Whoever designed the experiment is the worst judge of it. At full level, an independent reviewer that never saw your reasoning checks whether the conclusion follows from the evidence.

## When

- Always at **full** level, after `empirical:analyzing-results` and before `Status: concluded`.
- At any level when the user asks for a review.

## Build the review packet

Copy **only** these sections from the experiment file, verbatim:

1. Research question
2. Hypotheses (all of them, including refuted and oracle hypotheses)
3. Protocol (frozen version, with commit SHA or hash)
4. Results (raw outputs: baseline and after)
5. Deviations from protocol
6. Your proposed verdict — **one line only**, no justification

**Do not include:** Observations, Assumptions, your reasoning, chat history, or commentary on the results. The reviewer must judge from evidence alone.

## Dispatch

Run the `empirical:blind-reviewer` agent with the packet as its whole prompt. Example:

```
Review this experiment packet. Answer with your structured verdict.

<packet>
## Research question
...
## Proposed verdict
confirmed — H2
</packet>
```

## Act on the review

| Reviewer result | Action |
|---|---|
| `accept` | Record the review summary under `## Verdict` and set `Status: concluded`. |
| `revise` (non-critical findings) | Address them (more evidence, clarify deviation), record what changed, conclude. |
| `block` (any critical finding) | **Do not conclude.** Record the findings, go back to `empirical:designing-protocol` or `empirical:running-experiment`, and review again afterwards. |

Do not argue with a `block` by sending your reasoning. Answer it with **evidence**: a new run, a new assert, a declared deviation.

## Red flags

- Including your reasoning or observations in the packet.
- Summarizing results instead of pasting raw outputs.
- Concluding despite a `block`.
- Re-dispatching until you get an `accept` without changing the evidence.

## Hand-off

→ back to `empirical:analyzing-results` to finalize the verdict, then `empirical:lab-notebook`.
