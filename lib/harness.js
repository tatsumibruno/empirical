'use strict';
// Harness adapters: how to start an agent turn, resume it, load an arm's plugin, and read the
// result. Only Claude Code supports interactive (multi-turn) cases for now.
const path = require('node:path');
const { run, runSync } = require('./util');

const DEFAULT_ALLOWED = ['Read', 'Edit', 'Write', 'Glob', 'Grep', 'Skill', 'Agent', 'TodoWrite',
  'Bash(node *)', 'Bash(npm *)', 'Bash(git *)', 'Bash(ls *)', 'Bash(cat *)', 'Bash(head *)',
  'Bash(tail *)', 'Bash(grep *)', 'Bash(wc *)', 'Bash(diff *)', 'Bash(mkdir *)', 'Bash(cp *)',
  'Bash(sed -n *)', 'Bash(shasum *)', 'Bash(echo *)', 'Bash(QUIET=*)', 'Bash(STORE_PATH=*)',
  'Bash(FAIL_AT_BATCH=*)', 'Bash(BATCH_SIZE=*)'];

function bin(x, name) {
  return (x.bins && x.bins[name]) || process.env[`EMPIRICAL_${name.toUpperCase()}_BIN`] || name;
}

// Installs an arm into a workspace for harnesses that have no plugin flag (runs arm.install).
function installArm(arm, ws) {
  if (!arm.install) return;
  const cmd = arm.install.replaceAll('{ws}', ws).replaceAll('{plugin_dir}', arm.plugin_dir || '');
  const r = runSync('bash', ['-c', cmd], { cwd: ws });
  if (r.status !== 0) throw new Error(`arm ${arm.name}: install failed: ${r.stderr || r.stdout}`);
}

function parseClaude(stdout) {
  let sessionId = null; let text = ''; let cost = null; let turns = null; let error = null; const skills = [];
  for (const line of stdout.split('\n')) {
    let ev; try { ev = JSON.parse(line); } catch { continue; }
    if (ev.session_id) sessionId = ev.session_id;
    if (ev.type === 'assistant' && Array.isArray(ev.message?.content)) {
      for (const c of ev.message.content) if (c.type === 'tool_use' && c.name === 'Skill' && c.input?.skill) skills.push(c.input.skill);
    }
    if (ev.type === 'result') {
      text = ev.result || ''; cost = ev.total_cost_usd ?? null; turns = ev.num_turns ?? null;
      if (ev.is_error) error = ev.result || 'error';
    }
  }
  if (!text && !error) error = 'no result event (agent did not finish)';
  return { sessionId, text, cost, turns, error, skills };
}

// Best-effort parsers for CLIs whose JSON output we have not verified end to end.
function parseJsonLinesLastText(stdout) {
  let text = ''; let sessionId = null;
  for (const line of stdout.split('\n')) {
    let ev; try { ev = JSON.parse(line); } catch { continue; }
    sessionId = ev.thread_id || ev.session_id || ev.sessionId || sessionId;
    const t = ev.item?.text || ev.message?.text || ev.text || (typeof ev.content === 'string' ? ev.content : null);
    if (t && (ev.item?.type === 'agent_message' || ev.type === 'message' || ev.role === 'assistant' || ev.type === 'item.completed')) text = t;
  }
  return { sessionId, text: text || stdout.trim().split('\n').slice(-40).join('\n'), cost: null, turns: null, error: null, skills: [] };
}

// Returns a function (prompt, sessionId|null) → Promise<turn result>.
function makeTurn(x, arm, ws) {
  const timeoutMs = (x.turn_timeout_min || 30) * 60 * 1000;
  const env = { ...process.env, ...(x.env || {}) };
  switch (x.harness) {
    case 'claude':
      return async (prompt, sessionId) => {
        const a = ['-p', prompt, '--output-format', 'stream-json', '--verbose', '--permission-mode', 'acceptEdits',
          '--allowedTools', ...(x.allowed_tools || DEFAULT_ALLOWED)];
        if (x.model) a.push('--model', x.model);
        if (sessionId) a.push('--resume', sessionId);
        if (arm.plugin_dir) a.push('--plugin-dir', arm.plugin_dir);
        const r = await run(bin(x, 'claude'), a, { cwd: ws, env, timeoutMs });
        return { ...parseClaude(r.stdout), raw: r.stdout, stderr: r.stderr, timedOut: r.timedOut };
      };
    case 'codex':
      return async (prompt) => {
        const a = ['exec', '--json', '--sandbox', 'workspace-write'];
        if (x.model) a.push('-m', x.model);
        a.push(prompt);
        const r = await run(bin(x, 'codex'), a, { cwd: ws, env, timeoutMs });
        return { ...parseJsonLinesLastText(r.stdout), raw: r.stdout, stderr: r.stderr, timedOut: r.timedOut };
      };
    case 'copilot':
      return async (prompt) => {
        const a = ['-p', prompt, '--allow-all-tools', '--no-ask-user'];
        if (x.model) a.push('--model', x.model);
        const r = await run(bin(x, 'copilot'), a, { cwd: ws, env, timeoutMs });
        return { sessionId: null, text: r.stdout.trim(), cost: null, turns: null, error: r.status === 0 ? null : r.stderr.slice(0, 500), skills: [], raw: r.stdout, stderr: r.stderr, timedOut: r.timedOut };
      };
    case 'pi':
      return async (prompt) => {
        const a = ['--mode', 'json'];
        if (x.model) a.push('--model', x.model);
        a.push(prompt);
        const r = await run(bin(x, 'pi'), a, { cwd: ws, env, timeoutMs });
        return { ...parseJsonLinesLastText(r.stdout), raw: r.stdout, stderr: r.stderr, timedOut: r.timedOut };
      };
    case 'command':
      // Test/generic harness: runs x.command (or arm.command) with {ws} and {prompt_file}.
      return async (prompt) => {
        const tpl = arm.command || x.command;
        const pf = path.join(ws, '.empirical-prompt.txt');
        require('node:fs').writeFileSync(pf, prompt);
        const r = await run('bash', ['-c', tpl.replaceAll('{ws}', ws).replaceAll('{prompt_file}', pf)], { cwd: ws, env, timeoutMs });
        require('node:fs').rmSync(pf, { force: true });
        return { sessionId: null, text: r.stdout.trim(), cost: arm.fake_cost ?? 0, turns: 1, error: r.status === 0 ? null : r.stderr.slice(0, 500), skills: [], raw: r.stdout, stderr: r.stderr, timedOut: r.timedOut };
      };
    default:
      throw new Error(`unknown harness ${x.harness}`);
  }
}

const SUPPORTS_INTERACTIVE = { claude: true, codex: false, copilot: false, pi: false, command: false };

module.exports = { makeTurn, installArm, parseClaude, SUPPORTS_INTERACTIVE, DEFAULT_ALLOWED };
