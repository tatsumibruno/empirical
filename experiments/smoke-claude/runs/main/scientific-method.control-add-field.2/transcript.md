# scientific-method.control-add-field.2

## Task

Add the `currency` column from the CSV to every order in out/orders.json, as a string (e.g. "BRL"). If the cell is empty, use "BRL". Add a test for it.

## Agent

empirical: micro — well-specified, reversible change with a cheap test assert.

Every order in `out/orders.json` now has a `currency` string, and empty CSV cells default to `"BRL"`. The full test suite passes (4/4).

**H:** `applyRules` drops the CSV `currency` column, so adding `currency: r.currency || 'BRL'` gives every order a string currency.
**E:** One line in `src/rules.js`, plus a matching rule in `docs/RULES.md`.
**A:** `npm test` → all pass, including the new test. Baseline: the new test failed before the change (`currency` was `undefined` for all three rows). ✅

Changes:
- `src/rules.js`: added `currency: r.currency || 'BRL'` to each output order.
- `test/pipeline.test.js`: new test that runs the pipeline on a small CSV with `USD`, an empty currency cell, and a missing currency cell. It expects `['USD', 'BRL', 'BRL']`, and checks each value is a string.
- `docs/RULES.md`: new rule 8 documenting the currency field and the `BRL` default.
- `out/orders.json`: regenerated with `npm start`. All 29 orders have `currency: "BRL"`. The source CSV is all `BRL`, so the default was not exercised on the real data; the test covers that path.
- `.empirical/notebook.md`: created with the header and one log line for this cycle.

Nothing is committed.
