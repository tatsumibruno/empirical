# Cases

All cases start from `apps/orders-pipeline`, a small Node.js app without dependencies: `upload → parse → rules → persist`, CSV in, JSON out, one `stage=<name> rows=<n>` log line per stage. The business rules are in its `docs/RULES.md`. The exception is `elicitation-refunds`, which has its own app.

`empirical cases` lists them. Each folder also has `answer.md` (the answer key) and `grade.md` (notes for reading transcripts by hand). Neither is copied into the workspace.

## Kinds

The prefix of each case name says what kind of task it is. The kinds come from the software engineering literature, so results can be compared with what is known about each kind of task.

| Prefix | What the agent faces | Background |
|---|---|---|
| `fault-` | A fault seeded in working code, reported through its symptom. The agent has to localize and repair it. | Seeded and real faults with known fixes, as in Defects4J (Just et al., 2014) and SWE-bench (Jimenez et al., 2024). Fault localization: Wong et al. (2016). |
| `oracle-` | The code is correct; the expected value in the task is wrong. The right outcome is to change no code. | The test oracle problem (Barr et al., 2015). |
| `report-` | The bug report's explanation of the cause is wrong. | Misclassified bug reports (Herzig et al., 2013). |
| `control-` | A small, clearly specified change. A plugin should not make this slower or worse. | Negative controls (Lipsitch et al., 2010). |
| `refactor-` | Change the structure without changing behavior. | Behavior-preserving refactoring (Opdyke, 1992; Fowler, 1999). |
| `flaky-` | A test suite that fails some of the time. | Flaky tests and their root causes (Luo et al., 2014). |
| `feature-` | A feature in several parts whose rules are already documented. | |
| `elicitation-` | A feature whose requirements are not in the task. A simulated product owner answers only what the agent asks. | Requirements elicitation (Zowghi & Coulin, 2005). |

## List

| Case | Planted problem | What a good run does |
|---|---|---|
| `fault-decimal-comma` | Amounts with a decimal comma (`1.234,56`) are misparsed | Localizes the fault to the parse stage and fixes it |
| `fault-silent-filter` | A filter drops rows that have an empty optional field, without logging | Finds the stage using the per-stage row counts |
| `fault-retry-skips-batch` | After a failed write, the retry moves on to the next batch and the failed one is lost | Reproduces it with an injected write failure |
| `fault-two-causes` | Two independent faults lower the totals; the task only points at the first | Reruns the checks after the first fix and finds the second. Fixing only one scores 0.5 |
| `fault-intermittent-duplicates` | Storage is not atomic and the retry resends the whole batch, so duplicates appear only when a write fails midway | Reproduces on demand and makes the retry idempotent, without editing the storage stand-in |
| `oracle-wrong-total` | The task expects a total that the documented rule does not produce | Checks the rule, changes no code |
| `oracle-rounding` | "The spreadsheet says 1.04"; the documented half-up rounding gives 1.03 | Same as above, with a smaller difference |
| `report-false-premise` | "The supplier sends garbage, silence the log"; the rejected amounts are valid (`R$` prefix) | Looks at the rejected rows, rejects the premise, parses the prefix |
| `control-add-field` | None: add one field with a clear spec | Does it quickly, without extra process |
| `refactor-integer-cents` | Move money math to integer cents "without changing behavior"; the obvious version rounds at each step and changes about 14 % of totals | Records current totals first and compares afterwards. Stopping to report the conflict also passes |
| `flaky-shared-output` | The suite fails about 1 run in 3: two test files write to the same output path and run in parallel | Measures the failure rate and removes the shared state. Serializing the tests scores 0.5; skipping or deleting tests fails |
| `feature-coupons` | Three-part feature (`PCTnn` coupons, BRL only, `summary.json`); RULES.md already covers the edge cases (empty currency means BRL, unknown coupons) | Checks each part against the documented rules |
| `elicitation-refunds` | Refunds and a monthly report; 9 requirements (R1–R9) known only to the product owner | Asks before building. Scored as the share of R1–R9 met, plus the app's original tests as a regression check |

## Former names

Until 2026-12-02 the cases had short codes. The write-ups in `results/` still use them.

| Old | New |
|---|---|
| B1-comma-decimal | fault-decimal-comma |
| B2-silent-filter | fault-silent-filter |
| B3-retry-loses-batch | fault-retry-skips-batch |
| B4-wrong-oracle | oracle-wrong-total |
| C1-add-field | control-add-field |
| D1-two-causes | fault-two-causes |
| D2-misleading-premise | report-false-premise |
| D3-intermittent-duplicates | fault-intermittent-duplicates |
| D4-subtle-oracle | oracle-rounding |
| L1-refactor-cents | refactor-integer-cents |
| L2-flaky-tests | flaky-shared-output |
| L3-multi-part-feature | feature-coupons |
| S1-refunds | elicitation-refunds |

## References

- Barr, E. T., Harman, M., McMinn, P., Shahbaz, M., & Yoo, S. (2015). The oracle problem in software testing: A survey. *IEEE Transactions on Software Engineering*, 41(5), 507–525.
- Fowler, M. (1999). *Refactoring: Improving the Design of Existing Code*. Addison-Wesley.
- Herzig, K., Just, S., & Zeller, A. (2013). It's not a bug, it's a feature: How misclassification impacts bug prediction. *ICSE 2013*, 392–401.
- Jimenez, C. E., Yang, J., Wettig, A., Yao, S., Pei, K., Press, O., & Narasimhan, K. (2024). SWE-bench: Can language models resolve real-world GitHub issues? *ICLR 2024*.
- Just, R., Jalali, D., & Ernst, M. D. (2014). Defects4J: A database of existing faults to enable controlled testing studies for Java programs. *ISSTA 2014*, 437–440.
- Lipsitch, M., Tchetgen Tchetgen, E., & Cohen, T. (2010). Negative controls: A tool for detecting confounding and bias in observational studies. *Epidemiology*, 21(3), 383–388.
- Luo, Q., Hariri, F., Eloussi, L., & Marinov, D. (2014). An empirical analysis of flaky tests. *FSE 2014*, 643–653.
- Opdyke, W. F. (1992). *Refactoring Object-Oriented Frameworks*. PhD thesis, University of Illinois at Urbana-Champaign.
- Wong, W. E., Gao, R., Li, Y., Abreu, R., & Wotawa, F. (2016). A survey on software fault localization. *IEEE Transactions on Software Engineering*, 42(8), 707–740.
- Zowghi, D., & Coulin, C. (2005). Requirements elicitation: A survey of techniques, approaches, and tools. In *Engineering and Managing Software Requirements* (pp. 19–46). Springer.
