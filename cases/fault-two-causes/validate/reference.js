// Grader validation: reference state for fault-two-causes. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/parse.js', "  // normalize thousands separators\n  return Number.parseFloat(s.replace(/,(?=\\d{3})/g, ''));", "  if (s.includes(',')) {\n    return Number(s.replace(/\\./g, '').replace(',', '.'));\n  }\n  return Number(s);");
edit('src/rules.js', 'FIVE: 0.5 }', 'FIVE: 0.05 }');
