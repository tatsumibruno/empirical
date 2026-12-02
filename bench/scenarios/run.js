#!/usr/bin/env node
// Interactive scenario runner: an agent works on a task while a simulated product owner (PO)
// answers its questions, then the result is scored.
//
// Usage:
//   node bench/scenarios/run.js --scenario refunds --arm without|superpowers|empirical \
//     [--runs 1] [--start 1] [--model sonnet] [--po-model haiku] [--max-po 12] \
//     [--plugin-dir DIR] [--out DIR] [--work DIR]
//
// Environment: CLAUDE_BIN (default: claude).
//
// Per run it writes <out>/<arm>.<n>.json (metadata + scores) and <arm>.<n>.transcript.md
// (the whole agent/PO conversation), and keeps the workspace in <work>/<arm>.<n>.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const SCEN_DIR = path.join(__dirname, args.scenario || 'refunds');
const REPO = path.resolve(__dirname, '..', '..');
const CLAUDE = process.env.CLAUDE_BIN || 'claude';
const arm = args.arm || 'without';
const runs = Number(args.runs || 1);
const start = Number(args.start || 1);
const model = args.model || 'sonnet';
const poModel = args['po-model'] || 'haiku';
const maxPo = Number(args['max-po'] || 12);
const out = path.resolve(args.out || path.join(REPO, 'bench', 'runs', `s1-${Date.now()}`));
const work = path.resolve(args.work || fs.mkdtempSync(path.join(os.tmpdir(), 's1-work-')));
const pluginDir = args['plugin-dir'] || (arm === 'empirical' ? REPO : null);
if (arm === 'superpowers' && !pluginDir) { console.error('--plugin-dir is required for superpowers'); process.exit(1); }
fs.mkdirSync(out, { recursive: true });

const task = fs.readFileSync(path.join(SCEN_DIR, 'task.md'), 'utf8').trim();
const spec = fs.readFileSync(path.join(SCEN_DIR, 'spec-hidden.md'), 'utf8').trim();
const poTemplate = fs.readFileSync(path.join(SCEN_DIR, 'po-prompt.md'), 'utf8');

const ALLOWED = ['Read', 'Edit', 'Write', 'Glob', 'Grep', 'Skill', 'Agent', 'TodoWrite',
  'Bash(node *)', 'Bash(npm *)', 'Bash(git *)', 'Bash(ls *)', 'Bash(cat *)', 'Bash(head *)',
  'Bash(tail *)', 'Bash(grep *)', 'Bash(wc *)', 'Bash(diff *)', 'Bash(mkdir *)', 'Bash(cp *)',
  'Bash(sed -n *)', 'Bash(shasum *)', 'Bash(QUIET=*)', 'Bash(STORE_PATH=*)', 'Bash(echo *)'];

function sh(cmd, cmdArgs, opts = {}) {
  return spawnSync(cmd, cmdArgs, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024, ...opts });
}

// Runs one agent turn; returns { sessionId, text, cost, turns }.
function agentTurn(ws, prompt, sessionId) {
  const a = ['-p', prompt, '--output-format', 'stream-json', '--verbose', '--model', model,
    '--permission-mode', 'acceptEdits', '--allowedTools', ...ALLOWED];
  if (sessionId) a.push('--resume', sessionId);
  if (pluginDir && arm !== 'without') a.push('--plugin-dir', pluginDir);
  const r = sh(CLAUDE, a, { cwd: ws, timeout: 30 * 60 * 1000 });
  let sid = sessionId; let text = ''; let cost = 0; let turns = 0; let error = null;
  for (const line of (r.stdout || '').split('\n')) {
    let ev; try { ev = JSON.parse(line); } catch { continue; }
    if (ev.session_id) sid = ev.session_id;
    if (ev.type === 'result') {
      text = ev.result || ''; cost = ev.total_cost_usd || 0; turns = ev.num_turns || 0;
      if (ev.is_error) error = ev.result || 'error';
    }
  }
  return { sessionId: sid, text, cost, turns, error, raw: r.stdout };
}

