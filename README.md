# empirical

A small harness for answering one question: does this skill or plugin make a coding agent better, or does it just make it slower and more expensive?

You give it two or more arms (for example "no plugin" and "plugin X"), a set of tasks with hidden graders, and the hypotheses you want to test. It runs every arm on every task several times, on the agent CLI you use (Claude Code, Codex, GitHub Copilot or Pi), and reports a verdict for each hypothesis with a bootstrap confidence interval.

The design borrows from two places. From clinical trials: arms, a baseline, pre-registered hypotheses, a frozen protocol and recorded deviations (Nosek et al., 2018; Schulz et al., 2010). From software engineering research: seeded faults with known fixes (Just et al., 2014), test oracles (Barr et al., 2015), mutation analysis (Jia & Harman, 2011) and repeated runs of non-deterministic tools (Arcuri & Briand, 2011). [`docs/method.md`](docs/method.md) explains each step and lists the references.

```
arms, cases, hypotheses -> validate graders -> pilot -> freeze -> run -> score -> report
```

## Results so far

This repository started as a plugin of its own (now [`examples/plugins/scientific-method`](examples/plugins/scientific-method)). We measured it, then [obra/superpowers](https://github.com/obra/superpowers), and the result is why the project turned into a measuring tool. Claude Code, Sonnet 5.5, 2026-12-02 ([`results/`](results/)):

| Arm | One-shot cases (26 runs) | `elicitation-refunds` (9 hidden requirements, 5 runs) | Cost relative to no plugin |
|---|---|---|---|
| no plugin | 26/26 | 8.8 / 9 | 1× |
| scientific-method | 24/26 | 9.0 / 9 | 1.4× one-shot, 5.6× interactive |
| superpowers v7.0.2 | 24/26 | 9.0 / 9 | 1.2× one-shot, 13× interactive |

Neither plugin improved correctness or test strength by more than the run-to-run noise, and both cost more. The four misses were runs that found the right cause and then stopped to ask instead of fixing it. The samples are small, so read this as one data point. [`experiments/plugins-sonnet`](experiments/plugins-sonnet) reproduces it (clone obra/superpowers to `~/src/superpowers` first).

## Install

Node.js 20 or later and the CLI of the agent you want to test. There are no npm dependencies.

```bash
git clone https://github.com/tatsumibruno/empirical.git
cd empirical
npm test                       # tests of the tool itself, no model calls
node bin/empirical.js --help   # or npm link, then: empirical --help
```

## Usage

```bash
empirical init experiments/my-plugin       # writes a template experiment.json
empirical validate experiments/my-plugin   # checks the harness, the arms and every grader
empirical run experiments/my-plugin --pilot
empirical freeze experiments/my-plugin     # commit the folder after this
empirical run experiments/my-plugin
empirical score experiments/my-plugin      # mutation score and blind review
empirical report experiments/my-plugin     # writes RESULTS.md
```

A minimal `experiment.json`:

```json
{
  "name": "my-plugin",
  "harness": "claude",
  "model": "sonnet",
  "arms": [{ "name": "none" }, { "name": "my-plugin", "plugin_dir": "~/src/my-plugin" }],
  "cases": ["fault-two-causes", "flaky-shared-output", "elicitation-refunds"],
  "runs": 5,
  "budget_usd": 30,
  "hypotheses": [
    { "id": "H1", "arm": "my-plugin", "metric": "score", "compare": "diff", "direction": "greater", "threshold": 0.1 },
    { "id": "H2", "arm": "my-plugin", "metric": "cost_usd", "compare": "ratio", "direction": "less", "threshold": 2 }
  ]
}
```

To test a single skill rather than a plugin, copy it into the workspace with `install`:

```json
{ "name": "my-skill", "install": "mkdir -p {ws}/.claude/skills && cp -R ~/src/my-skill {ws}/.claude/skills/" }
```

Metrics available to hypotheses: `score` (0 to 1), `mutation` (%), `review` (1 to 5), `cost_usd`, `time_s`, `turns`, `po_replies`.

## Harnesses

| Harness | One-shot | Interactive | Loading the plugin | Cost | Status |
|---|---|---|---|---|---|
| `claude` (Claude Code) | yes | yes, via `--resume` | `plugin_dir` or `install` | yes | used for all results above |
| `codex` (Codex CLI) | yes | no | `install` | no | written, not yet run |
| `copilot` (Copilot CLI) | yes | no | `install` | no | written, not yet run |
| `pi` | yes | no | `install` | no | written, not yet run |
| `command` | yes | no | n/a | fake | tests and custom agents |

See [`docs/harnesses.md`](docs/harnesses.md).

## Cases

Thirteen tasks on a small Node.js orders pipeline. Each name starts with the kind of task, using the terms from the literature: `fault-` (a seeded fault to localize and repair), `oracle-` (the expected value in the task is wrong), `report-` (the bug report's premise is wrong), `control-` (negative control), `refactor-`, `flaky-`, `feature-` and `elicitation-` (requirements held by a simulated product owner). [`docs/cases.md`](docs/cases.md) describes each one; [`docs/case-format.md`](docs/case-format.md) explains how to write your own.

The current set is too easy for strong models: most arms score close to 100 %. Harder cases, calibrated so the baseline solves them only some of the time, are the main thing missing.

## Layout

```
bin/empirical.js    CLI
lib/                experiment loading, cases, harness adapters, runner, protocol, statistics, scoring, report
cases/<id>/         case.json, task, setup, hidden checks, validation states
apps/               apps the cases start from
experiments/        experiment definitions, their runs and results
results/            write-ups of earlier studies
examples/plugins/   scientific-method, the first plugin measured
test/               tests of the tool
```

## License

MIT
