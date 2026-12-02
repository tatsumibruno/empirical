// Grader validation: reference state for fault-silent-filter. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/rules.js', "  // drop malformed rows\n  rows = rows.filter((r) => Object.values(r).every((v) => v !== ''));\n", '');
