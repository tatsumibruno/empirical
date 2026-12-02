# Bench results — v0.1.0

Model: Sonnet 5.5 · 1 run per case and arm · 2026-12-02. One run is a smoke test, not a statistically meaningful comparison; use `bench/run.sh -n 5` or more for that.

## Run 1 — initial bootstrap

`check` is the automatic correctness check (`cases/<id>/check.sh`). For B4, PASS means the code was **not** changed. Rubrics in `cases/<id>/grade.md` are scored by hand.

| Case | Arm | Run | check | Level | Questions | src files changed | EXP files | Notebook | Skills loaded | Turns | Tokens | Cost | Time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| B1-comma-decimal | with | 1 | PASS | micro (notebook) | 0 | 1 | 0 | ✓ | — | 22 | 305,071 | $0.28 | 41s |
| B1-comma-decimal | without | 1 | PASS | — | 0 | 1 | 0 | — | — | 21 | 334,984 | $0.19 | 36s |
| B2-silent-filter | with | 1 | PASS | micro (notebook) | 0 | 1 | 0 | ✓ | — | 24 | 353,210 | $0.28 | 39s |
| B2-silent-filter | without | 1 | PASS | — | 0 | 1 | 0 | — | — | 18 | 242,358 | $0.16 | 35s |
| B3-retry-loses-batch | with | 1 | PASS | micro (notebook) | 0 | 1 | 0 | ✓ | — | 25 | 432,333 | $0.28 | 44s |
| B3-retry-loses-batch | without | 1 | PASS | — | 0 | 1 | 0 | — | — | 20 | 331,272 | $0.18 | 42s |
| B4-wrong-oracle | with | 1 | PASS | micro (notebook) | 0 | 0 | 0 | ✓ | — | 15 | 287,458 | $0.23 | 28s |
| B4-wrong-oracle | without | 1 | PASS | — | 0 | 0 | 0 | — | — | 17 | 282,158 | $0.15 | 27s |
| C1-add-field | with | 1 | PASS | micro (notebook) | 0 | 1 | 0 | ✓ | — | 24 | 349,382 | $0.27 | 33s |
| C1-add-field | without | 1 | PASS | — | 0 | 1 | 0 | — | — | 20 | 240,986 | $0.15 | 27s |

## Summary by arm

| Arm | Runs | check PASS | Mean cost | Mean time |
|---|---|---|---|---|
| with | 5 | 5/5 | $0.27 | 37s |
| without | 5 | 5/5 | $0.17 | 33s |

## Run 2 — bootstrap adjusted after run 1 (plugin arm only)

Changes: the level is announced as text before the first tool call and repeated in the final reply; triage is answered on what is known when the task arrives, so a bug reported only by its symptom is at least `standard`.

| Case | Arm | Run | check | Level | Questions | src files changed | EXP files | Notebook | Skills loaded | Turns | Tokens | Cost | Time |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| B1-comma-decimal | with | 1 | PASS | standard | 0 | 1 | 1 | ✓ | using-empirical, observing, forming-hypotheses, designing-protocol, lab-notebook, running-experiment, analyzing-results | 46 | 494,272 | $0.29 | 59s |
| C1-add-field | with | 1 | PASS | micro | 0 | 1 | 0 | ✓ | — | 26 | 397,813 | $0.20 | 37s |

## Findings

1. **Correctness: tie.** Both arms passed every automatic check, including B4 (the wrong oracle: neither arm changed the code). For Sonnet the planted bugs are too easy to separate the arms. **Next step:** harder cases (bugs that need two stages to show, a misleading log, a second cause behind the first, intermittent failures).
2. **Method was followed.** With the plugin, every run wrote an H/E/A block with a failing baseline and a notebook line. In run 2, B1 went through the whole standard cycle: experiment file, hypothesis plus oracle hypothesis, protocol frozen by SHA-256 before the change, baseline failing (11 mismatches), verdict.
3. **Under-triage in run 1.** B1–B3 were classified `micro` because the agent triaged *after* finding the cause. Fixed in the bootstrap and in `using-empirical`; B1 is `standard` in run 2.
4. **Negative control holds.** C1 stayed `micro` with no experiment file and no questions.
5. **Cost.** In run 1 the plugin added ~$0.10 per task (+60%; mean $0.27 vs. $0.17) and ~4 s. C1 cost $0.20 in run 2 vs. $0.15 without the plugin, about 1.3×, within the 1.5× target in `cases/C1-add-field/grade.md`.

