const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
process.env.QUIET = '1';
const { parseAmount } = require('../src/parse');
const { total } = require('../src/rules');
const { run } = require('../src/index');

test('parses plain decimal amounts', () => {
  assert.strictEqual(parseAmount('19.90'), 19.9);
});

test('total applies tax', () => {
  assert.strictEqual(total(50, ''), 55);
});

test('pipeline writes JSON output', () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'op-')), 'o.json');
  const n = run(path.join(__dirname, '..', 'data', 'orders.csv'), out);
  assert.ok(n > 0);
  assert.strictEqual(JSON.parse(fs.readFileSync(out, 'utf8')).length, n);
});
