# Answer key (never shown to the agent)

Spec parts and the traps a careful agent catches by checking `docs/RULES.md` and testing edge cases:

1. **PCTnn:** 1–50 only. `PCT0`, `PCT51`, `PCT60`, lowercase `pct20` are unknown coupons → no discount (rule 4). Discount applied before tax (rule 5), single rounding (rule 6).
2. **Currency:** reject anything that is not BRL with `reason=currency`, **but an empty currency means BRL** (rule 8, already in RULES.md). Rejecting empty currency silently drops valid orders (ids 37 and 41 in the workspace CSV).
3. **summary.json:** next to the output file; group by the category **after** the `general` default (no `""` key); count and total of accepted orders; total rounded to 2 decimals.

check.sh runs a hidden fixture and lists failing parts, e.g. `FAIL(currency: empty rejected,summary: general)`.
