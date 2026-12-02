const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const CLI = path.join(__dirname, '..', 'src', 'cli.js');
const CSV = path.join(__dirname, '..', 'data', 'orders.csv');

function cli(args, storePath) {
  return spawnSync('node', [CLI, ...args], {
    encoding: 'utf8',
    env: { ...process.env, QUIET: '1', STORE_PATH: storePath },
  });
}

test('import then show an order', () => {
  const store = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cli-')), 'store.json');
  const imp = cli(['import', CSV], store);
  assert.strictEqual(imp.status, 0);
  assert.match(imp.stdout, /imported 29/);
  const show = cli(['show', '7'], store);
  assert.strictEqual(show.status, 0);
  assert.strictEqual(JSON.parse(show.stdout).total, 99);
});

test('show an unknown order fails', () => {
  const store = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cli-')), 'store.json');
  const r = cli(['show', '999'], store);
  assert.strictEqual(r.status, 1);
  assert.match(r.stderr, /not found/);
});
