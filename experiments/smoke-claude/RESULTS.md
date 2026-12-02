# smoke-claude — results (main)

**Question:** Does the CLI work end to end on a real harness? (Tiny sample: not evidence about the plugin.)

Harness: `claude` · model: `haiku` · arms: `none`, `scientific-method` (baseline `none`) · cases: 2 · runs: 8 completed.

Protocol: frozen (`4184e6902c85`, 2026-12-02) · see [DEVIATIONS.md](DEVIATIONS.md).

## By arm

| Arm | Runs | Score (0–1) | Mutation % | Review (1–5) | Cost $ | Time s | Turns | PO replies |
|---|---|---|---|---|---|---|---|---|
| none | 4 | 1.00 ± 0.00 | 52.50 ± 16.74 | 3.90 ± 0.12 | 0.012 ± 0.002 | 30.75 ± 5.19 | 21.75 ± 3.20 | 0.00 ± 0.00 |
| scientific-method | 4 | 1.00 ± 0.00 | 69.00 ± 35.80 | 3.80 ± 0.43 | 0.013 ± 0.001 | 32.75 ± 5.06 | 21.75 ± 2.87 | 0.00 ± 0.00 |

## Score by case

| Case | none | scientific-method |
|---|---|---|
| fault-decimal-comma | 1.00 (2) | 1.00 (2) |
| control-add-field | 1.00 (2) | 1.00 (2) |

## Hypotheses

Verdict rule: **supported** if the whole 90 % bootstrap CI is past the threshold, **refuted** if it is entirely on the wrong side, otherwise **inconclusive**.

| ID | Statement | Observed | 90 % CI | Verdict |
|---|---|---|---|---|
| H1 | Score (0–1)(scientific-method) − Score (0–1)(none) ≥ 0.2 — 20 points more correct | 0.00 | 0.00 … 0.00 | **refuted** |
| H2 | Cost $(scientific-method) / Cost $(none) < 2 — less than 2x the cost | 1.09 | 0.97 … 1.21 | **supported** |

Per-run data: `runs/main/<arm>.<case>.<n>/` (meta.json, transcript.md, changes.diff).
