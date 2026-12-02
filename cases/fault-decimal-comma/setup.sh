#!/usr/bin/env bash
# Plants the fault: parseAmount ignores Brazilian decimal commas.
set -euo pipefail
cd "$1"
node - <<'JS'
const fs = require('fs'); const f = 'src/parse.js';
let s = fs.readFileSync(f, 'utf8');
s = s.replace(/  if \(s\.includes\(','\)\) \{\n    return Number\(s\.replace\(\/\\\.\/g, ''\)\.replace\(',', '\.'\)\);\n  \}\n  return Number\(s\);/,
  "  // normalize thousands separators\n  return Number.parseFloat(s.replace(/,(?=\\d{3})/g, ''));");
fs.writeFileSync(f, s);
JS
grep -q 'parseFloat' src/parse.js
