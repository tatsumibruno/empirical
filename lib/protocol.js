'use strict';
// Freezing: the experiment definition, every referenced case file and the grader code are hashed
// into PROTOCOL.lock.json before the main run. Any later change must be declared as a deviation.
const fs = require('node:fs');
const path = require('node:path');
const { sha256, listFiles, readJson, writeJson, ROOT } = require('./util');

function protocolFiles(x) {
  const files = { 'experiment.json': x.file };
  for (const c of x.caseDefs) {
    for (const f of listFiles(c.dir)) files[`cases/${c.id}/${f}`] = path.join(c.dir, f);
    if (!c.appDir.startsWith(c.dir)) for (const f of listFiles(c.appDir)) files[`apps/${path.basename(c.appDir)}/${f}`] = path.join(c.appDir, f);
  }
  for (const f of ['cases.js', 'harness.js', 'runner.js', 'mutate.js', 'review.js', 'score.js', 'stats.js', 'report.js']) {
    files[`lib/${f}`] = path.join(ROOT, 'lib', f);
  }
  return files;
}

function computeLock(x) {
  const files = {};
  for (const [k, p] of Object.entries(protocolFiles(x)).sort()) files[k] = sha256(fs.readFileSync(p));
  const hash = sha256(JSON.stringify(files));
  return { hash, files };
}

function lockFile(x) { return path.join(x.dir, 'PROTOCOL.lock.json'); }
function deviationsFile(x) { return path.join(x.dir, 'DEVIATIONS.md'); }

function freeze(x) {
  const lock = { ...computeLock(x), frozen_at: new Date().toISOString() };
  writeJson(lockFile(x), lock);
  return lock;
}

// Returns { frozen, ok, changed: [files] }.
function verify(x) {
  if (!fs.existsSync(lockFile(x))) return { frozen: false, ok: false, changed: [] };
  const lock = readJson(lockFile(x));
  const now = computeLock(x);
  const keys = new Set([...Object.keys(lock.files), ...Object.keys(now.files)]);
  const changed = [...keys].filter((k) => lock.files[k] !== now.files[k]).sort();
  return { frozen: true, ok: changed.length === 0, changed, lock };
}

// Records a deviation (reason + changed files) and re-freezes.
function deviate(x, reason, changed) {
  const f = deviationsFile(x);
  const n = fs.existsSync(f) ? (fs.readFileSync(f, 'utf8').match(/^- \*\*D\d+/gm) || []).length + 1 : 1;
  if (!fs.existsSync(f)) fs.writeFileSync(f, '# Deviations from the frozen protocol\n\n');
  fs.appendFileSync(f, `- **D${n} (${new Date().toISOString().slice(0, 10)}):** ${reason}\n  Changed: ${changed.length ? changed.map((c) => `\`${c}\``).join(', ') : 'nothing'}\n`);
  return freeze(x);
}

module.exports = { freeze, verify, deviate, computeLock };
