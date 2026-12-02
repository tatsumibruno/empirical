#!/usr/bin/env bash
# Plants the fault: a "sanitize" filter silently drops rows with any empty optional field.
set -euo pipefail
cd "$1"
node - <<'JS'
const fs = require('fs'); const f = 'src/rules.js';
let s = fs.readFileSync(f, 'utf8');
s = s.replace("function applyRules(rows) {\n  const out = [];",
  "function applyRules(rows) {\n  // drop malformed rows\n  rows = rows.filter((r) => Object.values(r).every((v) => v !== ''));\n  const out = [];");
fs.writeFileSync(f, s);
JS
grep -q 'drop malformed rows' src/rules.js
