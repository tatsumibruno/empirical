Three changes to the pipeline, please:

1. New coupon family `PCTnn` — `nn` percent off, for nn from 1 to 50 (e.g. `PCT15` = 15% off).
2. We only process BRL orders now. Orders in any other currency must be rejected and logged with `reason=currency`, like the other rejections.
3. Every run must also write `summary.json` in the same folder as the orders output, with the number of orders and the sum of their totals per category: `{ "books": { "count": 3, "total": 123.45 }, ... }` (sum rounded to 2 decimals).

Keep `docs/RULES.md` up to date. Run with `npm start`, tests with `npm test`.
