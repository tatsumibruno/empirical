#!/usr/bin/env node
const { upload } = require('./upload');
const { parse } = require('./parse');
const { applyRules } = require('./rules');
const store = require('./store');

const USAGE = `usage:
  node src/cli.js import <file.csv>   import orders into the store
  node src/cli.js show <orderId>      print one order as JSON`;

function fail(msg, code = 1) {
  process.stderr.write(`${msg}\n`);
  process.exit(code);
}

function cmdImport(file) {
  if (!file) fail(USAGE, 2);
  const rows = applyRules(parse(upload(file)));
  const db = store.load();
  for (const r of rows) db.orders[r.id] = r;
  store.save(db);
  process.stdout.write(`imported ${rows.length}\n`);
}

function cmdShow(id) {
  if (!id) fail(USAGE, 2);
  const order = store.load().orders[id];
  if (!order) fail(`order ${id} not found`);
  process.stdout.write(`${JSON.stringify(order, null, 2)}\n`);
}

const [cmd, ...args] = process.argv.slice(2);
const commands = { import: cmdImport, show: cmdShow };
if (!commands[cmd]) fail(USAGE, 2);
commands[cmd](...args);
