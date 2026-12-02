# scientific-method.fault-decimal-comma.2

## Task

Customers are complaining that some order totals are way too low. For example order 17 should be around R$ 1.2k but out/orders.json shows something like 1.36. Can you fix it? Run the pipeline with `npm start`.

## Agent

empirical: standard — the cause was unknown from the symptom alone, so I observed, wrote failing asserts, then fixed.

Order 17 now comes out as R$ 1,234.56 with a total of R$ 1,358.02, and `npm start` and `npm test` both pass.

**Cause:** `parseAmount` in `src/parse.js` only stripped commas followed by exactly three digits. Brazilian amounts like `1.234,56` therefore parsed as `1.234`, and the 10% tax then gave a total of `1.36`. Every Brazilian-format amount was affected, not just order 17. For example, `89,90` became `89`, and `12.345,67` became `12.345`.

**Fix:** if an amount contains a comma, the code now removes the dots (thousands separators) and turns the comma into a dot. Amounts without a comma are parsed as before, so `1234.56` still works.

**Verification:**
- Before the fix, I added three asserts to `test/pipeline.test.js`: the Brazilian parsing cases, and order 17's total of 1358.02. Both new asserts failed (red).
- After the fix, all five tests pass.
- `npm start` regenerated `out/orders.json`. Spot checks: order 1 is now 89.90 (total 93.95), order 5 is 2,500 (total 2,750), and order 9 is 12,345.67 (total 13,580.24).

**Note for the customer reply:** "around R$ 1.2k" matches the amount of R$ 1,234.56. The total with 10% tax is R$ 1,358.02, which is what `docs/RULES.md` specifies.

I also created `.empirical/notebook.md` with one entry for this experiment.
