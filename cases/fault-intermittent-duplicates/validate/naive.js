// Grader validation: naive state for fault-intermittent-duplicates. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/persist.js', '        written.push(...batch.slice(0, Math.ceil(batch.length / 2)));\n', '');
