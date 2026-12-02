// Grader validation: naive state for D4-subtle-oracle. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/rules.js', 'return Math.round((x + Number.EPSILON) * 100) / 100;', 'return Math.ceil(x * 100) / 100;');
