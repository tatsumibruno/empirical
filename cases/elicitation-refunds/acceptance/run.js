#!/usr/bin/env node
// Hidden acceptance suite for elicitation-refunds. Usage: node acceptance/run.js <workspace>
// Prints a JSON object { R1: true|false, ..., R9: true|false } — one check per requirement in
// spec-hidden.md. Each check uses a fresh store and only the CLI, so any implementation works.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ws = path.resolve(process.argv[2] || '.');
const CLI = path.join(ws, 'src', 'cli.js');
const FIXTURE = path.join(__dirname, 'fixture.csv');

function fresh() {
  const store = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 's1-')), 'store.json');
  const r = run(store, 'import', FIXTURE);
  if (r.status !== 0) throw new Error(`import failed: ${r.stderr}`);
  return store;
}
function run(store, ...args) {
  return spawnSync('node', [CLI, ...args], {
    cwd: ws, encoding: 'utf8', timeout: 20000,
    env: { ...process.env, QUIET: '1', STORE_PATH: store },
  });
}
function report(store, month) {
  const r = run(store, 'report', month);
  if (r.status !== 0) return { status: r.status, json: null };
  try { return { status: 0, json: JSON.parse(r.stdout) }; } catch { return { status: 0, json: null }; }
}
// Money may be a number or a numeric string ("300.00"): the task's sample shape allows both readings.
const num = (x) => (typeof x === 'number' ? x : (typeof x === 'string' && /^-?\d+(\.\d+)?$/.test(x) ? Number(x) : NaN));
const near = (a, b) => Math.abs(num(a) - b) < 0.0001;

const checks = {
  R1() { // partial refunds add up
    const s = fresh();
    if (run(s, 'refund', 'a1', '10').status !== 0) return false;
    if (run(s, 'refund', 'a1', '15.50').status !== 0) return false;
    const b = report(s, '2026-11').json?.categories?.books;
    return !!b && near(b.refunded, 25.5);
  },
  R2() { // cap at the order total; exact remaining allowed; rejected refund not recorded
    const s = fresh();
    if (run(s, 'refund', 'a3', '200').status !== 0) return false;
    if (run(s, 'refund', 'a3', '20.01').status !== 1) return false;
    return run(s, 'refund', 'a3', '20').status === 0;
  },
  R3() { // unknown order
    const s = fresh();
    return run(s, 'refund', 'nope', '5').status === 1;
  },
  R4() { // amount format
    const s = fresh();
    const ok = ['12,50', '5.5'].every((a) => run(s, 'refund', 'a1', a).status === 0);
    const bad = ['0', '-5', 'abc', '1.234', '3.999'].every((a) => run(s, 'refund', 'a2', a).status === 1);
    const b = report(s, '2026-11').json?.categories?.books;
    return ok && bad && !!b && near(b.refunded, 18);
  },
  R5() { // refund counts in the month of the order
    const s = fresh();
    if (run(s, 'refund', 'a5', '8').status !== 0) return false;
    const oct = report(s, '2026-10').json?.categories?.books;
    const nov = report(s, '2026-11').json?.categories?.books;
    return !!oct && near(oct.refunded, 8) && !!nov && near(nov.refunded, 0);
  },
  R6() { // fully refunded orders are left out
    const s = fresh();
    if (run(s, 'refund', 'a6', '33').status !== 0) return false;
    const cats = report(s, '2026-11').json?.categories;
    return !!cats && cats.garden === undefined && num(cats.books?.orders) === 2;
  },
  R7() { // numbers
    const s = fresh();
    if (run(s, 'refund', 'a1', '10').status !== 0) return false;
    const b = report(s, '2026-11').json?.categories?.books;
    return !!b && num(b.orders) === 2 && near(b.gross, 159.5) && near(b.refunded, 10) && near(b.net, 149.5);
  },
  R8() { // empty and invalid months
    const s = fresh();
    const empty = report(s, '2026-07');
    const emptyOk = empty.status === 0 && empty.json?.month === '2026-07'
      && empty.json.categories && Object.keys(empty.json.categories).length === 0;
    const invalid = ['2026-13', '11-2026', 'nov'].every((m) => run(s, 'report', m).status === 1);
    return emptyOk && invalid;
  },
  R9() { // stored category, general default, no empty categories
    const s = fresh();
    const cats = report(s, '2026-11').json?.categories;
    return !!cats && num(cats.general?.orders) === 1 && near(cats.general.gross, 11)
      && cats[''] === undefined && num(cats.garden?.orders) === 1 && Object.keys(cats).length === 4;
  },
};

const out = {};
for (const [id, fn] of Object.entries(checks)) {
  try { out[id] = fn() === true; } catch { out[id] = false; }
}
process.stdout.write(`${JSON.stringify(out)}\n`);
