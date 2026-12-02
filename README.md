# empirical

**Measure whether a skill or plugin actually helps a coding agent — with the scientific method.**

Popular agent plugins promise better debugging, planning or TDD. Few are measured. `empirical` runs the same tasks with and without a plugin, on the agent you use (Claude Code, Codex, GitHub Copilot or Pi), and tells you whether the plugin made a difference you can trust:

```
define arms + cases + hypotheses → validate graders → pilot → freeze protocol → run → score → report
                                                        └── any later change is a recorded deviation ──┘
```

What it enforces:

- **Pre-registered hypotheses** with a threshold, e.g. "plugin X scores ≥ 10 points higher" or "costs < 2× as much". Each gets a verdict — *supported*, *refuted* or *inconclusive* — from a 90 % bootstrap confidence interval, not from a single average.
- **Validated graders.** Every case declares known states (the planted bug, a reference fix, a typical wrong fix) and the grader must tell them apart before any agent runs. While building the first cases, this caught five grader bugs that would each have produced a false conclusion.
- **A frozen protocol.** `freeze` hashes the experiment, the cases and the grading code. Changing anything afterwards requires a written deviation (`DEVIATIONS.md`).
- **Hidden acceptance.** The agent never sees the checks, answer keys or reference fixes.
- **Interactive cases.** A simulated product owner holds requirements the task does not state and answers only what the agent asks — the setting where clarification and planning plugins claim to help.
- **More than "it passed".** Mutation score of the agent's own tests, blind code review, cost, time, turns and product-owner round-trips.

## First findings

The repository started as a plugin (now [`examples/plugins/scientific-method`](examples/plugins/scientific-method)). Measuring it — and then [obra/superpowers](https://github.com/obra/superpowers) — is what turned it into this tool. On Claude Code with Sonnet 5.5, 2026-12-02 ([`results/`](results/)):

| | One-shot cases (12, 26 runs each) | Interactive S1 (9 hidden requirements, 5 runs) | Cost vs. no plugin |
|---|---|---|---|
| no plugin | 26/26 | 8.8 / 9 | 1× |
| scientific-method | 24/26 | 9.0 / 9 | 1.4× (one-shot) · 5.6× (S1) |
| superpowers v7.0.2 | 24/26 | 9.0 / 9 | 1.2× (one-shot) · 13× (S1) |

Neither plugin improved correctness or test strength beyond noise; both cost more. The misses were runs that diagnosed correctly and stopped to ask. Small samples — treat these as a first data point, and rerun with [`experiments/plugins-sonnet`](experiments/plugins-sonnet) (clone obra/superpowers to `~/src/superpowers` first).

## Install

Requires Node.js 20+ and the CLI of the agent you want to test. No npm dependencies.

```bash
git clone https://github.com/tatsumibruno/empirical.git
cd empirical
npm test                       # the tool's own tests (no model calls)
node bin/empirical.js --help   # or: npm link → empirical --help
```

## Quick start

```bash
empirical init experiments/my-plugin       # writes experiment.json
# edit: harness, model, arms (plugin_dir / install), cases, runs, budget, hypotheses
empirical validate experiments/my-plugin   # harness found? plugins found? graders validated?
empirical run experiments/my-plugin --pilot
empirical freeze experiments/my-plugin     # then commit the folder
empirical run experiments/my-plugin
empirical score experiments/my-plugin      # mutation score + blind review
empirical report experiments/my-plugin     # → RESULTS.md
```

A minimal `experiment.json`:

```json
{
  "name": "my-plugin",
  "harness": "claude",
  "model": "sonnet",
  "arms": [{ "name": "none" }, { "name": "my-plugin", "plugin_dir": "~/src/my-plugin" }],
  "cases": ["D1-two-causes", "L2-flaky-tests", "S1-refunds"],
  "runs": 5,
  "budget_usd": 30,
  "hypotheses": [
    { "id": "H1", "arm": "my-plugin", "metric": "score", "compare": "diff", "direction": "greater", "threshold": 0.1 },
    { "id": "H2", "arm": "my-plugin", "metric": "cost_usd", "compare": "ratio", "direction": "less", "threshold": 2 }
  ]
}
```

Metrics: `score` (0–1), `mutation` (%), `review` (1–5), `cost_usd`, `time_s`, `turns`, `po_replies`.

## Harnesses

| Harness | One-shot | Interactive | Plugin loading | Cost | Status |
|---|---|---|---|---|---|
| `claude` (Claude Code) | ✓ | ✓ (`--resume`) | `plugin_dir` (`--plugin-dir`) or `install` | ✓ | tested |
| `codex` (Codex CLI) | ✓ | — | `install` command | — | adapter written, **not tested** |
| `copilot` (Copilot CLI) | ✓ | — | `install` command | — | adapter written, **not tested** |
| `pi` | ✓ | — | `install` command | — | adapter written, **not tested** |
| `command` | ✓ | — | — | fake | for tests and custom agents |

Details and how to add one: [`docs/harnesses.md`](docs/harnesses.md).

## Cases

```bash
empirical cases
```

13 cases on a small Node.js orders app: planted bugs (B, D), a negative control (C1), longer tasks (L: refactor, flaky suite, three-part feature) and an interactive feature with a simulated product owner (S1). Format and how to write your own: [`docs/case-format.md`](docs/case-format.md). The current set saturates on strong models (most arms score ~100 %); harder, calibrated cases are the main open work.

## Method

Why each step exists and how verdicts are computed: [`docs/method.md`](docs/method.md).

## Repository layout

```
bin/empirical.js        CLI
lib/                    experiment, cases, harness adapters, runner, protocol, stats, scoring, report
cases/<id>/             case.json, task, setup, hidden checks, validation states
apps/                   apps that cases start from
experiments/            experiment definitions and their runs/results
results/                write-ups of past studies
examples/plugins/       scientific-method, the first plugin measured
test/                   the tool's own tests
```

## License

MIT
