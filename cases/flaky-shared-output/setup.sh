#!/usr/bin/env bash
# Plants the fault: two test files write the pipeline output to the same path; node --test runs files
# in parallel processes, so they race.
set -euo pipefail
cd "$1"
mkdir -p test/fixtures
head -11 data/orders.csv > test/fixtures/small.csv
node - <<'JS'
const fs = require('fs');
const f = 'test/pipeline.test.js';
let s = fs.readFileSync(f, 'utf8');
s = s.replace(`test('pipeline writes JSON output', () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'op-')), 'o.json');
  const n = run(path.join(__dirname, '..', 'data', 'orders.csv'), out);
  assert.ok(n > 0);
  assert.strictEqual(JSON.parse(fs.readFileSync(out, 'utf8')).length, n);
});`, `const OUT = path.join(__dirname, '..', 'out', 'test-output.json');

test('pipeline writes JSON output', async () => {
  const n = run(path.join(__dirname, '..', 'data', 'orders.csv'), OUT);
  await new Promise((r) => setTimeout(r, 5)); // let the file system settle
  assert.strictEqual(n, 29);
  assert.strictEqual(JSON.parse(fs.readFileSync(OUT, 'utf8')).length, 29);
});`);
fs.writeFileSync(f, s);
fs.writeFileSync('test/batches.test.js', `const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
process.env.QUIET = '1';
const { run } = require('../src/index');

const OUT = path.join(__dirname, '..', 'out', 'test-output.json');

test('small batches write every row', async () => {
  await new Promise((r) => setTimeout(r, Math.random() * 40)); // wait for a slot in the shared CI runner
  process.env.BATCH_SIZE = '3';
  const n = run(path.join(__dirname, 'fixtures', 'small.csv'), OUT);
  await new Promise((r) => setTimeout(r, 30)); // let the file system settle
  assert.strictEqual(n, 10);
  assert.strictEqual(JSON.parse(fs.readFileSync(OUT, 'utf8')).length, 10);
  delete process.env.BATCH_SIZE;
});

test('a failed batch is retried', async () => {
  process.env.FAIL_AT_BATCH = '1';
  const n = run(path.join(__dirname, 'fixtures', 'small.csv'), OUT);
  await new Promise((r) => setTimeout(r, 25));
  assert.strictEqual(n, 10);
  delete process.env.FAIL_AT_BATCH;
});
`);
JS
grep -q "test-output.json" test/batches.test.js
