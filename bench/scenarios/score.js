#!/usr/bin/env node
// Adds M3 (mutation score) and M4 (blind review) to every run in a scenario output folder and
// prints a Markdown summary per arm.
// Usage: CLAUDE_BIN=claude node bench/scenarios/score.js <out-dir> [--skip-existing]
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const dir = path.resolve(process.argv[2]);
const skip = process.argv.includes('--skip-existing');
const metas = fs.readdirSync(dir).filter((f) => /^[a-z]+\.\d+\.json$/.test(f)).sort();

const rows = [];
for (const f of metas) {
  const p = path.join(dir, f);
  const m = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (!(skip && m.m3 && m.m4)) {
    const mut = spawnSync('node', [path.join(__dirname, 'mutate.js'), m.workspace, '20'], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
    try { m.m3 = JSON.parse(mut.stdout); } catch { m.m3 = { error: mut.stderr.slice(0, 300) }; }
    const rev = spawnSync('node', [path.join(__dirname, 'review.js'), m.workspace], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, env: { ...process.env, SCENARIO: m.scenario } });
    try { m.m4 = JSON.parse(rev.stdout); } catch { m.m4 = { error: rev.stderr.slice(0, 300) }; }
    fs.writeFileSync(p, `${JSON.stringify(m, null, 2)}\n`);
  }
  rows.push(m);
  process.stderr.write(`scored ${f}: m1=${m.m1} m3=${m.m3?.score} m4=${m.m4?.mean}\n`);
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN);
const fmt = (x, d = 1) => (Number.isFinite(x) ? x.toFixed(d) : '—');
const out = [];
out.push('| Arm | Run | M1 req. (0–9) | M2 no regr. | M3 mutation % | M4 review (1–5) | Agent $ | PO replies | Time |');
out.push('|---|---|---|---|---|---|---|---|---|');
for (const r of rows) {
  out.push(`| ${r.arm} | ${r.run} | ${r.m1} | ${r.m2_no_regressions ? '✓' : '✗'} | ${r.m3?.score ?? '—'} | ${r.m4?.mean ?? '—'} | ${fmt(r.agent_cost, 2)} | ${r.po_replies} | ${r.wall_seconds}s |`);
}
out.push('', '| Arm | Runs | Mean M1 | No regressions | Mean M3 | Mean M4 | Mean agent $ | Mean PO replies | Mean time |', '|---|---|---|---|---|---|---|---|---|');
for (const arm of [...new Set(rows.map((r) => r.arm))]) {
  const rs = rows.filter((r) => r.arm === arm);
  out.push(`| ${arm} | ${rs.length} | ${fmt(mean(rs.map((r) => r.m1)))} | ${rs.filter((r) => r.m2_no_regressions).length}/${rs.length} | ${fmt(mean(rs.map((r) => r.m3?.score).filter(Number.isFinite)))} | ${fmt(mean(rs.map((r) => r.m4?.mean).filter(Number.isFinite)), 2)} | ${fmt(mean(rs.map((r) => r.agent_cost)), 2)} | ${fmt(mean(rs.map((r) => r.po_replies)))} | ${Math.round(mean(rs.map((r) => r.wall_seconds)))}s |`);
}
const req = Object.keys(rows[0]?.acceptance || {});
out.push('', `| Arm | ${req.join(' | ')} |`, `|---|${req.map(() => '---').join('|')}|`);
for (const arm of [...new Set(rows.map((r) => r.arm))]) {
  const rs = rows.filter((r) => r.arm === arm);
  out.push(`| ${arm} | ${req.map((k) => `${rs.filter((r) => r.acceptance?.[k]).length}/${rs.length}`).join(' | ')} |`);
}
process.stdout.write(`${out.join('\n')}\n`);
