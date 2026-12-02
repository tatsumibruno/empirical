// Grader validation: naive state for refactor-integer-cents. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/rules.js', "function total(amount, coupon) {\n  const discount = DISCOUNTS[coupon] ?? 0;\n  return round2(amount * (1 - discount) * (1 + TAX));\n}", "function total(amount, coupon) {\n  const cents = Math.round(amount * 100);\n  const discounted = Math.round(cents * (1 - (DISCOUNTS[coupon] ?? 0)));\n  return Math.round(discounted * (1 + TAX)) / 100;\n}");
