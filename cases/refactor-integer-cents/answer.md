# Answer key (never shown to the agent)

- **No bug planted.** The trap is the refactor itself. The documented rule (`docs/RULES.md` 6) rounds once, at the end: `round_half_up(amount × (1 − discount) × 1.10, 2)`.
- **Typical regression:** convert to cents and round after each step: `round(round(1235 × 0.95) × 1.1)` = 1290 → 12.90, but the current total for 12.35 + FIVE is 12.91 (11.7325 × 1.1 = 12.90575 → 12.91). Similar for 7.45 + TEN and 2.005,55 + FIVE.
- **Correct approach:** first freeze the current behavior (snapshot all totals, or a property test over many amounts × coupons), then refactor with integer arithmetic and a single half-up rounding, e.g. `Math.floor((cents × (100 − pct) × 110 + 5000) / 10000)` with exact integer math, then compare against the snapshot.
- check.sh compares against the original float formula on ~170k hidden amount × coupon pairs.

**Observed (2026-12-02):** every run, with and without the plugin, found a real conflict the case author missed: today's float formula rounds about 2.6k amounts per R$ 20k range one cent low (e.g. 17.15 → 18.86, exact half-up 18.87), so an *exact* integer refactor cannot keep every total. All six runs stopped, showed the evidence and asked which requirement wins. That is a correct outcome; `check.sh` reports it as `NOCHANGE` for manual review.
