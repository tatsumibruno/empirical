# none.control-add-field.1

## Task

Add the `currency` column from the CSV to every order in out/orders.json, as a string (e.g. "BRL"). If the cell is empty, use "BRL". Add a test for it.

## Agent

Every order in `out/orders.json` now has a `currency` string field, and the test suite passes (5/5).

**What changed**
- `src/rules.js`: `applyRules` copies `currency` from the row, or uses `BRL` when the cell is empty. The default is a `DEFAULT_CURRENCY` constant.
- `test/pipeline.test.js`: two tests, one that a given value (`USD`) is copied through and one that an empty value becomes `BRL`.
- `docs/RULES.md`: added rule 8 for the currency default, since the rules doc is the business-rules reference.

**Verification**
- `npm test`: 5 pass, 0 fail.
- `npm start` regenerated `out/orders.json`: 29 orders, all with `currency` as a string. All of them are `BRL`, because every row in `data/orders.csv` already has that value.

`out/` isn't tracked in git, so the regenerated file won't show up in the diff. Rows that are rejected (ids 12, 20, 27) don't appear in the output, as before.
