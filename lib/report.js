'use strict';
// Builds RESULTS.md: per-arm metrics, per-case scores and a verdict per pre-registered hypothesis.
const fs = require('node:fs');
const path = require('node:path');
const { mean, sd, verdict } = require('./stats');
const { verify } = require('./protocol');

const LABELS = { score: 'Score (0–1)', mutation: 'Mutation %', review: 'Review (1–5)', cost_usd: 'Cost $', time_s: 'Time s', turns: 'Turns', po_replies: 'PO replies' };

function values(runs, arm, metric) {
  return runs.filter((r) => r.arm === arm && typeof r[metric] === 'number' && Number.isFinite(r[metric])).map((r) => r[metric]);
}
const f2 = (v) => (Number.isFinite(v) ? (Math.abs(v) >= 100 ? v.toFixed(0) : (v !== 0 && Math.abs(v) < 0.1 ? v.toFixed(3) : v.toFixed(2))) : '—');

function buildReport(x, runs, label) {
  const ok = runs.filter((r) => !r.skipped);
  const metrics = Object.keys(LABELS).filter((m) => ok.some((r) => typeof r[m] === 'number'));
  const proto = verify(x);
  const lines = [];
  lines.push(`# ${x.name} — results (${label})`, '');
  if (x.question) lines.push(`**Question:** ${x.question}`, '');
  lines.push(`Harness: \`${x.harness}\`${x.model ? ` · model: \`${x.model}\`` : ''} · arms: ${x.arms.map((a) => `\`${a.name}\``).join(', ')} (baseline \`${x.baseline}\`) · cases: ${x.caseDefs.length} · runs: ${ok.length} completed${runs.length > ok.length ? `, ${runs.length - ok.length} skipped` : ''}.`, '');
  lines.push(`Protocol: ${proto.frozen ? `frozen (\`${proto.lock.hash.slice(0, 12)}\`, ${proto.lock.frozen_at.slice(0, 10)})${proto.ok ? '' : ` — **changed since freeze:** ${proto.changed.join(', ')}`}` : '**not frozen** (exploratory run)'}${fs.existsSync(path.join(x.dir, 'DEVIATIONS.md')) ? ' · see [DEVIATIONS.md](DEVIATIONS.md)' : ''}.`, '');

  lines.push('## By arm', '', `| Arm | Runs | ${metrics.map((m) => LABELS[m]).join(' | ')} |`, `|---|---|${metrics.map(() => '---').join('|')}|`);
  for (const a of x.arms) {
    const n = ok.filter((r) => r.arm === a.name).length;
    lines.push(`| ${a.name} | ${n} | ${metrics.map((m) => { const v = values(ok, a.name, m); return v.length ? `${f2(mean(v))} ± ${f2(sd(v))}` : '—'; }).join(' | ')} |`);
  }

  lines.push('', '## Score by case', '', `| Case | ${x.arms.map((a) => a.name).join(' | ')} |`, `|---|${x.arms.map(() => '---').join('|')}|`);
  for (const c of x.caseDefs) {
    lines.push(`| ${c.id} | ${x.arms.map((a) => { const rs = ok.filter((r) => r.arm === a.name && r.case === c.id && typeof r.score === 'number'); return rs.length ? `${f2(mean(rs.map((r) => r.score)))} (${rs.length})` : '—'; }).join(' | ')} |`);
  }

  if ((x.hypotheses || []).length) {
    lines.push('', '## Hypotheses', '', 'Verdict rule: **supported** if the whole 90 % bootstrap CI is past the threshold, **refuted** if it is entirely on the wrong side, otherwise **inconclusive**.', '',
      '| ID | Statement | Observed | 90 % CI | Verdict |', '|---|---|---|---|---|');
    for (const h of x.hypotheses) {
      const a = values(ok, h.arm, h.metric); const b = values(ok, h.against, h.metric);
      const v = verdict(h, a, b);
      const op = h.direction === 'greater' ? '≥' : '<';
      const stmt = h.compare === 'ratio'
        ? `${LABELS[h.metric]}(${h.arm}) / ${LABELS[h.metric]}(${h.against}) ${op} ${h.threshold}`
        : `${LABELS[h.metric]}(${h.arm}) − ${LABELS[h.metric]}(${h.against}) ${op} ${h.threshold}`;
      lines.push(`| ${h.id} | ${stmt}${h.note ? ` — ${h.note}` : ''} | ${v.ci ? f2(v.ci.point) : '—'} | ${v.ci && Number.isFinite(v.ci.low) ? `${f2(v.ci.low)} … ${f2(v.ci.high)}` : '—'} | **${v.verdict}** |`);
    }
  }

  const skipped = runs.filter((r) => r.skipped);
  const errors = ok.filter((r) => r.error);
  if (skipped.length || errors.length) {
    lines.push('', '## Not scored', '');
    for (const r of skipped) lines.push(`- \`${r.arm}.${r.case}.${r.run}\`: skipped (${r.skipped})`);
    for (const r of errors) lines.push(`- \`${r.arm}.${r.case}.${r.run}\`: agent error — ${String(r.error).slice(0, 160)}`);
  }
  lines.push('', `Per-run data: \`runs/${label}/<arm>.<case>.<n>/\` (meta.json, transcript.md, changes.diff).`, '');
  return lines.join('\n');
}

module.exports = { buildReport };
