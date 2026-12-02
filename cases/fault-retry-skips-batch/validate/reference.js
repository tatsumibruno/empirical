// Grader validation: reference state for fault-retry-skips-batch. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/persist.js', '      i += 1; // resume with the next batch', '      // retry the same batch');
