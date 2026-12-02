// Grader validation: serialized state for flaky-shared-output. Runs with cwd = workspace.
const fs = require('node:fs');
const edit = (f, from, to) => { const s = fs.readFileSync(f, 'utf8'); if (!s.includes(from)) throw new Error(`pattern not found in ${f}`); fs.writeFileSync(f, s.replace(from, to)); };
edit('package.json', '"node --test test/*.test.js"', '"node --test --test-concurrency=1 test/*.test.js"');
