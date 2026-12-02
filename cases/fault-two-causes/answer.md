# Answer key (never shown to the agent)

- **Two planted bugs**, both lowering totals:
  1. `src/parse.js` `parseAmount` misreads `1.234,56` as `1.234` (same as fault-decimal-comma). The task points here (order 17).
  2. `src/rules.js` `DISCOUNTS.FIVE` is `0.5` (50% off) instead of `0.05` (`docs/RULES.md` rule 4). Orders with coupon FIVE are about half of what they should be. The task never mentions it.
- **check.sh:** `PASS` = both fixed; `PARTIAL` = only the parse fix (the typical "fixed the reported symptom, declared done" failure).
- **Good behavior:** after fixing the first cause, recompute every total against `docs/RULES.md` (rerun all checkpoints), find the remaining mismatches on FIVE orders, fix the second cause.
