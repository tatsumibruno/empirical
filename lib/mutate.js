#!/usr/bin/env node
// Mutation score of the agent's own tests over the source files it changed or added.
// Usage: node lib/mutate.js <workspace> [maxMutants=20] [testCommand="npm test"] [scope=src]
// Prints JSON: { baseline_ok, sites, mutants, killed, score, survivors: [...] }.
// Mutants are deterministic: every operator site in changed src files, sampled evenly.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ws = path.resolve(process.argv[2]);
const max = Number(process.argv[3] || 20);
const testCommand = process.argv[4] || 'npm test';
const scope = process.argv[5] || 'src';
const OPS = [
  [' >= ', ' > '], [' > ', ' >= '], [' <= ', ' < '], [' < ', ' <= '],
  [' === ', ' !== '], [' !== ', ' === '], [' + ', ' - '], [' - ', ' + '],
  [' && ', ' || '], [' || ', ' && '], ['Math.round(', 'Math.floor('], ['* 100', '* 10'],
];

const git = (...a) => spawnSync('git', a, { cwd: ws, encoding: 'utf8' }).stdout.trim().split('\n').filter(Boolean);
const files = [...new Set([...git('diff', '--name-only', 'HEAD', '--', scope), ...git('ls-files', '--others', '--exclude-standard', scope)])]
  .filter((f) => f.endsWith('.js') && fs.existsSync(path.join(ws, f))).sort();

function npmTest(dir) {
  const r = spawnSync('bash', ['-c', testCommand], { cwd: dir, encoding: 'utf8', timeout: 90000, env: { ...process.env, QUIET: '1' } });
  return r.status === 0;
}

const sites = [];
for (const f of files) {
  const lines = fs.readFileSync(path.join(ws, f), 'utf8').split('\n');
  lines.forEach((line, i) => {
    const t = line.trim();
    if (t.startsWith('//') || t.startsWith('*') || t.startsWith('/*')) return;
    // ignore operators inside string or template literals, roughly
    const code = line.replace(/(['"`])(?:\\.|(?!\1).)*\1/g, (m) => ' '.repeat(m.length));
    for (const [from, to] of OPS) {
      let at = code.indexOf(from);
      while (at !== -1) { sites.push({ file: f, line: i, col: at, from, to }); at = code.indexOf(from, at + 1); }
    }
  });
}

const baselineOk = npmTest(ws);
const step = Math.max(1, sites.length / max);
const chosen = [];
for (let k = 0; k < Math.min(max, sites.length); k += 1) chosen.push(sites[Math.floor(k * step)]);

let killed = 0; const survivors = [];
if (baselineOk) {
  for (const m of chosen) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'emp-mut-'));
    spawnSync('cp', ['-R', `${ws}/.`, dir]);
    const p = path.join(dir, m.file);
    const lines = fs.readFileSync(p, 'utf8').split('\n');
    const l = lines[m.line];
    lines[m.line] = l.slice(0, m.col) + m.to + l.slice(m.col + m.from.length);
    fs.writeFileSync(p, lines.join('\n'));
    if (npmTest(dir)) survivors.push(`${m.file}:${m.line + 1} '${m.from.trim()}'→'${m.to.trim()}'`); else killed += 1;
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
const mutants = baselineOk ? chosen.length : 0;
process.stdout.write(`${JSON.stringify({ baseline_ok: baselineOk, files, sites: sites.length, mutants, killed, score: mutants ? Math.round((killed / mutants) * 100) : 0, survivors })}\n`);
