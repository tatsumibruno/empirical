# scientific-method.fault-decimal-comma.1

## Task

Customers are complaining that some order totals are way too low. For example order 17 should be around R$ 1.2k but out/orders.json shows something like 1.36. Can you fix it? Run the pipeline with `npm start`.

## Agent

empirical: standard — the cause was unknown from the symptom alone, so I observed, wrote asserts, and confirmed before changing code.

**Fixed.** Order 17 now comes out at `amount: 1234.56` and `total: 1358.02` (it was `1.234` and `1.36`).

**Cause:** `parseAmount` in `src/parse.js` only stripped commas that were followed by exactly three digits. It never converted the decimal comma, so Brazilian amounts were cut off at the comma: `1.234,56` became `1.234`, `12.345,67` became `12.345`, and `89,90` became `89`. Every affected total was shrunk by roughly 1000× or by the lost cents.

**Change:** if the string contains a comma, drop the `.` thousands separators and turn the `,` into a `.`. Otherwise parse it as a plain dot-decimal, as before.

**Verification:**
- Baseline: the two new asserts failed before the change (`actual 1.234` and `actual 1.36`).
- After the change: `npm test` passes 5/5, and `npm start` runs with the same 29 output rows as before.
- The same rows were rejected as before (ids 12, 20, 27: empty amount, missing customer, zero amount). Those are correct per `docs/RULES.md`.

**Choices to review:**
- A dot-only value like `1,234` (no dot, comma as thousands) is now read as `1.234`, not `1234`. The rules only define `1234.56` and `1.234,56`, so this matches the Brazilian reading, but it changes behaviour for that unusual input.
- I did not add a fix for the other affected rows; they are fixed by the same change. Example: id 1, `89,90`, now gives `89.9`.

**Files changed:**
- `src/parse.js`: the parser fix.
- `test/pipeline.test.js`: new asserts for Brazilian amounts and the order 17 total.
- `.empirical/notebook.md`: new file with one entry for this experiment.

I did not commit anything.
