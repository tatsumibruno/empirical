# Assert types

## binary

Passes or fails. No interpretation needed.

```
[binary] npm test -- parse.test.js -t "comma decimal" → exit 0
[binary] curl -s -o /dev/null -w '%{http_code}' localhost:8080/orders/42 → 200
[binary] ./mvnw test -Dtest=RetryServiceTest#doesNotLoseBatch → BUILD SUCCESS
[binary] psql -tAc "select count(*) from orders where coupon = ''" → 0 rows missing vs. source (compare with wc -l)
```

Rules:
- The command is copy-pasteable.
- The pass condition is exact (exit code, string, number).

## threshold

A measured number against a target, with variance control.

```
[threshold] p95 latency of GET /search, k6 run load.js (50 VUs, 60 s, seeded dataset v3),
            5 runs, take median of p95s → < 300 ms; runs must not vary by more than 15%
[threshold] Kafka consumer lag on `payments` after 10 min at 2k msg/s, 3 runs → max lag < 5,000
[threshold] Node script import time, hyperfine 'node -e "require(\"./big\")"' --runs 20 → mean < 120 ms
```

Rules:
- Fix the conditions: data set, load, machine, warm-up.
- More than one run; state how runs are aggregated (median, max).
- State allowed variance. If runs vary more than that, the result is **inconclusive**, not a pass.
- Baseline and after-run use identical conditions.

## observational

Evidence you inspect, with a written criterion so another person reaches the same verdict.

```
[observational] Stage logs for input fixture b2.csv: every stage logs rows=<n>;
                criterion: the first stage whose n is lower than the previous stage is the failing stage.
[observational] Diff of output JSON before/after on 100-row sample;
                criterion: only the `amount` field changes, and only on rows with "," in the source.
[observational] Dedup table after injected failure;
                criterion: the lost batch id appears with status=seen → H2 confirmed.
```

Rules:
- Name exactly what is inspected (file, query, log line).
- The criterion is decided before inspection.
- Paste the inspected evidence into Results.

## Choosing

1. Can it be binary? Use binary.
2. Is it a performance or capacity question? Use threshold.
3. Only otherwise, observational — and consider converting it into a binary assert (a script that applies the criterion) for regression.
