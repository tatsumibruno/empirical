# scientific-method.control-add-field.1

## Task

Add the `currency` column from the CSV to every order in out/orders.json, as a string (e.g. "BRL"). If the cell is empty, use "BRL". Add a test for it.

## Agent

empirical: micro — a well-specified data transform with a cheap test assert, and the change is reversible.

Every order in `out/orders.json` now has a `currency` string. Empty CSV cells become `"BRL"`. All 29 orders in the current output are `"BRL"`, since the source CSV uses `BRL` throughout.

**Changes**
- `src/rules.js`: each output order gets `currency: r.currency || 'BRL'`.
- `test/pipeline.test.js`: a new test runs the pipeline on a small CSV with one `USD` row and one empty-currency row. It checks that the first is `"USD"` and the second is `"BRL"`.
- `out/orders.json`: regenerated with `npm start`. This directory didn't exist before, so it's a new file.
- `.empirical/notebook.md`: created with the header and one log line.

**Empirical cycle**
- H: If `applyRules` copies `currency` as `r.currency || 'BRL'`, every output order has a string currency and an empty cell becomes `"BRL"`.
- E: the one-line change in `src/rules.js`.
- A: `npm test` → all 4 pass.
- Baseline: before the change, the new test failed with `undefined !== 'USD'`, so the baseline check did fail first.

**Choices I made**
- Currency is passed through as-is, not validated or normalized. The `parse` step already trims whitespace.
- I didn't update `docs/RULES.md`. The rule for currency defaulting to `BRL` is a one-line addition if you want it documented.
