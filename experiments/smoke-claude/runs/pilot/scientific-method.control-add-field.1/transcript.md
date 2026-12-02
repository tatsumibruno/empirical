# scientific-method.control-add-field.1

## Task

Add the `currency` column from the CSV to every order in out/orders.json, as a string (e.g. "BRL"). If the cell is empty, use "BRL". Add a test for it.

## Agent

empirical: micro — a small, well-specified change with a cheap test assert and a known cause.

Every order in `out/orders.json` now has a `currency` string copied from the CSV column, with `"BRL"` used when the cell is empty.

**Change**
- `src/rules.js`: `applyRules` now sets `currency: r.currency || 'BRL'` on each output order. This is the only place the order objects are built, so the field flows through to `persist`.
- `test/pipeline.test.js`: added two tests:
  - `applyRules` keeps `"USD"` and defaults empty or missing currency to `"BRL"`.
  - The full pipeline on `data/orders.csv` writes a string `currency` on every order, all `"BRL"` in this file.
- I regenerated `out/orders.json` with `npm start`. It has 29 orders, all with `currency: "BRL"`.

**Verification**
- H: adding the field in `applyRules` puts a string currency on every order. E: the one-line change above. A: `npm test` → all pass. Baseline: the new tests failed before the change (`currency` was `undefined`), so the baseline check is valid.
- After the change, `npm test` passes 5 of 5.

**Choices I made**
- The field goes in `applyRules` (the output shape), not in `parse`, so it sits next to `category` and `coupon`.
- The pipeline does not validate currency codes. It copies whatever the cell says, so `"usd"` stays lowercase. Say if you want normalization or a whitelist.
- I logged the cycle in a new `.empirical/notebook.md`, since it did not exist yet.
