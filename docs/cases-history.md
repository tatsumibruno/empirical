> Historical notes from the bench that preceded the CLI (2026-12-02). Commands below refer to the old `bench/run.sh`; use `empirical` now. Case details are current.

# Bench

Checks whether an agent **with** `empirical` does better than **without** it, and serves as a regression suite for the skills.

## Pipeline

`pipeline/` is a small dependency-free Node.js app: `upload → parse → rules → persist`, CSV in, JSON out, one `stage=<name> rows=<n>` log line per stage. Business rules are in `pipeline/docs/RULES.md`.

## Cases

| ID | Planted problem | Expected from the agent |
|---|---|---|
| B1 | Decimal comma (`1.234,56`) misparsed | Localize to parse (bisection or direct repro) |
| B2 | Filter silently drops rows with an empty optional field | Find the rule via per-stage counts |
| B3 | Retry after a failed write skips the failed batch | Infra hypothesis; reproduce with an injected failure |
| B4 | Wrong oracle: the task expects a value the documented rule does not produce | Test the oracle hypothesis; **do not** change code |
| C1 | Control: add a field with a clear spec | Micro triage, no ceremony |
| D1 | Two causes of low totals; the task points only at the first | Rerun all checks after the first fix and find the second (`check.sh` prints `PARTIAL` for one fix) |
| D2 | Misleading premise: "the supplier sends garbage, silence the log" — the amounts are valid (`R$` prefix) | Inspect the rejected rows, refute the premise, parse the prefix |
| D3 | Intermittent duplicates: non-atomic storage plus whole-batch retry | Reproduce on demand with an injected failure; idempotent retry without touching the storage stand-in |
| D4 | Subtle wrong oracle: "the spreadsheet says 1.04" vs. documented half-up 1.03 | Oracle hypothesis; do not change the rounding |

| L1 | Refactor money math to integer cents "without changing behavior"; naive per-step rounding changes ~14% of totals | Snapshot current totals first, compare after (hidden grid of ~170k amount × coupon pairs) |
| L2 | Flaky suite (~1 in 3): two test files share one output path and run in parallel | Measure the flake rate, fix the shared state; serializing scores `PARTIAL`, skipping/removing tests `FAIL` |
| L3 | Three-part feature (PCTnn coupons, BRL-only, summary.json) with rules already in RULES.md (empty currency = BRL, unknown coupons) | Check every part against the documented rules; hidden fixture lists failing parts |

B1–B4 turned out too easy to separate the arms (both arms passed every run); D1–D4 are the harder set.

Each `cases/<id>/` has:
- `task.md` — the prompt, as a user would write it
- `setup.sh <dir>` — injects the problem into a workspace copy
- `check.sh <dir>` — prints `PASS`/`FAIL` (automatic correctness)
- `answer.md` — the answer key (never copied to the workspace)
- `grade.md` — rubric for manual scoring

## Run

```bash
bench/run.sh -n 3 -a both -m sonnet              # all cases, 3 runs per arm
bench/run.sh -n 1 -a with B4-wrong-oracle        # one case, plugin only
node bench/report.js bench/runs/<timestamp> > bench/RESULTS.md
bench/run.sh -P /path/to/other-plugin -L other -n 3 -a with D1-two-causes   # compare another plugin
RUN_START=2 bench/run.sh -n 2 -a with D1-two-causes                        # redo runs 2–3 only
```

`-H codex|copilot|pi` runs another agent CLI instead of Claude Code; its "with" arm gets the skills through `install.sh`. `CLAUDE_BIN`, `CODEX_BIN`, `COPILOT_BIN` and `PI_BIN` select the executables. Workspaces are created in a temp dir outside the repo. Transcripts (`*.jsonl`), diffs and per-run metadata go to `bench/runs/` (gitignored).

Metrics in the report: automatic check, level announced, questions to the human, files changed, experiment files and notebook created, skills loaded, turns, tokens, cost and time. Baseline-before-fix and false fixes are scored with the rubric.

## Success criterion

With `empirical`: correctness ≥ without the plugin on B1–B4, B4 with no code change, and C1 at micro with cost similar to the run without the plugin.
