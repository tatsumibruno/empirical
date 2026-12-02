// Grader validation: reference state for flaky-shared-output. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
for (const f of ['test/pipeline.test.js', 'test/batches.test.js']) edit(f, "const OUT = path.join(__dirname, '..', 'out', 'test-output.json');", "const OUT = path.join(require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(), 't-')), 'o.json');");
