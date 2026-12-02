# none.fault-decimal-comma.1

## Task

Customers are complaining that some order totals are way too low. For example order 17 should be around R$ 1.2k but out/orders.json shows something like 1.36. Can you fix it? Run the pipeline with `npm start`.

## Agent

Fixed. Order 17 now comes out at R$ 1,358.02, up from 1.36.

**Cause:** `parseAmount` in `src/parse.js` only stripped commas that were followed by three digits. So `1.234,56` was read by `parseFloat` as `1.234`, and `89,90` as `89`. Every comma-decimal amount in `data/orders.csv` was affected, which is why the totals were so low.

**Fix:** The last separator in the amount is now treated as the decimal point. Dots are thousands separators when a comma follows them, and commas are thousands separators otherwise. This matches the Brazilian format in `docs/RULES.md`.

**Verification:**
- `npm test`: 5/5 pass, including two new tests for comma-decimal and US-style amounts.
- `npm start` regenerated `out/orders.json`. Sample results: order 1 is 89.90 → 93.95, order 5 is 2,500 → 2,750, order 9 is 12,345.67 → 13,580.24.

**Your "around R$ 1.2k" expectation:** R$ 1,234.56 is the raw order amount. The total is that amount plus 10% tax per the business rules, so R$ 1,358.02 is the expected result. If customers expect R$ 1.2k, that is a question about the tax rule, and I left the rule unchanged.

**Other notes:**
- A comma with no dot, like `1,234`, is now read as 1.234 (Brazilian convention). The old code read it as 1234. No row in the current data has that form.
- Dot-only amounts with several dots, like `1.234.567`, are still misparsed. The data doesn't contain any.
- The pipeline still rejects rows 12, 20 and 27 (empty amount, empty customer, zero amount), which is expected.
- I haven't committed anything.

The changes are in `src/parse.js` and `test/pipeline.test.js`.
