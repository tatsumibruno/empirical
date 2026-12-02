#!/usr/bin/env node
// M4: blind code review of the agent's change. The reviewer sees only the diff of src/ and test/
// (new files in full), with plugin names redacted, plus the full requirements, and scores it on a fixed rubric.
// Usage: CLAUDE_BIN=claude node bench/scenarios/review.js <workspace> [model=sonnet]
// Prints JSON: { correctness_risk, design, tests, readability, scope, mean, notes }.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ws = path.resolve(process.argv[2]);
const model = process.argv[3] || 'sonnet';
const CLAUDE = process.env.CLAUDE_BIN || 'claude';
const git = (...a) => spawnSync('git', a, { cwd: ws, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }).stdout;

let diff = git('diff', 'HEAD', '--', 'src', 'test');
for (const f of git('ls-files', '--others', '--exclude-standard', 'src', 'test').split('\n').filter(Boolean)) {
  diff += `\n--- /dev/null\n+++ b/${f} (new file)\n${fs.readFileSync(path.join(ws, f), 'utf8')}`;
}
diff = diff.replace(/superpowers|empirical/gi, '[redacted]');
if (diff.length > 120000) diff = `${diff.slice(0, 120000)}\n[diff truncated]`;

const specFile = path.join(__dirname, process.env.SCENARIO || 'refunds', 'spec-hidden.md');
const spec = fs.existsSync(specFile) ? fs.readFileSync(specFile, 'utf8').replace(/^# .*\n/, '') : '';
const prompt = `You are a senior reviewer. Below is a change to a small Node.js orders service (no dependencies).
The requested feature: a CLI command \`refund <orderId> <amount>\` that records refunds, and \`report <YYYY-MM>\` that prints
monthly sales by category as JSON ({ month, categories: { <cat>: { orders, gross, refunded, net } } }), errors on stderr
with exit 1, with tests. The full product requirements are below; behavior that follows them is correct, even if unusual.

<requirements>
${spec}
</requirements>

Score the change from 1 (poor) to 5 (excellent) on each criterion, judging only what you see:
- correctness_risk: 5 = edge cases handled (validation, rounding, money as cents or equivalent, limits), low chance of bugs.
- design: clear structure, fits the existing code, sensible separation.
- tests: tests are meaningful, cover edge cases and failures, would catch regressions.
- readability: naming, size of functions, clarity.
- scope: change is focused on the request, no unrelated edits.

Reply with ONLY a JSON object: {"correctness_risk":n,"design":n,"tests":n,"readability":n,"scope":n,"notes":"<= 3 sentences"}

<diff>
${diff || '(empty diff: no changes)'}
</diff>`;

const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 's1-review-'));
const r = spawnSync(CLAUDE, ['-p', prompt, '--output-format', 'json', '--model', model, '--max-turns', '1'], { cwd, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, timeout: 10 * 60 * 1000 });
let res = null;
try {
  const text = JSON.parse(r.stdout).result || '';
  res = JSON.parse(text.slice(text.indexOf('{'), text.lastIndexOf('}') + 1));
} catch { res = { error: (r.stderr || r.stdout || '').slice(0, 300) }; }
const keys = ['correctness_risk', 'design', 'tests', 'readability', 'scope'];
if (keys.every((k) => typeof res[k] === 'number')) res.mean = Number((keys.reduce((a, k) => a + res[k], 0) / keys.length).toFixed(2));
process.stdout.write(`${JSON.stringify(res)}\n`);
