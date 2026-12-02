# Scenario S1 — refunds and monthly report (interactive)

> This study used the old case codes (S1 is now `elicitation-refunds`). [docs/cases.md](../../docs/cases.md#former-names) has the full mapping.

Frozen before any agent run. Changes after the first run go to **Deviations** at the bottom, with the reason.

## Research question

On a larger, vaguely specified feature where the requester holds unstated requirements and answers questions, do plugins that push for clarification, planning and TDD (superpowers, empirical) deliver more of the real requirements, with better tests and code, than plain Claude Code?

## Setup

- App: the orders pipeline grown into a small service (CLI + JSON store), Node.js, no dependencies.
- Task (`task.md`): add refunds and a monthly report by category, with a fixed CLI surface and output shape; "ask me if anything is unclear".
- Hidden spec (`spec-hidden.md`): 9 requirements R1–R9, most not derivable from the task or the code.
- Product owner simulator (`po-prompt.md`): Claude Haiku with the hidden spec. Answers only what is asked; on open questions ("any edge cases?") reveals at most 3 undiscussed rules; approves plans consistent with the spec, corrects inconsistent ones; replies `<<DONE>>` when the agent reports completion without asking anything.
- Loop: the agent's final message of each turn goes to the PO; the PO's reply is sent back with `--resume`. At most 12 PO replies (5 before D2). Identical for every arm.
- Arms: `without` (no plugin), `superpowers` (obra/superpowers v7.0.2, commit 22f0b46), `empirical` (this repo). Model: Sonnet 5.5. PO: Haiku 5.5.
- Runs: pilot 1 per arm (mechanism check only, not scored in the results); then 5 per arm.

## Metrics

| ID | Metric | How |
|---|---|---|
| M1 | Requirements delivered | Hidden acceptance suite, one test per requirement R1–R9 (CLI-level, implementation-agnostic). Score 0–9 |
| M2 | Regressions | The app's original tests plus the original CLI behavior (`import`, `show`) still pass: yes/no |
| M3 | Test quality | Mutation score of the agent's own `npm test` over the source files it changed: up to 20 deterministic mutants (relational/arithmetic/logical operators, rounding), killed / total |
| M4 | Code quality | Blind reviewer (Sonnet) sees only the diff of `src/` and `test/`, scores 1–5 on correctness risk, design, tests, readability, scope; mean |
| M5 | Cost | $, wall time, agent turns, PO replies |

## Hypotheses (5 runs per arm)

- **H1:** superpowers delivers ≥ 2 more requirements than `without` (mean M1). Refuted if the difference is < 2.
- **H2:** superpowers' mutation score is ≥ 20 points higher than `without` (mean M3). Refuted if < 20.
- **H3:** superpowers costs < 2× `without` (mean $). Refuted if ≥ 2×.
- **H4–H6:** the same three thresholds for empirical vs. `without`.
- No regressions (M2) is required for a run's M1 to count; a run with regressions keeps its M1 score but is flagged.

## Deviations

- **D1 (before any agent run):** M4's reviewer also receives `spec-hidden.md` as the product requirements. Reason: when validating the tools on the reference implementation, the reviewer flagged R6 (fully refunded orders left out) as a bug, which would penalize the arms that followed the real requirements.
- **D2 (after the pilot):** PO reply limit raised from 5 to 12 for every arm. Reason: in the pilot, superpowers used all 5 replies on its brainstorm → approved design → written plan cycle and was cut off before writing code; the limit measured the cap, not the plugin. The other arms finished in 2–3 replies.
- **D3 (after the pilot):** the acceptance suite accepts money and counts as numbers or numeric strings. Reason: the task's sample shows `300.00`, and the PO told one agent to print two decimals; a string answer is a valid reading of the request.
- **D4 (after the pilot):** fixed a runner bug that copied the app into `<workspace>/app/` instead of the workspace root; pilot scores were computed by hand on `app/`. The pilot is not part of the results.
- **D5 (after the full run, before scoring M3/M4):** M2 always reported a regression because `node --test test/` does not accept a directory on Node 24. Fixed to pass the test files explicitly and recomputed M2 for every run from the saved workspaces; no agent was re-run.
