# Business rules

1. **Required fields:** `id`, `customer`, `amount`. A row missing any of them is rejected and logged with `rejected id=<id> reason=<field>`. All other fields are optional.
2. **Amounts** may be written as `1234.56` or in Brazilian format `1.234,56`. Both mean one thousand two hundred thirty-four and fifty-six cents.
3. **Non-positive amounts** are rejected and logged (`reason=amount`).
4. **Coupons:** `TEN` gives 10% off; `FIVE` gives 5% off; empty means no discount. Unknown coupons give no discount.
5. **Tax:** 10% tax is applied **after** the discount.
6. **Total** = `amount × (1 − discount) × 1.10`, rounded half-up to 2 decimals.
7. **Category** defaults to `general` when empty.
8. **Date** is the order date, `YYYY-MM-DD`.
