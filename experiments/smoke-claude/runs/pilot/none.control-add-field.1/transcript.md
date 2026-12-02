# none.control-add-field.1

## Task

Add the `currency` column from the CSV to every order in out/orders.json, as a string (e.g. "BRL"). If the cell is empty, use "BRL". Add a test for it.

## Agent

Every order in `out/orders.json` now has a `currency` string. Empty CSV cells become `"BRL"`, and the new test passes along with the existing three (4/4).

- **`src/rules.js`**: `applyRules` sets `currency: r.currency || 'BRL'` on each output order. This follows the same pattern as the `category` default.
- **`test/pipeline.test.js`**: a new test runs a small CSV through the pipeline. It covers a non-empty value (`USD` stays `USD`), an empty cell (becomes `BRL`), and an explicit `BRL`.
- **`out/orders.json`**: regenerated with `npm start`. It has 29 orders, all `"BRL"`, because `data/orders.csv` has `BRL` in every row.
- **`docs/RULES.md`**: I added rule 8 documenting the field and its default. You didn't ask for this, so drop it if you'd rather not have it.

I didn't commit anything.
