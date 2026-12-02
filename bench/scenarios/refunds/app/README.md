# orders-service

Imports orders from CSV into a JSON store and answers queries about them.
The import runs the pipeline below.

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

## CLI

```bash
node src/cli.js import data/orders.csv   # parse, apply rules, store
node src/cli.js show 7                   # print one stored order
```

Errors go to stderr with exit code 1 (2 for usage errors). The store is `.data/store.json`; set `STORE_PATH` to use another file (tests do).
