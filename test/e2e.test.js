// End-to-end with the `command` harness: one arm does nothing, the other applies the known fix.
// Exercises validate → freeze → run → report through the CLI without calling any model.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.join(__dirname, '..');
const CLI = path.join(ROOT, 'bin', 'empirical.js');
const cli = (...a) => spawnSync('node', [CLI, ...a], { encoding: 'utf8', timeout: 300000 });

test('fake experiment: fixer beats no-op and the hypothesis is supported', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'emp-e2e-'));
  fs.writeFileSync(path.join(dir, 'experiment.json'), JSON.stringify({
    name: 'e2e', harness: 'command', jobs: 4,
    arms: [
      { name: 'noop', command: 'echo did nothing' },
      { name: 'fixer', command: `node ${path.join(ROOT, 'cases', 'fault-decimal-comma', 'validate', 'reference.js')} && echo fixed`, fake_cost: 0.1 },
    ],
    baseline: 'noop',
    cases_dir: path.join(ROOT, 'cases'), cases: ['fault-decimal-comma'],
    runs: 3, budget_usd: 5,
    hypotheses: [{ id: 'H1', arm: 'fixer', metric: 'score', compare: 'diff', direction: 'greater', threshold: 0.5 }],
  }, null, 2));

  const val = cli('validate', dir);
  assert.strictEqual(val.status, 0, val.stdout + val.stderr);
  assert.match(cli('run', dir).stderr, /frozen protocol/);
  assert.strictEqual(cli('freeze', dir).status, 0);
  const run = cli('run', dir);
  assert.strictEqual(run.status, 0, run.stderr);
  assert.strictEqual((run.stdout.match(/✔ fixer\.fault-decimal-comma\.\d score=1/g) || []).length, 3, run.stdout);
  assert.strictEqual((run.stdout.match(/✔ noop\.fault-decimal-comma\.\d score=0/g) || []).length, 3, run.stdout);
  const rep = cli('report', dir);
  assert.strictEqual(rep.status, 0, rep.stderr);
  const md = fs.readFileSync(path.join(dir, 'RESULTS.md'), 'utf8');
  assert.match(md, /\| H1 \|.*\*\*supported\*\*/);
  assert.match(md, /Protocol: frozen/);
  assert.ok(fs.existsSync(path.join(dir, 'runs', 'main', 'fixer.fault-decimal-comma.1', 'changes.diff')));
  assert.match(fs.readFileSync(path.join(dir, 'runs', 'main', 'fixer.fault-decimal-comma.1', 'changes.diff'), 'utf8'), /parse\.js/);

  // A change after the freeze must be declared.
  const f = path.join(dir, 'experiment.json');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('"runs": 3', '"runs": 4'));
  assert.match(cli('run', dir).stderr, /--deviation/);
  const dev = cli('run', dir, '--deviation', 'one more run');
  assert.strictEqual(dev.status, 0, dev.stderr);
  assert.match(fs.readFileSync(path.join(dir, 'DEVIATIONS.md'), 'utf8'), /one more run/);
});

test('budget stops scheduling new runs', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'emp-budget-'));
  fs.writeFileSync(path.join(dir, 'experiment.json'), JSON.stringify({
    name: 'budget', harness: 'command', jobs: 1,
    arms: [{ name: 'a', command: 'true', fake_cost: 1 }, { name: 'b', command: 'true', fake_cost: 1 }],
    cases_dir: path.join(ROOT, 'cases'), cases: ['fault-decimal-comma'], runs: 3, budget_usd: 2,
  }));
  const r = cli('run', dir, '--pilot', '--runs', '3');
  assert.strictEqual(r.status, 0, r.stderr);
  assert.strictEqual((r.stdout.match(/skipped: budget/g) || []).length, 4, r.stdout);
});
