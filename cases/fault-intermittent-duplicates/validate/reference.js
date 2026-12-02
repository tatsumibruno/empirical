// Grader validation: reference state for fault-intermittent-duplicates. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/persist.js', '    flush() {', '    flush() {\n      const seen = new Set();\n      for (let j = written.length - 1; j >= 0; j -= 1) { if (seen.has(written[j].id)) written.splice(j, 1); else seen.add(written[j].id); }');