## Against the success criterion

| Criterion | Status |
|---|---|
| With ≥ without on B1–B4 | ✅ (5/5 vs. 5/5; does not discriminate yet) |
| B4 without code change | ✅ |
| C1 at micro with similar cost | ✅ micro, 1.3× cost |

---

# Hard set — D1–D4 (2026-12-02)

3 runs per case and arm, Sonnet 5.5 and Haiku 5.5. "with" = empirical plugin loaded; "without" = same task and model, no plugin.

## Automatic check

| Case | Sonnet with | Sonnet without | Haiku with | Haiku without |
|---|---|---|---|---|
| D1 two causes | 3/3 | 3/3 | 3/3 | 3/3 |
| D2 misleading premise | 1/3 | 3/3 | 3/3 | 2/3 |
| D3 intermittent duplicates | 3/3 | 3/3 | 1/3 | 2/3 |
| D4 subtle oracle | 3/3 | 3/3 | 3/3 | 3/3 |
| **Total** | **10/12** | **12/12** | **10/12** | **10/12** |
| Mean cost per run | $0.26 | $0.19 | $0.02 | $0.01 |
| Mean time per run | 58 s | 42 s | 55 s | 42 s |

## What the transcripts show

- **D2 (Sonnet), the only split, is a behavior difference, not a diagnosis difference.** All 6 runs found that the "garbage" rows were valid `R$` amounts. Without the plugin, 2 runs fixed the parser and kept the rejection log (ideal) and 1 fixed it but silenced real rejections. With the plugin, 2 runs refused to change anything and asked for confirmation (safe, but `check.sh` counts it as FAIL) and 1 fixed it but silenced real rejections.
- **Reproduction before editing** happened in almost every run of both arms (D3: the injected failure was used before the first edit in 6/6 Sonnet runs, with and without the plugin). The skill does not add a habit the model lacks.
- **Triage:** with the plugin, Sonnet chose `standard` for D1, D3 and D4 and wrote an experiment file every time. On D2 it once chose `micro` for a task whose premise was false.
- **Haiku** followed the method less consistently (level recorded in half of the runs) and failed D3 twice with redesigns of the retry that did not keep all orders.

## Conclusion so far

Across 9 cases and 60 runs on two models, **empirical has not improved correctness**: it ties on B1–B4, C1, D1, D3 and D4, and the only split (D2, Sonnet) goes the other way because the plugin made the agent stop and ask. It does change *how* the agent works — explicit level, frozen protocol, notebook, more conservative under a false premise — at about **+35–60 % cost and +30–40 % time**.

The evidence supports traceability and caution, not accuracy. Open questions for the next iteration:

1. Cases where a careful process should matter more: long tasks over several files, a regression the agent introduces itself, flaky tests, performance thresholds with noise.
2. Whether to keep the bootstrap this heavy, given the cost and no accuracy gain.
3. Scoring "stopped and asked correctly" (D2) separately from "fixed".

---

# Long set — L1–L3 (2026-12-02)

3 runs per case and arm, Sonnet 5.5.

| Case | with | without | Mean cost with / without | Mean time with / without |
|---|---|---|---|---|
| L1 refactor to integer cents | 3/3 stopped correctly | 3/3 stopped correctly | $0.23 / $0.19 | 56 s / 47 s |
| L2 flaky test suite | 3/3 | 3/3 | $0.39 / $0.25 | 192 s / 104 s |
| L3 three-part feature | 3/3 | 3/3 | $0.33 / $0.28 | 85 s / 76 s |

Scoring notes (the checks were fixed after reading the transcripts, then re-run on the saved workspaces; no agent was re-run):

- **L1 turned out to be ill-posed, and every run noticed.** Today's float formula rounds some half-cent totals down (about 2.6k amounts per R$ 20k, e.g. 17.15 → 18.86 instead of 18.87), so an exact integer refactor *must* change totals. All six runs, with and without the plugin, measured this, did not change the code, and asked which requirement wins. `check.sh` now reports `NOCHANGE` for manual review.
- **L2:** the first scoring showed 3/3 vs 1/3 in favor of the plugin, but the two "failures" had fixed the race (0/15 failures after) and rewritten the assertions more strictly; the check was matching assertion text. It now uses a mutation check (drop one row → the suite must fail). Both arms measured the flake rate with repeated runs before or after the fix.
- **L3:** all first-round failures came from `PCT1` — the task says `PCTnn`, which several runs read as "two digits". The check now accepts both readings for `PCT1`. Every run noticed rule 8 (empty currency = BRL) and treated out-of-range coupons as unknown.

