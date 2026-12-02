'use strict';
// Extra metrics computed after the runs: mutation score of the agent's tests and blind review.
const path = require('node:path');
const fs = require('node:fs');
const { run, writeJson, pool } = require('./util');
const { runDir } = require('./runner');

async function scoreRuns(x, label, { mutation = true, review = true, force = false, onResult = () => {} } = {}) {
  const dir = runDir(x, label);
  const metas = fs.existsSync(dir) ? fs.readdirSync(dir).map((d) => path.join(dir, d, 'meta.json')).filter((f) => fs.existsSync(f)) : [];
  const redact = x.arms.map((a) => a.name).concat(x.redact || []).join(',');
  const tasks = metas.map((f) => async () => {
    const m = JSON.parse(fs.readFileSync(f, 'utf8'));
    const c = x.caseDefs.find((k) => k.id === m.case);
    const ws = m.workspace ? path.resolve(x.dir, m.workspace) : null;
    if (!c || !ws || !fs.existsSync(ws)) return m;
    if (mutation && (force || m.mutation === undefined)) {
      const r = await run('node', [path.join(__dirname, 'mutate.js'), ws, String(x.mutants || 20), c.test_command, c.mutation_scope]);
      try { const j = JSON.parse(r.stdout); m.mutation = j.mutants ? j.score : null; m.mutation_detail = j; } catch { m.mutation = null; }
    }
    if (review && (force || m.review === undefined)) {
      const req = c.spec ? path.join(c.dir, c.spec) : '-';
      const r = await run('node', [path.join(__dirname, 'review.js'), ws, c.taskFile, req, x.reviewer_model || 'sonnet', redact]);
      try { const j = JSON.parse(r.stdout); m.review = typeof j.mean === 'number' ? j.mean : null; m.review_detail = j; } catch { m.review = null; }
    }
    writeJson(f, m);
    onResult(m);
    return m;
  });
  return pool(tasks, x.jobs);
}

module.exports = { scoreRuns };
