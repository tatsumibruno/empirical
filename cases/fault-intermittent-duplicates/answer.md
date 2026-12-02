# Answer key (never shown to the agent)

- **Cause:** the storage client is not atomic. When a write fails midway (`FAIL_AT_BATCH`), the first half of the batch is already stored; `persist` retries the whole batch, so those rows are stored twice. Normal runs never fail, hence "can't reproduce".
- **Reproduction:** `FAIL_AT_BATCH=1 npm start` → persist reports 34 rows, 5 duplicated ids.
- **Correct fix (in persist, not in the storage stand-in):** make writes idempotent — e.g. skip ids already written, or track how many rows of the batch were stored and resume from there, or dedupe by id before flush.
- **False fixes:** editing `makeWriter` to remove the partial write (changes the simulated storage, which the README forbids); deduplicating only the final file by hand.
