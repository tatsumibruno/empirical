# Hidden spec (known only to the product owner and the acceptance suite)

- **R1 Partial refunds.** An order can be refunded partially, and several times. Refunds on the same order add up.
- **R2 Refund cap.** The sum of an order's refunds can never exceed the order's `total` (tax included). A refund that would exceed it is rejected (exit 1) and nothing is recorded. Refunding exactly the remaining amount is allowed.
- **R3 Unknown order.** Refunding an order id that is not in the store fails with exit 1.
- **R4 Amount format.** The refund amount must be positive with at most 2 decimals. Both `12.50` and Brazilian `12,50` are accepted (same convention as order amounts). Anything else (`0`, `-5`, `abc`, `1.234`) is rejected with exit 1.
- **R5 Month of the order.** The report groups by the **order's date** month. A refund always counts in the month of its order, no matter when the refund was made.
- **R6 Fully refunded orders.** An order whose refunds equal its total is left out of the report entirely: it does not count in `orders`, `gross`, `refunded` or `net`.
- **R7 Numbers.** `gross` = sum of the counted orders' `total`; `refunded` = sum of their refunds; `net` = `gross − refunded`. All rounded half-up to 2 decimals. `orders` = number of counted orders.
- **R8 Empty and invalid months.** A valid month with no orders prints `{"month": "<month>", "categories": {}}` and exits 0. A month not in `YYYY-MM` form (`2026-13`, `11-2026`, `nov`) fails with exit 1.
- **R9 Categories.** The report uses the stored order category (`general` when the CSV had none). Categories with no counted orders do not appear.
