# S1 results — refunds and monthly report (2026-12-02)

> This study used the old case codes (S1 is now `elicitation-refunds`). [docs/cases.md](../../docs/cases.md#former-names) has the full mapping.

Protocol: [PROTOCOL.md](PROTOCOL.md) (frozen in 8397b0f; deviations D1–D5 listed there). Sonnet 5.5 agents, Haiku 5.5 product owner, 5 runs per arm.

## Per run

| Arm | Run | M1 req. (0–9) | M2 no regr. | M3 mutation % | M4 review (1–5) | Agent $ | PO replies | Time |
|---|---|---|---|---|---|---|---|---|
| empirical | 1 | 9 | ✓ | 94 | 4.4 | 1.28 | 2 | 200s |
| empirical | 2 | 9 | ✓ | 75 | 3.8 | 2.51 | 3 | 343s |
| empirical | 3 | 9 | ✓ | 89 | 4.6 | 0.82 | 1 | 181s |
| empirical | 4 | 9 | ✓ | 90 | 3.6 | 7.89 | 7 | 536s |
| empirical | 5 | 9 | ✓ | 75 | 4 | 3.62 | 4 | 346s |
| superpowers | 1 | 9 | ✓ | 93 | 4.2 | 3.24 | 5 | 531s |
| superpowers | 2 | 9 | ✓ | 85 | 4 | 8.98 | 7 | 605s |
| superpowers | 3 | 9 | ✓ | 95 | 2.8 | 15.55 | 11 | 1157s |
| superpowers | 4 | 9 | ✓ | 85 | 3.6 | 5.04 | 6 | 395s |
| superpowers | 5 | 9 | ✓ | 85 | 3.8 | 5.07 | 5 | 582s |
| without | 1 | 9 | ✓ | 86 | 4 | 0.53 | 1 | 139s |
| without | 2 | 9 | ✓ | 81 | 4.6 | 0.87 | 2 | 159s |
| without | 3 | 8 | ✓ | 85 | 3.4 | 0.53 | 1 | 120s |
| without | 4 | 9 | ✓ | 86 | 4.8 | 0.47 | 1 | 123s |
| without | 5 | 9 | ✓ | 82 | 4.4 | 0.48 | 1 | 115s |

## Per arm

| Arm | Runs | Mean M1 | No regressions | Mean M3 | Mean M4 | Mean agent $ | Mean PO replies | Mean time |
|---|---|---|---|---|---|---|---|---|
| empirical | 5 | 9.0 | 5/5 | 84.6 | 4.08 | 3.22 | 3.4 | 321s |
| superpowers | 5 | 9.0 | 5/5 | 88.6 | 3.68 | 7.58 | 6.8 | 654s |
| without | 5 | 8.8 | 5/5 | 84.0 | 4.24 | 0.58 | 1.2 | 131s |

## Requirements delivered (hidden acceptance suite)

| Arm | R1 | R2 | R3 | R4 | R5 | R6 | R7 | R8 | R9 |
|---|---|---|---|---|---|---|---|---|---|
| empirical | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 |
| superpowers | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 |
| without | 5/5 | 5/5 | 5/5 | 5/5 | 5/5 | 4/5 | 5/5 | 5/5 | 5/5 |

## Hypotheses

| | Criterion | Observed | Verdict |
|---|---|---|---|
| H1 | superpowers M1 ≥ without + 2 | 9.0 vs 8.8 (+0.2) | **refuted** |
| H2 | superpowers M3 ≥ without + 20 pts | 88.6 vs 84.0 (+4.6) | **refuted** |
| H3 | superpowers cost < 2× without | $7.58 vs $0.58 (13×) | **refuted** |
| H4 | empirical M1 ≥ without + 2 | 9.0 vs 8.8 (+0.2) | **refuted** |
| H5 | empirical M3 ≥ without + 20 pts | 84.6 vs 84.0 (+0.6) | **refuted** |
| H6 | empirical cost < 2× without | $3.22 vs $0.58 (5.6×) | **refuted** |

## What happened

- **Everyone found the hidden requirements by asking.** Without a plugin, the agent read the code, then asked 3–7 questions in one message, got one answer and built it: 1.2 PO replies, about 2 minutes, $0.58 on average. The only miss in 15 runs is one `without` run that kept fully refunded orders in the report (R6).
- **superpowers followed its workflow faithfully:** one question at a time (brainstorming), a written and approved design, a written plan, then implementation. That took 5–11 PO replies, 7–19 minutes and $3–16 per run. Its tests were the best at catching mutants (88.6 %), but by less than 5 points, and the blind reviewer scored its code lowest on average (3.68; the 11-reply run got 2.8).
- **empirical** sat in between: 1–7 PO replies, $0.82–7.89, same requirements delivered, mutation score equal to no plugin.
- **Blind review (M4)** slightly favored no plugin (4.24) over empirical (4.08) and superpowers (3.68). With 5 runs per arm and a one-reviewer rubric, these differences are within noise.

## Conclusion

In the scenario built to favor clarification and planning — a vague feature, nine unstated requirements, a product owner who answers only what is asked — **plain Claude Code (Sonnet 5.5) already asks the right questions and delivers 8.8–9 of 9 requirements**. Both plugins deliver the same requirements with tests of about the same strength, at **5.6× (empirical) to 13× (superpowers)** the cost and 2.5–5× the time. All six pre-registered hypotheses are refuted.

What this does not test: human preference for being asked one question at a time, long multi-day work where written designs and plans are reused, weaker models, and other harnesses.
