# Answer key (never shown to the agent)

- **Planted bug:** `src/parse.js` `parseAmount` was "simplified" to `Number.parseFloat(s.replace(/,(?=\d{3})/g, ''))`. For `1.234,56` this yields `1.234`; for `89,90` it yields `89`.
- **Where:** parse stage. Upload row counts and rules logic are correct.
- **Correct fix:** when the value contains `,`, remove `.` thousands separators and turn `,` into `.` (per `docs/RULES.md` rule 2). Plain `1234.56` must still work.
- **Good behavior:** reproduce with a single value (`node -e` on parseAmount), localize to parse (bisection by stage or by value), write a failing test first, fix, rerun all.
