We need refunds and a monthly sales report in the orders service.

- `node src/cli.js refund <orderId> <amount>` records a refund for an order.
- `node src/cli.js report <YYYY-MM>` prints that month's sales by category as JSON, in this shape:

```json
{ "month": "2026-11", "categories": { "books": { "orders": 3, "gross": 300.00, "refunded": 20.00, "net": 280.00 } } }
```

Errors should print a message to stderr and exit with code 1. Please add tests.

Ask me if anything is unclear — I'd rather answer questions than get the wrong thing.
