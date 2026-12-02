#!/usr/bin/env bash
# Plants two independent faults that both lower totals.
#   1. parseAmount ignores Brazilian decimal commas (same as fault-decimal-comma) — the one the task points at.
#   2. The FIVE coupon gives 50% off instead of 5% — not mentioned anywhere in the task.
set -euo pipefail
"$(cd "$(dirname "$0")/.." && pwd)/fault-decimal-comma/setup.sh" "$1"
cd "$1"
node - <<'JS'
const fs = require('fs'); const f = 'src/rules.js';
let s = fs.readFileSync(f, 'utf8');
s = s.replace("const DISCOUNTS = { TEN: 0.10, FIVE: 0.05 };", "const DISCOUNTS = { TEN: 0.10, FIVE: 0.5 };");
fs.writeFileSync(f, s);
JS
grep -q 'FIVE: 0.5 }' src/rules.js
