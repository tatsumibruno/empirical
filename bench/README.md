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
```

`-H codex|copilot|pi` runs another agent CLI instead of Claude Code; its "with" arm gets the skills through `install.sh`. `CLAUDE_BIN`, `CODEX_BIN`, `COPILOT_BIN` and `PI_BIN` select the executables. Workspaces are created in a temp dir outside the repo. Transcripts (`*.jsonl`), diffs and per-run metadata go to `bench/runs/` (gitignored).

Metrics in the report: automatic check, level announced, questions to the human, files changed, experiment files and notebook created, skills loaded, turns, tokens, cost and time. Baseline-before-fix and false fixes are scored with the rubric.

## Success criterion

With `empirical`: correctness ≥ without the plugin on B1–B4, B4 with no code change, and C1 at micro with cost similar to the run without the plugin.