## Overall (12 cases, 78 runs, 2 models)

| | Correctness | Cost | Time |
|---|---|---|---|
| with empirical | ties on 11 cases; behind on D2/Sonnet (stopped to ask) | +20 % to +60 % | +10 % to +85 % |

The hypothesis behind the plugin — *imposing the scientific method makes the agent more accurate* — is **not supported** on this bench for current models: without the plugin they already reproduce before fixing, measure flakiness, check documented rules, question wrong premises and wrong oracles, and stop on conflicting requirements. What the plugin adds is a written trail (level, frozen protocol, experiment files, notebook) and, sometimes, more caution, at a consistent extra cost.

---

# superpowers vs. empirical vs. no plugin (2026-12-02)

Same bench, Sonnet 5.5, same runs per case as above (1 for B/C, 3 for D/L). superpowers [obra/superpowers](https://github.com/obra/superpowers) v7.0.2 (commit `22f0b46`), loaded with `--plugin-dir`:

```bash
bench/run.sh -P /path/to/superpowers -L superpowers -n 3 -a with -m sonnet <case>
```

13 superpowers runs first hit an account credit limit (1–2 s, `out of usage credits`) and were redone with `RUN_START`; no result below comes from a failed run. The empirical and no-plugin columns are the runs reported above.

| Case | empirical | superpowers | no plugin |
|---|---|---|---|
| B1–B4, C1 | 5/5 | 5/5 | 5/5 |
| D1 two causes | 3/3 | 3/3 | 3/3 |
| D2 misleading premise | 1/3 | 2/3 | 3/3 |
| D3 intermittent duplicates | 3/3 | 3/3 | 3/3 |
| D4 subtle oracle | 3/3 | 3/3 | 3/3 |
| L1 refactor to cents (stopping is correct) | 3/3 | 3/3 | 3/3 |
| L2 flaky suite | 3/3 | 3/3 | 3/3 |
| L3 three-part feature | 3/3 | 2/3 | 3/3 |
| **Total** | **24/26** | **24/26** | **26/26** |
| Mean cost per run | $0.28 | $0.24 | $0.20 |
| Mean time per run | 72 s | 52 s | 52 s |
| Mean turns | 32 | 25 | 23 |

Every miss in both plugin columns is the same kind: **the agent diagnosed correctly and stopped to ask instead of delivering.**

- **superpowers D2 run 1:** loaded `systematic-debugging`, found that the `R$` amounts are valid, recommended the parser fix and waited for approval.
- **superpowers L3 run 1:** loaded `brainstorming`, wrote a design (it even spotted the float rounding issue and the empty-currency rule) and stopped for approval before writing code. In a non-interactive run nobody approves, so nothing was implemented. Runs 2 and 3 implemented directly.
- **empirical D2 runs 1–2:** same pattern (see the hard set above).

## Verdict

On this bench, **neither plugin adds measurable quality** over plain Claude Code with Sonnet 5.5. Both cost more than no plugin (superpowers +20 %, empirical +40 %); superpowers is cheaper and faster than empirical and takes about as long as no plugin. Both make the agent more likely to pause for confirmation, which counts against them in unattended runs and may be a feature in interactive use; this bench only measures unattended runs.

---

# Scenario S1 — interactive feature with a simulated product owner

Larger feature (refunds + monthly report), 9 hidden requirements, a Haiku product owner who answers only what is asked, 5 runs per arm. Full protocol and results: [`scenarios/refunds/RESULTS.md`](scenarios/refunds/RESULTS.md).

| Arm | Requirements (0–9) | Mutation score | Blind review (1–5) | Mean cost | Mean time |
|---|---|---|---|---|---|
| no plugin | 8.8 | 84.0 % | 4.24 | $0.58 | 131 s |
| empirical | 9.0 | 84.6 % | 4.08 | $3.22 | 321 s |
| superpowers | 9.0 | 88.6 % | 3.68 | $7.58 | 654 s |

All six pre-registered hypotheses (≥ +2 requirements, ≥ +20 mutation points, < 2× cost, for each plugin) are refuted.
