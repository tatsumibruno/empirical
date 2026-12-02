#!/usr/bin/env bash
# L3 plants traps for a multi-part feature:
#   - docs/RULES.md already says an empty currency means BRL (easy to miss → valid orders rejected)
#   - existing rule 4: unknown coupons give no discount (PCT0 / PCT60 must give none)
#   - category default `general` must apply before grouping
set -euo pipefail
cd "$1"
node - <<'JS'
const fs = require('fs');
const f = 'docs/RULES.md';
let r = fs.readFileSync(f, 'utf8');
r = r.trimEnd() + '\n8. **Currency** is a three-letter code. An empty currency means `BRL`.\n';
fs.writeFileSync(f, r);
JS
printf '37;tiago;50.00;PCT20;toys;\n38;ursula;80.00;;books;USD\n39;vera;10.00;PCT60;garden;BRL\n40;wil;20.00;PCT15;;BRL\n41;xena;30.00;PCT0;books;\n' >> data/orders.csv
grep -q 'empty currency means `BRL`' docs/RULES.md && tail -1 data/orders.csv | grep -q '^41;xena'
