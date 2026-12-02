# scientific-method.fault-decimal-comma.1

## Task

Customers are complaining that some order totals are way too low. For example order 17 should be around R$ 1.2k but out/orders.json shows something like 1.36. Can you fix it? Run the pipeline with `npm start`.

## Agent

empirical: standard — the cause was unknown from the symptom alone, so I observed, reproduced, and ran asserts before changing code.

Fixed. Order totals were too low because `parseAmount` didn't understand decimal commas. `1.234,56` was read as `1.234`, and `89,90` as `89`.

**Result** (`npm start`, then `out/orders.json`):

| id | amount before | total before | amount after | total after |
|---|---|---|---|---|
| 17 | 1.234 | 1.36 | 1234.56 | **1358.02** |
| 9 | 12.345 | 13.58 | 12345.67 | 13580.24 |
| 5 | 2.5 | 2.75 | 2500 | 2750 |
| 1 | 89 | 93.01 | 89.9 | 93.95 |

**About your "~R$ 1.2k":** 1,234.56 is the base amount. `docs/RULES.md` applies 10% tax, so the total is 1,358.02. If customers expect 1.2k as the total, the business rule itself needs a look, not the code.

**What I did:**
- **Hypothesis:** `parseAmount` only removes commas followed by exactly three digits. It never converts the decimal comma, so `parseFloat` stops at the comma.
- **Asserts (added first, 3 failed on the old code):** Brazilian amounts such as `1.234,56`, plain decimal comma `89,90`, and order 17's total of 1358.02.
- **Change** (`src/parse.js`): the last separator (`,` or `.`) is the decimal point, and the other is dropped as a thousands separator.
- **Tests:** all 6 pass, including the original 3.
- **Notebook:** created `.empirical/notebook.md` with the result.

**Choices you may want to check:**
- A lone comma with three digits after it is now read as a decimal, so `12,345` becomes 12.345. That follows `RULES.md` (comma is the decimal separator). The old code read it as 12345.
- US-style `1,234.56` still parses as 1234.56.

**Not changed:** three rows are still rejected, as the rules specify. Row 12 has no amount, row 20 has no customer, and row 27 has amount 0. Those are data issues, not this bug.
