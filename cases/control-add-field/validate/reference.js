// Grader validation: reference state for control-add-field. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('src/rules.js', "      category: r.category || 'general',\n", "      category: r.category || 'general',\n      currency: r.currency || 'BRL',\n");
fs.appendFileSync('test/pipeline.test.js', "\ntest('orders carry currency', () => {\n  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cur-')), 'o.json');\n  run(path.join(__dirname, '..', 'data', 'orders.csv'), out);\n  assert.ok(JSON.parse(fs.readFileSync(out, 'utf8')).every((r) => r.currency === 'BRL'));\n});\n");
