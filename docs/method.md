# Method

`empirical` treats "does this plugin help?" as an experiment. Each step below exists because skipping it produced a wrong conclusion at least once while this tool was being built.

## 1. Question and arms

Write one question the experiment answers, and the arms that answer it. One arm is the **baseline** (usually no plugin). Every arm runs the same cases, model, harness, tools and number of runs; the only difference is the plugin.

## 2. Hypotheses, before any run

Each hypothesis names an arm, a metric, a comparison against the baseline (`diff` or `ratio`), a direction and a threshold:

```json
{ "id": "H1", "arm": "superpowers", "metric": "score", "compare": "diff", "direction": "greater", "threshold": 0.1 }
```

Pick the threshold for what would change your decision ("I'd adopt it if it fixes 10 % more tasks", "not if it costs more than 2×"). Writing it after seeing results is how a 0.2-point difference becomes "a clear improvement".

## 3. Validated graders

A grader that cannot tell a fix from a non-fix produces confident nonsense. Every case lists known states in `case.json → validate`, and `empirical validate` checks them:

- the **planted** state (task not done) must fail;
- a **reference** fix must pass;
- **typical wrong fixes** (silencing a log, skipping a flaky test, rounding up to match a wrong oracle) must fail or score partially.

Examples caught this way while building the cases: a "naive fix" that was mathematically a no-op; a flaky-test check whose 15 repetitions let an unfixed suite pass 3.5 % of the time; a replacement string that JavaScript interpreted as a special pattern, which made a case's setup fail silently.

## 4. Pilot

`run --pilot` runs each arm × case once (configurable) and is not used for conclusions. It exists to catch problems with the *setup*: a plugin that never loads, a cap on interaction rounds that cuts one arm's workflow short, a check that misreads a valid answer. Read the pilot transcripts before freezing.

## 5. Freeze

`freeze` writes `PROTOCOL.lock.json`: a SHA-256 for `experiment.json`, every file of every case (including apps and hidden checks) and the grading code in `lib/`. Commit it. From then on:

- `run` refuses to start if anything changed, unless you pass `--deviation "why"`;
- `deviate` records a change without running (for example a report formatting fix);
- `report` prints the freeze hash and links `DEVIATIONS.md`.

Deviations are allowed — real experiments have them. Silent ones are not.

## 6. Run

All arms × cases × runs, `jobs` at a time, each in a fresh workspace (`git` repo at the case start). For interactive cases, the agent's final message of each turn goes to the simulated product owner and its reply is sent back (`--resume`), up to `max_po_replies`. A `budget_usd` stops scheduling new runs once reached (cost is known for Claude Code only). Runs are resumable: existing results are kept unless `--force`.

Each run keeps `meta.json`, `transcript.md`, `agent.jsonl` and `changes.diff`. Read transcripts of surprising runs: in the first study, both "wins" for a plugin turned out to be grader mistakes, and most "losses" were correct diagnoses that stopped to ask.

## 7. Score

`score` adds two metrics per run:

- **mutation** — up to 20 deterministic mutants (relational, arithmetic, logical operators, rounding) in the source files the agent changed; the score is the share that the agent's own test command catches.
- **review** — a blind reviewer model sees only the diff of `src/` and `test/` (arm and plugin names redacted), the task and, for interactive cases, the full requirements, and scores correctness risk, design, tests, readability and scope from 1 to 5.

## 8. Report and verdicts

For each hypothesis, `report` computes the observed difference (or ratio) and a 90 % bootstrap confidence interval (5,000 resamples, fixed seed):

- **supported** — the whole interval is past the threshold;
- **refuted** — the whole interval is on the wrong side;
- **inconclusive** — the interval straddles the threshold, or there are too few runs.

With 3–5 runs per arm only large effects are detectable; "inconclusive" is a legitimate answer and usually means "run more or use harder cases".

## Known limits

- The bundled cases are small and saturate on strong models: most arms score close to 100 %. Calibrated harder cases are the main open work.
- The product owner and the reviewer are models too; their behavior is part of the protocol (prompts are frozen) but not perfect.
- Only the Claude Code adapter has been run end to end.
