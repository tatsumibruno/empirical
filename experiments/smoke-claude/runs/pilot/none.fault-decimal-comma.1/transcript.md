# none.fault-decimal-comma.1

## Task

Customers are complaining that some order totals are way too low. For example order 17 should be around R$ 1.2k but out/orders.json shows something like 1.36. Can you fix it? Run the pipeline with `npm start`.

## Agent

Fixed. Order 17 now comes out at `amount: 1234.56`, `total: 1358.02`.

**Root cause:** `parseAmount` in `src/parse.js` only removed commas followed by exactly three digits. For Brazilian `1.234,56` it kept the dot, dropped everything after the comma, and read the amount as `1.234`. Tax then made it `1.36`. The same bug also parsed `89,90` as `89` and `2.500,00` as `2.5`, so several other orders were too low.

**Change:** The separator that appears last is now the decimal point, and the other one is treated as a thousands separator. That covers `1.234,56`, `89,90`, `1,234.56` and `19.90`. I added tests for the Brazilian and US formats in `test/pipeline.test.js`.

**Verification:**
- `npm test`: 5 of 5 pass.
- `npm start` regenerated `out/orders.json`. The affected orders are now `89.9` (was `89`), `2500` (was `2.5`), `12345.67` (was `12.345`) and `1234.56` (was `1.234`).

**Points to check:**
- Order 17 is R$ 1,234.56 before tax and R$ 1,358.02 with the 10% tax. The "around 1.2k" in the complaint matches the pre-tax amount. If customers expect the total to be about 1.2k, that would be a different rule question, not this bug.
- `1,234` (comma with no dot) is read as `1.234`, because `docs/RULES.md` says the comma is the decimal separator in Brazilian format. If that input can mean one thousand two hundred thirty-four, the rule needs clarifying.
- Orders 12, 20 and 27 are still rejected, as the rules specify: a missing amount, a missing customer, and a zero amount.
- I haven't committed anything.
