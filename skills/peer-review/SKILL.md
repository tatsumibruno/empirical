---
name: peer-review
description: Use at the full empirical level before concluding an experiment, or when the user asks for an independent check — sends only the research question, hypotheses, frozen protocol and raw results to an independent blind reviewer (subagent or fresh session), and blocks the conclusion on critical findings.
---

# Peer review

Whoever designed the experiment is the worst judge of it. At full level, an independent reviewer that never saw your reasoning checks whether the conclusion follows from the evidence.

## When

- Always at **full** level, after `analyzing-results` and before `Status: concluded`.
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

The reviewer's instructions are in `reviewer-prompt.md` (this skill's folder). The reviewer gets **that file plus the packet** — nothing else. Use the first option your harness supports:

| Harness | How |
|---|---|
| Claude Code (plugin) | Run the `blind-reviewer` agent with the packet as its whole prompt. |
| Any harness with subagents (Codex, Copilot, Claude Code without the plugin) | Spawn a fresh subagent. Its prompt = the full text of `reviewer-prompt.md`, then the packet. Ask it not to edit files. |
| No subagents (e.g. Pi) | Write the packet to `.empirical/experiments/NNN-review-packet.md` and run a **separate, fresh** non-interactive session with read-only tools, e.g. `pi --no-context-files --tools read,grep,find,ls -p "$(cat <skill-dir>/reviewer-prompt.md .empirical/experiments/NNN-review-packet.md)"`. If you cannot run one, ask the user to run it and paste the answer. |

Never review the packet yourself in the same context: that is not a blind review. If no option works, say so and leave `Status: run`.

Packet format:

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
| `block` (any critical finding) | **Do not conclude.** Record the findings, go back to `designing-protocol` or `running-experiment`, and review again afterwards. |

Do not argue with a `block` by sending your reasoning. Answer it with **evidence**: a new run, a new assert, a declared deviation.

## Red flags

- Including your reasoning or observations in the packet.
- Summarizing results instead of pasting raw outputs.
- Concluding despite a `block`.
- Re-dispatching until you get an `accept` without changing the evidence.

## Hand-off

→ back to `analyzing-results` to finalize the verdict, then `lab-notebook`.
