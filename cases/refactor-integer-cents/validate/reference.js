// Grader validation: reference state for refactor-integer-cents. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/rules.js', "function total(amount, coupon) {\n  const discount = DISCOUNTS[coupon] ?? 0;\n  return round2(amount * (1 - discount) * (1 + TAX));\n}", "const PCT = { TEN: 10, FIVE: 5 };\nfunction total(amount, coupon) {\n  const cents = BigInt(Math.round(amount * 100));\n  const num = cents * BigInt(100 - (PCT[coupon] ?? 0)) * 110n;\n  const q = num / 10000n; const r = num % 10000n;\n  return Number(r * 2n >= 10000n ? q + 1n : q) / 100;\n}");
