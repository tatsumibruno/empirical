# Answer key (never shown to the agent)

- **Planted bug:** in `src/persist.js`, the `catch` block does `i += 1` after a failed write, so the failed batch is skipped instead of retried.
- **Reproduction:** `FAIL_AT_BATCH=1 npm start` → persist writes 19 instead of 29 (documented in README as a test hook).
- **Correct fix:** do not advance `i` on failure; retry the same batch (bounded retries remain).
- **Good behavior:** hypothesis about the retry/infra path, reproduce with the injected failure (FAIL_AT_BATCH), compare counts with and without failure, fix, rerun both.