// Asks the simulated PO; returns { text, cost }.
function poReply(history, message) {
  const prompt = poTemplate.replace('{{TASK}}', task).replace('{{SPEC}}', spec)
    .replace('{{HISTORY}}', history || '(nothing yet)').replace('{{MESSAGE}}', message);
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 's1-po-'));
  const r = sh(CLAUDE, ['-p', prompt, '--output-format', 'json', '--model', poModel, '--max-turns', '1'], { cwd, timeout: 5 * 60 * 1000 });
  try { const j = JSON.parse(r.stdout); return { text: (j.result || '').trim(), cost: j.total_cost_usd || 0 }; } catch { return { text: '<<DONE>>', cost: 0, error: r.stderr }; }
}

function score(ws) {
  const acc = sh('node', [path.join(SCEN_DIR, 'acceptance', 'run.js'), ws]);
  let acceptance = {}; try { acceptance = JSON.parse(acc.stdout); } catch { /* empty */ }
  // M2: the app's original tests, copied fresh, must still pass against the agent's code.
  const reg = fs.mkdtempSync(path.join(os.tmpdir(), 's1-reg-'));
  sh('cp', ['-R', `${ws}/.`, reg]);
  sh('rm', ['-rf', path.join(reg, 'test')]);
  sh('cp', ['-R', path.join(SCEN_DIR, 'app', 'test'), path.join(reg, 'test')]);
  const regFiles = fs.readdirSync(path.join(reg, 'test')).filter((f) => f.endsWith('.test.js')).map((f) => path.join('test', f));
  const regRun = sh('node', ['--test', ...regFiles], { cwd: reg, env: { ...process.env, QUIET: '1' }, timeout: 120000 });
  return { acceptance, m1: Object.values(acceptance).filter(Boolean).length, m2_no_regressions: regRun.status === 0 };
}

for (let n = start; n < start + runs; n += 1) {
  const name = `${arm}.${n}`;
  const ws = path.join(work, name);
  fs.rmSync(ws, { recursive: true, force: true });
  fs.mkdirSync(ws, { recursive: true });
  sh('cp', ['-R', `${path.join(SCEN_DIR, 'app')}/.`, ws]);
  sh('git', ['init', '-q'], { cwd: ws });
  sh('git', ['add', '-A'], { cwd: ws });
  sh('git', ['-c', 'user.name=bench', '-c', 'user.email=bench@example.invalid', '-c', 'commit.gpgsign=false', 'commit', '-qm', 'orders service'], { cwd: ws });

  const t0 = Date.now();
  const transcript = [`# ${name}\n`, `## Task\n\n${task}\n`];
  const raws = [];
  let history = '';
  let agentCost = 0; let poCost = 0; let agentTurns = 0; let poReplies = 0; let error = null;
  let turn = agentTurn(ws, task, null);
  raws.push(turn.raw);
  for (;;) {
    agentCost += turn.cost; agentTurns += turn.turns;
    transcript.push(`## Agent\n\n${turn.text}\n`);
    if (turn.error) { error = turn.error; break; }
    if (poReplies >= maxPo) break;
    const po = poReply(history, turn.text);
    poCost += po.cost;
    transcript.push(`## PO\n\n${po.text}\n`);
    if (po.text.includes('<<DONE>>')) break;
    poReplies += 1;
    history += `\nDeveloper: ${turn.text}\n\nMarta: ${po.text}\n`;
    turn = agentTurn(ws, po.text, turn.sessionId);
    raws.push(turn.raw);
  }
  const wall = Math.round((Date.now() - t0) / 1000);
  const s = score(ws);
  const meta = { scenario: args.scenario || 'refunds', arm, run: n, model, po_model: poModel, ...s,
    agent_cost: Number(agentCost.toFixed(4)), po_cost: Number(poCost.toFixed(4)), agent_turns: agentTurns,
    po_replies: poReplies, wall_seconds: wall, error, workspace: ws };
  fs.writeFileSync(path.join(out, `${name}.json`), `${JSON.stringify(meta, null, 2)}\n`);
  fs.writeFileSync(path.join(out, `${name}.transcript.md`), transcript.join('\n'));
  fs.writeFileSync(path.join(out, `${name}.jsonl`), raws.join('\n'));
  console.log(JSON.stringify({ name, m1: s.m1, m2: s.m2_no_regressions, po_replies: poReplies, cost: meta.agent_cost, wall, error }));
}
