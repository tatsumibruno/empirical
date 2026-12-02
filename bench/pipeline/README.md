# orders-pipeline

Reads an orders CSV and writes the processed orders as JSON.

```
upload → parse → rules → persist
```

```bash
npm start        # data/orders.csv → out/orders.json
npm test
```

Each stage logs `stage=<name> rows=<n>` to stderr. Business rules: `docs/RULES.md`.

Environment:
- `BATCH_SIZE` — rows per write batch in persist (default 10).
- `FAIL_AT_BATCH` — test hook: the writer throws once when writing this batch index (0-based). Used to simulate storage hiccups.
