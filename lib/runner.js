'use strict';
// Runs every arm × case × run of an experiment, with an optional simulated product owner for
// interactive cases, a cost budget and resumable output.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { run, runSync, writeJson, pool } = require('./util');
const { prepareWorkspace, scoreWorkspace, regression } = require('./cases');
const { makeTurn, installArm, SUPPORTS_INTERACTIVE } = require('./harness');

function runDir(x, label) { return path.join(x.dir, 'runs', label); }
function workDir(x, label) { return path.join(x.workspace_dir ? x.workspace_dir : path.join(x.dir, '.work'), label); }

async function poReply(x, c, history, message) {
  const tpl = fs.readFileSync(path.join(c.dir, c.po_prompt), 'utf8');
  const prompt = tpl.replace('{{TASK}}', fs.readFileSync(c.taskFile, 'utf8').trim())
    .replace('{{SPEC}}', fs.readFileSync(path.join(c.dir, c.spec), 'utf8').trim())
    .replace('{{HISTORY}}', history || '(nothing yet)').replace('{{MESSAGE}}', message);
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'emp-po-'));
  const claude = (x.bins && x.bins.claude) || process.env.EMPIRICAL_CLAUDE_BIN || 'claude';
  const r = await run(claude, ['-p', prompt, '--output-format', 'json', '--model', x.po_model || 'haiku', '--max-turns', '1'], { cwd, timeoutMs: 5 * 60 * 1000 });
  fs.rmSync(cwd, { recursive: true, force: true });
  try { const j = JSON.parse(r.stdout); return { text: (j.result || '').trim(), cost: j.total_cost_usd || 0 }; } catch { return { text: '<<DONE>>', cost: 0, error: r.stderr.slice(0, 300) }; }
}

async function runOne(x, arm, c, n, label, budget) {
  const name = `${arm.name}.${c.id}.${n}`;
  const out = path.join(runDir(x, label), name);
  const metaFile = path.join(out, 'meta.json');
  if (fs.existsSync(metaFile) && !x.force) return JSON.parse(fs.readFileSync(metaFile, 'utf8'));
  if (budget.limit !== null && budget.spent >= budget.limit) {
    return { arm: arm.name, case: c.id, run: n, skipped: 'budget' };
  }
  if (c.type === 'interactive' && !SUPPORTS_INTERACTIVE[x.harness]) {
    return { arm: arm.name, case: c.id, run: n, skipped: `harness ${x.harness} does not support interactive cases yet` };
  }
  const ws = path.join(workDir(x, label), name);
  prepareWorkspace(c, ws);
  installArm(arm, ws);
  if (arm.install) {
    runSync('git', ['add', '-A'], { cwd: ws });
    runSync('git', ['-c', 'user.name=empirical', '-c', 'user.email=empirical@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'arm install', '--allow-empty'], { cwd: ws });
  }
  const turn = makeTurn(x, arm, ws);
  const task = fs.readFileSync(c.taskFile, 'utf8').trim();
  const t0 = Date.now();
  const transcript = [`# ${name}\n`, `## Task\n\n${task}\n`];
  const raws = [];
  let agentCost = null; let poCost = 0; let turns = 0; let poReplies = 0; let error = null; let history = '';
  const skills = new Set();
  let r = await turn(task, null);
  for (;;) {
    raws.push(r.raw || '');
    if (r.cost !== null && r.cost !== undefined) agentCost = (agentCost || 0) + r.cost;
    turns += r.turns || 0;
    (r.skills || []).forEach((s) => skills.add(s));
    transcript.push(`## Agent\n\n${r.text}\n`);
    if (r.error || r.timedOut) { error = r.timedOut ? 'timeout' : r.error; break; }
    if (c.type !== 'interactive' || poReplies >= (x.max_po_replies || 12)) break;
    const po = await poReply(x, c, history, r.text);
    poCost += po.cost;
    transcript.push(`## PO\n\n${po.text}\n`);
    if (po.text.includes('<<DONE>>')) break;
    poReplies += 1;
    history += `\nDeveloper: ${r.text}\n\nProduct owner: ${po.text}\n`;
    r = await turn(po.text, r.sessionId);
  }
  const wall = Math.round((Date.now() - t0) / 1000);
  budget.spent += (agentCost || 0) + poCost;
  const s = scoreWorkspace(c, ws);
  const meta = {
    arm: arm.name, case: c.id, run: n, label, harness: x.harness, model: x.model || null,
    score: s.score, token: s.token, acceptance: s.acceptance, regression_ok: regression(c, ws),
    cost_usd: agentCost === null ? null : Number(agentCost.toFixed(4)), po_cost_usd: Number(poCost.toFixed(4)),
    time_s: wall, turns, po_replies: poReplies, skills: [...skills], error, workspace: path.relative(x.dir, ws),
  };
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'transcript.md'), transcript.join('\n'));
  fs.writeFileSync(path.join(out, 'agent.jsonl'), raws.join('\n'));
  runSync('bash', ['-c', 'git diff HEAD > "$1"; git ls-files --others --exclude-standard -z | xargs -0 -I{} git diff --no-index /dev/null {} >> "$1" 2>/dev/null; true', 'diff', path.join(out, 'changes.diff')], { cwd: ws });
  writeJson(metaFile, meta);
  return meta;
}

async function runExperiment(x, { label = 'main', runs = x.runs, onResult = () => {} } = {}) {
  const budget = { limit: x.budget_usd, spent: 0 };
  // Count what was already spent in this label (resumed runs).
  const dir = runDir(x, label);
  if (fs.existsSync(dir)) {
    for (const d of fs.readdirSync(dir)) {
      const f = path.join(dir, d, 'meta.json');
      if (fs.existsSync(f)) { const m = JSON.parse(fs.readFileSync(f, 'utf8')); budget.spent += (m.cost_usd || 0) + (m.po_cost_usd || 0); }
    }
  }
  const tasks = [];
  for (let n = 1; n <= runs; n += 1) {
    for (const c of x.caseDefs) {
      for (const arm of x.arms) {
        tasks.push(async () => {
          let m;
          try { m = await runOne(x, arm, c, n, label, budget); } catch (e) { m = { arm: arm.name, case: c.id, run: n, error: e.message, score: null }; }
          onResult(m, budget);
          return m;
        });
      }
    }
  }
  return pool(tasks, x.jobs);
}

function loadRuns(x, label = 'main') {
  const dir = runDir(x, label);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).sort().map((d) => path.join(dir, d, 'meta.json')).filter((f) => fs.existsSync(f))
    .map((f) => JSON.parse(fs.readFileSync(f, 'utf8')));
}

module.exports = { runExperiment, loadRuns, runDir };
