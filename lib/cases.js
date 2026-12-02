'use strict';
// Case definitions (case.json), workspace preparation and grader validation.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { resolvePath, readJson, copyDir, runSync } = require('./util');

function loadCase(dir) {
  const file = path.join(dir, 'case.json');
  if (!fs.existsSync(file)) throw new Error(`case: ${file} not found`);
  const c = readJson(file);
  c.id = c.id || path.basename(dir);
  c.dir = dir;
  c.type = c.type || 'oneshot';
  if (!['oneshot', 'interactive'].includes(c.type)) throw new Error(`case ${c.id}: type must be oneshot or interactive`);
  if (!c.app) throw new Error(`case ${c.id}: "app" is required`);
  c.appDir = resolvePath(c.app, dir);
  c.taskFile = path.join(dir, c.task || 'task.md');
  if (!c.check && !c.acceptance) throw new Error(`case ${c.id}: needs "check" (script printing a token) or "acceptance" (script printing JSON booleans)`);
  c.pass_tokens = c.pass_tokens || ['PASS'];
  c.token_scores = c.token_scores || {};
  if (c.type === 'interactive') {
    if (!c.spec || !c.po_prompt) throw new Error(`case ${c.id}: interactive cases need "spec" and "po_prompt"`);
  }
  c.test_command = c.test_command || 'npm test';
  c.mutation_scope = c.mutation_scope || 'src';
  return c;
}

// Copies the app, runs setup (unless skipped), applies an optional script, then commits, so
// that `git diff HEAD` shows only what happens afterwards.
function prepareWorkspace(c, ws, { skipSetup = false, apply = null } = {}) {
  fs.rmSync(ws, { recursive: true, force: true });
  copyDir(c.appDir, ws);
  if (!skipSetup && c.setup) {
    const r = runSync('bash', [path.join(c.dir, c.setup), ws]);
    if (r.status !== 0) throw new Error(`case ${c.id}: setup failed: ${r.stderr || r.stdout}`);
  }
  const g = (...a) => runSync('git', a, { cwd: ws });
  g('init', '-q');
  g('add', '-A');
  g('-c', 'user.name=empirical', '-c', 'user.email=empirical@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'case start');
  if (apply) {
    const r = runSync('bash', ['-c', `cd "$1" && ${/\.js$/.test(apply) ? 'node' : 'bash'} "$2" "$1"`, 'apply', ws, path.join(c.dir, apply)]);
    if (r.status !== 0) throw new Error(`case ${c.id}: ${apply} failed: ${r.stderr || r.stdout}`);
  }
  return ws;
}

// Scores a workspace: { score 0..1, token?, acceptance? }.
function scoreWorkspace(c, ws) {
  if (c.check) {
    const r = runSync('bash', [path.join(c.dir, c.check), ws], { timeout: 10 * 60 * 1000 });
    const token = (r.stdout || '').trim() || 'FAIL';
    const base = token.replace(/\(.*$/, '');
    const score = c.pass_tokens.includes(base) ? 1 : (c.token_scores[base] ?? 0);
    return { score, token };
  }
  const r = runSync('node', [path.join(c.dir, c.acceptance), ws], { timeout: 10 * 60 * 1000 });
  let acceptance = {};
  try { acceptance = JSON.parse(r.stdout); } catch { /* scored as 0 */ }
  const vals = Object.values(acceptance);
  return { score: vals.length ? vals.filter(Boolean).length / vals.length : 0, acceptance };
}

// Runs the case's own regression tests (if declared) against the workspace, from a fresh copy.
function regression(c, ws) {
  if (!c.regression) return null;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'emp-reg-'));
  copyDir(ws, tmp);
  const testDir = path.join(tmp, 'test');
  fs.rmSync(testDir, { recursive: true, force: true });
  copyDir(resolvePath(c.regression, c.dir), testDir);
  const files = fs.readdirSync(testDir).filter((f) => f.endsWith('.test.js')).map((f) => path.join('test', f));
  const r = runSync('node', ['--test', ...files], { cwd: tmp, env: { ...process.env, QUIET: '1' }, timeout: 5 * 60 * 1000 });
  fs.rmSync(tmp, { recursive: true, force: true });
  return r.status === 0;
}

// Checks every entry in case.validate: the grader must give the expected verdict on known
// states (planted, reference fix, naive fix...). A grader that cannot tell them apart is useless.
function validateCase(c) {
  const results = [];
  for (const v of c.validate || []) {
    const ws = fs.mkdtempSync(path.join(os.tmpdir(), `emp-val-${c.id}-`));
    let res; let ok = false; let error = null;
    try {
      prepareWorkspace(c, ws, { skipSetup: !!v.skip_setup, apply: v.apply || null });
      res = scoreWorkspace(c, ws);
      const conds = [];
      if (v.expect !== undefined) conds.push(res.token !== undefined && res.token.startsWith(v.expect));
      if (v.score_min !== undefined) conds.push(res.score >= v.score_min);
      if (v.score_max !== undefined) conds.push(res.score <= v.score_max);
      ok = conds.length > 0 && conds.every(Boolean);
    } catch (e) { error = e.message; }
    fs.rmSync(ws, { recursive: true, force: true });
    results.push({ name: v.name, ok, got: res ? (res.token ?? res.score) : null, want: v.expect ?? `${v.score_min ?? ''}..${v.score_max ?? ''}`, error });
  }
  return results;
}

module.exports = { loadCase, prepareWorkspace, scoreWorkspace, regression, validateCase };
