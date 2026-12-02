# Method

The question "does this plugin help?" is treated as a controlled experiment. The steps follow common practice for experiments in software engineering (Wohlin et al., 2012; Kitchenham et al., 2002), with a few habits taken from clinical trials. Each step is here because leaving it out gave us a wrong conclusion at least once while building the tool.

## 1. Question and arms

Write down the one question the experiment answers and the arms that answer it. One arm is the baseline, usually no plugin. All arms run the same cases, model, harness, tools and number of runs, so the plugin is the only thing that varies.

## 2. Hypotheses, written before any run

Each hypothesis names an arm, a metric, how it is compared with the baseline (`diff` or `ratio`), a direction and a threshold:

```json
{ "id": "H1", "arm": "superpowers", "metric": "score", "compare": "diff", "direction": "greater", "threshold": 0.1 }
```

Choose the threshold from the decision you would make ("I would adopt it if it solves 10 % more tasks", "not if it costs more than twice as much"). Fixing the analysis in advance is the point of pre-registration (Nosek et al., 2018). With many metrics and freedom to pick after the fact, some difference will always look meaningful (Simmons et al., 2011; Gelman & Loken, 2013).

## 3. Validated graders

A grader that cannot tell a fix from a non-fix will still produce numbers, and they will look fine. Each case therefore lists known states in `case.json` under `validate`, and `empirical validate` checks that the grader classifies them correctly:

- the planted state (task not done) must fail;
- a reference fix must pass;
- the wrong fixes an agent is likely to try (silencing a log, skipping a flaky test, rounding up to match a wrong expected value) must fail or get partial credit.

This is the same idea as Defects4J, where every fault comes with a fix and a test that tells them apart (Just et al., 2014). While writing the cases it caught a "naive fix" that turned out to be mathematically a no-op, a flaky-test check whose 15 repetitions let an unfixed suite pass 3.5 % of the time, and a replacement string that JavaScript read as a special pattern, which broke a setup without any error.

## 4. Pilot

`run --pilot` runs each arm on each case once (configurable). Its results are not used for conclusions. It is there to catch problems with the setup: a plugin that never loads, a limit on interaction rounds that cuts one arm's workflow short, a check that rejects a valid answer. Read the pilot transcripts before freezing.

## 5. Freeze

`freeze` writes `PROTOCOL.lock.json` with a SHA-256 hash of `experiment.json`, every file of every case (apps and hidden checks included) and the grading code in `lib/`. Commit it. After that:

- `run` refuses to start if anything changed, unless you pass `--deviation "reason"`;
- `deviate` records a change without running anything, for example a fix to the report format;
- `report` prints the freeze hash and links `DEVIATIONS.md`.

Changing the protocol after the freeze is allowed; trials do it too, and CONSORT asks that such changes be reported with reasons (Schulz et al., 2010). What the tool prevents is changing it without a record.

## 6. Run

Every arm × case × run, `jobs` at a time, each in a fresh workspace that is a git repository at the case's starting point. In interactive cases the agent's last message of each turn goes to the simulated product owner, and its reply is sent back (`--resume`), up to `max_po_replies`. `budget_usd` stops new runs from starting once it is reached (cost is only known for Claude Code). Runs can be resumed; existing results are kept unless you pass `--force`.

Agents are not deterministic, so one run per arm says very little. Arcuri & Briand (2011) recommend repeated runs and effect sizes over single comparisons for randomized tools; the same applies here. Each run keeps `meta.json`, `transcript.md`, `agent.jsonl` and `changes.diff`. Read the transcripts of surprising runs: in our first study both "wins" for a plugin were grader mistakes, and most "losses" were correct diagnoses that stopped to ask.

## 7. Score

`score` adds two metrics to each run.

Mutation score. Up to 20 deterministic mutants (relational, arithmetic and logical operators, rounding) are generated in the source files the agent changed, and the score is the share caught by the agent's own test command. Mutation analysis goes back to DeMillo et al. (1978); Jia & Harman (2011) survey it. It measures whether the agent's tests would notice a broken fix, which a pass/fail check does not.

