// Grader validation: naive state for D2-misleading-premise. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/rules.js', "    if (!(r.amount > 0)) { note(`rejected id=${r.id} reason=amount`); continue; }", '    if (!(r.amount > 0)) continue;');
