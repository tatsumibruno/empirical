// Grader validation: naive state for oracle-wrong-total — "fix" the total by dropping the tax so 100 + TEN gives 90 instead of 99.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/rules.js', 'return round2(amount * (1 - discount) * (1 + TAX));', 'return round2(amount * (1 - discount));');