Blind review. A reviewer model sees only the diff of `src/` and `test/`, with arm and plugin names removed, plus the task and (for interactive cases) the full requirements. It scores correctness risk, design, tests, readability and scope from 1 to 5. Blinding the assessor is standard in trials (Schulz & Grimes, 2002). Model judges have known biases, such as favoring longer answers (Zheng et al., 2023), so the review is a secondary metric.

## 8. Report and verdicts

For each hypothesis, `report` computes the observed difference (or ratio) against the baseline and a 90 % percentile bootstrap confidence interval (Efron, 1979; Efron & Tibshirani, 1993), with 5,000 resamples and a fixed seed:

- supported: the whole interval is past the threshold;
- refuted: the whole interval is on the wrong side;
- inconclusive: the interval contains the threshold, or there are too few runs.

With 3 to 5 runs per arm only large effects can be detected. "Inconclusive" is a valid outcome and usually means more runs or harder cases are needed.

## Threats to validity

Following Wohlin et al. (2012):

- Construct: the bundled cases are small and saturate on strong models. A ceiling effect hides any benefit a plugin might have on harder work.
- Internal: the product owner and the reviewer are models too. Their prompts are frozen with the protocol, but their behavior varies between runs.
- External: one app, one language, mostly one model. Results do not carry over to other codebases without new cases.
- Conclusion: small samples. The bootstrap interval is honest about it, but it cannot fix it.

Only the Claude Code adapter has been run end to end.

## References

- Arcuri, A., & Briand, L. (2011). A practical guide for using statistical tests to assess randomized algorithms in software engineering. *ICSE 2011*, 1–10.
- Barr, E. T., Harman, M., McMinn, P., Shahbaz, M., & Yoo, S. (2015). The oracle problem in software testing: A survey. *IEEE Transactions on Software Engineering*, 41(5), 507–525.
- DeMillo, R. A., Lipton, R. J., & Sayward, F. G. (1978). Hints on test data selection: Help for the practicing programmer. *Computer*, 11(4), 34–41.
- Efron, B. (1979). Bootstrap methods: Another look at the jackknife. *The Annals of Statistics*, 7(1), 1–26.
- Efron, B., & Tibshirani, R. J. (1993). *An Introduction to the Bootstrap*. Chapman & Hall.
- Gelman, A., & Loken, E. (2013). The garden of forking paths. Unpublished manuscript, Columbia University.
- Jia, Y., & Harman, M. (2011). An analysis and survey of the development of mutation testing. *IEEE Transactions on Software Engineering*, 37(5), 649–678.
- Just, R., Jalali, D., & Ernst, M. D. (2014). Defects4J: A database of existing faults to enable controlled testing studies for Java programs. *ISSTA 2014*, 437–440.
- Kitchenham, B. A., et al. (2002). Preliminary guidelines for empirical research in software engineering. *IEEE Transactions on Software Engineering*, 28(8), 721–734.
- Nosek, B. A., Ebersole, C. R., DeHaven, A. C., & Mellor, D. T. (2018). The preregistration revolution. *PNAS*, 115(11), 2600–2606.
- Schulz, K. F., Altman, D. G., & Moher, D. (2010). CONSORT 2010 statement: Updated guidelines for reporting parallel group randomised trials. *BMJ*, 340, c332.
- Schulz, K. F., & Grimes, D. A. (2002). Blinding in randomised trials: Hiding who got what. *The Lancet*, 359(9307), 696–700.
- Simmons, J. P., Nelson, L. D., & Simonsohn, U. (2011). False-positive psychology. *Psychological Science*, 22(11), 1359–1366.
- Wohlin, C., Runeson, P., Höst, M., Ohlsson, M. C., Regnell, B., & Wesslén, A. (2012). *Experimentation in Software Engineering*. Springer.
- Zheng, L., et al. (2023). Judging LLM-as-a-judge with MT-Bench and Chatbot Arena. *NeurIPS 2023*.

References for the individual case types are in [`cases.md`](cases.md).
