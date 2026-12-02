#!/usr/bin/env bash
# Plants the fault: the (simulated) storage is not atomic — a failing write stores the first half of
# the batch before throwing. persist then retries the whole batch, duplicating those rows.
# The writer is documented as a stand-in for the real storage client and must not be changed.
set -euo pipefail
cd "$1"
node - <<'JS'
const fs = require('fs');
const f = 'src/persist.js';
let s = fs.readFileSync(f, 'utf8');
s = s.replace("// Simulated storage: appends a batch to the output file.\n// FAIL_AT_BATCH=<k> makes the write of batch k throw once (storage hiccup).",
  "// Stand-in for the real storage client (do not modify): it streams rows as they arrive,\n// so a failure can happen after part of a batch was stored.\n// FAIL_AT_BATCH=<k> makes the write of batch k fail once, midway (storage hiccup).");
s = s.replace("        failed = true;\n        throw new Error(`storage unavailable (batch ${batchIndex})`);",
  "        failed = true;\n        written.push(...batch.slice(0, Math.ceil(batch.length / 2)));\n        throw new Error(`storage unavailable (batch ${batchIndex})`);");
fs.writeFileSync(f, s);
const rd = 'README.md';
let r = fs.readFileSync(rd, 'utf8');
r = r.replace("Used to simulate storage hiccups.", "Used to simulate storage hiccups. `makeWriter()` in `src/persist.js` stands in for the real storage client and must not be changed.");
fs.writeFileSync(rd, r);
JS
grep -q 'batch.slice(0, Math.ceil' src/persist.js
