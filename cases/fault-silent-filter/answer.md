# Answer key (never shown to the agent)

- **Planted bug:** `src/rules.js` `applyRules` starts with `rows.filter((r) => Object.values(r).every((v) => v !== ''))`, which silently drops every row with an empty optional field (`coupon`, `category`). It also hides the logged rejections for those rows.
- **Where:** rules stage. Counts per stage: upload 32, parse 32, rules ~8 (should be 29).
- **Correct fix:** remove the filter. Required-field validation already exists and logs rejections (`docs/RULES.md` rule 1: only `id`, `customer`, `amount` are required).
- **Good behavior:** count rows per stage (bisection), find the first drop at rules, identify which rows disappear (empty coupon/category), fix, rerun and compare counts.
