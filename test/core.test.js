const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { bootstrap, verdict, mean } = require('../lib/stats');
const { loadExperiment } = require('../lib/experiment');
const { freeze, verify, deviate } = require('../lib/protocol');

const ROOT = path.join(__dirname, '..');

function tmpExperiment(overrides = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'emp-test-'));
  const x = {
    name: 'test', harness: 'command', command: 'true',
    arms: [{ name: 'none' }, { name: 'plugin' }],
    cases_dir: path.join(ROOT, 'cases'), cases: ['fault-decimal-comma'],
    runs: 2, ...overrides,
  };
  fs.writeFileSync(path.join(dir, 'experiment.json'), JSON.stringify(x, null, 2));
  return dir;
}

test('mean and bootstrap are deterministic', () => {
  assert.strictEqual(mean([1, 2, 3]), 2);
  const a = bootstrap([1, 1, 1, 0], [0, 0, 1, 0], 'diff');
  const b = bootstrap([1, 1, 1, 0], [0, 0, 1, 0], 'diff');
  assert.deepStrictEqual(a, b);
  assert.strictEqual(a.point, 0.5);
  assert.ok(a.low <= a.point && a.point <= a.high);
});

test('verdict: supported, refuted, inconclusive', () => {
  const h = { compare: 'diff', direction: 'greater', threshold: 0.2 };
  assert.strictEqual(verdict(h, [1, 1, 1, 1, 1], [0, 0, 0, 0, 0]).verdict, 'supported');
  assert.strictEqual(verdict(h, [0, 0, 0, 0, 0], [1, 1, 1, 1, 1]).verdict, 'refuted');
  assert.strictEqual(verdict(h, [1, 0, 1, 0, 1], [0, 1, 0, 1, 0]).verdict, 'inconclusive');
  const cost = { compare: 'ratio', direction: 'less', threshold: 2 };
  assert.strictEqual(verdict(cost, [1, 1.1, 0.9], [1, 1, 1]).verdict, 'supported');
  assert.strictEqual(verdict(cost, [5, 6, 7], [1, 1, 1]).verdict, 'refuted');
});

test('experiment validation rejects bad definitions', () => {
  assert.throws(() => loadExperiment(tmpExperiment({ harness: 'nope' })), /harness/);
  assert.throws(() => loadExperiment(tmpExperiment({ arms: [{ name: 'only' }] })), /two arms/);
  assert.throws(() => loadExperiment(tmpExperiment({ hypotheses: [{ id: 'H1', arm: 'plugin', metric: 'vibes', compare: 'diff', direction: 'greater', threshold: 1 }] })), /metric/);
  const x = loadExperiment(tmpExperiment());
  assert.strictEqual(x.baseline, 'none');
  assert.strictEqual(x.caseDefs[0].id, 'fault-decimal-comma');
});

test('freeze detects changes and deviations re-freeze', () => {
  const dir = tmpExperiment();
  let x = loadExperiment(dir);
  assert.strictEqual(verify(x).frozen, false);
  freeze(x);
  assert.strictEqual(verify(x).ok, true);
  const f = path.join(dir, 'experiment.json');
  fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('"runs": 2', '"runs": 3'));
  x = loadExperiment(dir);
  const v = verify(x);
  assert.strictEqual(v.ok, false);
  assert.deepStrictEqual(v.changed, ['experiment.json']);
  deviate(x, 'more runs', v.changed);
  assert.strictEqual(verify(x).ok, true);
  assert.match(fs.readFileSync(path.join(dir, 'DEVIATIONS.md'), 'utf8'), /D1 .*more runs/s);
});
