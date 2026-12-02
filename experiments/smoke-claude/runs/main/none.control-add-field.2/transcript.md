# none.control-add-field.2

## Task

Add the `currency` column from the CSV to every order in out/orders.json, as a string (e.g. "BRL"). If the cell is empty, use "BRL". Add a test for it.

## Agent

Every order in `out/orders.json` now has a `currency` string field. The value is `"BRL"` for all 29 orders, because every `currency` cell in `data/orders.csv` is already `BRL`. The test suite passes (4/4).

The file didn't exist before, so `npm start` created it. The pipeline builds it from the CSV, so I changed the pipeline rather than editing the JSON by hand. That way the field appears on every future run.

Changes:
- **`src/rules.js`**: each output order gets `currency: r.currency || 'BRL'`.
- **`test/pipeline.test.js`**: new test using a temporary CSV with `USD`, an empty cell, and a missing trailing cell. It checks that `USD` is kept, the empty cell becomes `"BRL"`, and every value is a string.
- **`docs/RULES.md`**: added rule 8 describing the currency field and its default. This wasn't in your request; I added it because the business rules doc lists each output field. Easy to drop if you don't want it.

Nothing is committed.
