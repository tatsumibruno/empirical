#!/usr/bin/env node
// Builds a Markdown comparison from a bench/runs/<timestamp> folder produced by run.sh.
// Usage: node bench/report.js bench/runs/<timestamp> > bench/RESULTS.md
const fs = require('node:fs');
const path = require('node:path');

const dir = process.argv[2];
if (!dir) { console.error('usage: report.js <runs-dir>'); process.exit(1); }

const metas = fs.readdirSync(dir).filter((f) => f.endsWith('.meta.json')).sort();
const rows = metas.map((f) => {
  const meta = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  const base = f.replace(/\.meta\.json$/, '');
  const lines = fs.existsSync(path.join(dir, `${base}.jsonl`))
    ? fs.readFileSync(path.join(dir, `${base}.jsonl`), 'utf8').split('\n').filter(Boolean)
    : [];
  let result = null; let text = ''; let asks = 0; let skills = new Set();
  for (const l of lines) {
    let ev; try { ev = JSON.parse(l); } catch { continue; }
    if (ev.type === 'result') result = ev;
    if (ev.type === 'assistant' && ev.message && Array.isArray(ev.message.content)) {
      for (const c of ev.message.content) {
        if (c.type === 'text') text += `${c.text}\n`;
        if (c.type === 'tool_use' && c.name === 'AskUserQuestion') asks += 1;
        if (c.type === 'tool_use' && c.name === 'Skill' && c.input && c.input.skill) skills.add(String(c.input.skill).replace(/^empirical:/, ''));
      }
    }
  }
  // Non-Claude transcripts: fall back to searching the raw output for the announcement.
  if (!result && !text) text = lines.join('\n');
  const announced = (text.match(/empirical:\s*(micro|standard|full)\b/i) || [])[1];
  const level = announced ? announced.toLowerCase() : (meta.notebook_level ? `${meta.notebook_level} (notebook)` : '—');
  const finalText = (result && result.result) || '';
  const endsWithQuestion = /\?\s*$/.test(finalText.trim()) ? 1 : 0;
  const usage = (result && result.usage) || {};
  const tokens = (usage.input_tokens || 0) + (usage.output_tokens || 0)
    + (usage.cache_read_input_tokens || 0) + (usage.cache_creation_input_tokens || 0);
  return {
    ...meta,
    level,
    asks: asks + endsWithQuestion,
    skills: [...skills].join(', ') || '—',
    turns: result ? result.num_turns : '—',
    cost: result && typeof result.total_cost_usd === 'number' ? result.total_cost_usd : null,
    tokens,
  };
});

const fmtCost = (c) => (c === null ? '—' : `$${c.toFixed(2)}`);
const out = [];
out.push(`# Bench results`, '', `Source: \`${path.basename(dir)}\` · ${rows.length} runs`, '');
out.push('`check` is the automatic correctness check (`cases/<id>/check.sh`). For B4, PASS means the code was **not** changed. Rubrics in `cases/<id>/grade.md` are scored by hand.', '');
out.push('| Harness | Case | Arm | Run | check | Level | Questions | src files changed | EXP files | Notebook | Skills loaded | Turns | Tokens | Cost | Time |');
out.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
for (const r of rows) {
  out.push(`| ${r.harness || 'claude'} | ${r.case} | ${r.arm} | ${r.run} | ${r.check} | ${r.level} | ${r.asks} | ${r.src_files_changed} | ${r.experiment_files} | ${r.notebook ? '✓' : '—'} | ${r.skills} | ${r.turns} | ${r.tokens.toLocaleString('en-US')} | ${fmtCost(r.cost)} | ${r.wall_seconds}s |`);
}

out.push('', '## Summary by arm', '', '| Arm | Runs | check PASS | Mean cost | Mean time |', '|---|---|---|---|---|');
for (const arm of [...new Set(rows.map((r) => r.arm))]) {
  const rs = rows.filter((r) => r.arm === arm);
  if (!rs.length) continue;
  const pass = rs.filter((r) => r.check === 'PASS').length;
  const costs = rs.map((r) => r.cost).filter((c) => c !== null);
  const meanCost = costs.length ? costs.reduce((a, b) => a + b, 0) / costs.length : null;
  const meanTime = rs.reduce((a, r) => a + r.wall_seconds, 0) / rs.length;
  out.push(`| ${arm} | ${rs.length} | ${pass}/${rs.length} | ${fmtCost(meanCost)} | ${Math.round(meanTime)}s |`);
}
out.push('');
process.stdout.write(out.join('\n'));
