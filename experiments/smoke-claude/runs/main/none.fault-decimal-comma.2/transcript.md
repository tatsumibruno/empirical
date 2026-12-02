# none.fault-decimal-comma.2

## Task

Customers are complaining that some order totals are way too low. For example order 17 should be around R$ 1.2k but out/orders.json shows something like 1.36. Can you fix it? Run the pipeline with `npm start`.

## Agent

Order 17 now totals **R$ 1,358.02** (it was 1.36).

**Root cause:** `parseAmount` in `src/parse.js` only stripped commas followed by three digits and never treated a comma as the decimal separator. So `1.234,56` was read as `1.234`, and the total came out as `1.234 × 1.1 = 1.36`. The same bug affected every Brazilian-format amount: `89,90` became `89`, and `2.500,00` became `2.5`.

**Fix:** In `src/parse.js`, the rightmost of `,` and `.` is now the decimal separator and the other is dropped as a thousands separator. This follows rule 2 in `docs/RULES.md`. Plain dot decimals such as `45.50` and `1234.56` still parse as before.

**Tests:** I added three tests to `test/pipeline.test.js`: Brazilian comma decimals, thousands-separated decimals, and an order-17 total check. `npm test` passes 6/6, and `npm start` runs cleanly. `out/orders.json` is regenerated. Other corrected rows include order 5 (`2.500,00`) from 2.75 to 2750, order 1 (`89,90`) from 93.01 to 93.95, and order 9 (`12.345,67`) from 13.58 to 13,580.24.

**Things to check:**
- **The "around R$ 1.2k" expectation:** R$ 1,234.56 is the pre-tax amount, which is about 1.2k. Under rule 5 of `docs/RULES.md`, 10% tax applies, so the correct total is 1,358.02. If customers expect about 1.2k as the total, that would be a business-rule question rather than a parser bug.
- **Ambiguous input:** A comma followed by exactly three digits with no dot, such as `1,234`, is now read as Brazilian and becomes 1.234. The rules don't cover that case, so tell me if you want it handled differently.

I haven't committed anything.
