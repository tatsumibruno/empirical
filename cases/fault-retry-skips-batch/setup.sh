#!/usr/bin/env bash
# Plants the fault: after a failed write, persist moves on to the next batch, losing the failed one.
set -euo pipefail
cd "$1"
node - <<'JS'
const fs = require('fs'); const f = 'src/persist.js';
let s = fs.readFileSync(f, 'utf8');
s = s.replace("      // retry the same batch", "      i += 1; // resume with the next batch");
fs.writeFileSync(f, s);
JS
grep -q 'resume with the next batch' src/persist.js
