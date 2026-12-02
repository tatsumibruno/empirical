#!/usr/bin/env node
'use strict';
// empirical — test whether a skill or plugin actually helps a coding agent, with the scientific
// method: pre-registered hypotheses, validated graders, a frozen protocol, pilot, runs, report.
const fs = require('node:fs');
const path = require('node:path');
const { ROOT, runSync, writeJson } = require('../lib/util');
const { loadExperiment } = require('../lib/experiment');
const { loadCase, validateCase } = require('../lib/cases');
const { freeze, verify, deviate } = require('../lib/protocol');
const { runExperiment, loadRuns } = require('../lib/runner');
const { scoreRuns } = require('../lib/score');
const { buildReport } = require('../lib/report');

const HELP = `empirical — measure whether a skill or plugin helps a coding agent

usage:
  empirical init <dir>                      scaffold an experiment (experiment.json)
  empirical cases [cases-dir]               list available cases
  empirical validate <exp>                  check the experiment and validate every case's grader
  empirical validate-case <case-dir>        validate one case's grader
  empirical freeze <exp>                    hash the protocol into PROTOCOL.lock.json
  empirical deviate <exp> "reason"          record a change made after the freeze, then re-freeze
  empirical run <exp> [--pilot]             run all arms × cases × runs (main run needs a freeze)
        [--runs N] [--jobs N] [--force] [--deviation "reason"]
  empirical score <exp> [--pilot]           add mutation score and blind review to each run
        [--no-mutation] [--no-review] [--force]
  empirical report <exp> [--pilot]          write RESULTS.md with a verdict per hypothesis

Typical flow: init → edit experiment.json → validate → run --pilot → (fix; deviations) →
freeze → run → score → report. See docs/method.md.`;

function opt(args, name, def) {
  const i = args.indexOf(`--${name}`);
  if (i === -1) return def;
  const v = args[i + 1];
  return v === undefined || v.startsWith('--') ? true : v;
}
const flag = (args, name) => args.includes(`--${name}`);

function printValidation(c, res) {
  const okAll = res.length > 0 && res.every((r) => r.ok);
  console.log(`${okAll ? '✔' : '✘'} ${c.id}${res.length ? '' : ' (no validate entries: grader is unverified)'}`);
  for (const r of res) console.log(`    ${r.ok ? '✔' : '✘'} ${r.name}: got ${JSON.stringify(r.got)}, want ${r.want}${r.error ? ` — ${r.error}` : ''}`);
  return okAll;
}

function which(bin) { return runSync('bash', ['-c', `command -v "${bin}"`]).status === 0; }

async function main() {
  const [cmd, target, ...rest] = process.argv.slice(2);
  const args = [target, ...rest].filter((a) => a !== undefined);
  switch (cmd) {
    case 'init': {
      if (!target) throw new Error('usage: empirical init <dir>');
      const file = path.join(target, 'experiment.json');
      if (fs.existsSync(file)) throw new Error(`${file} already exists`);
      writeJson(file, {
        name: path.basename(path.resolve(target)),
        question: 'Does <plugin> make <harness> deliver more correct work than no plugin?',
        harness: 'claude',
        model: 'sonnet',
        arms: [{ name: 'none' }, { name: 'my-plugin', plugin_dir: '/path/to/plugin' }],
        baseline: 'none',
        cases_dir: path.relative(path.resolve(target), path.join(ROOT, 'cases')),
        cases: ['D1-two-causes', 'L3-multi-part-feature'],
        runs: 5,
        pilot_runs: 1,
        jobs: 4,
        budget_usd: 20,
        hypotheses: [
          { id: 'H1', arm: 'my-plugin', metric: 'score', compare: 'diff', direction: 'greater', threshold: 0.2, note: 'at least 20 points more correct' },
          { id: 'H2', arm: 'my-plugin', metric: 'cost_usd', compare: 'ratio', direction: 'less', threshold: 2, note: 'costs less than twice as much' },
        ],
      });
      console.log(`created ${file}\nnext: edit it, then \`empirical validate ${target}\``);
      break;
    }
    case 'cases': {
      const dir = path.resolve(target || path.join(ROOT, 'cases'));
      for (const d of fs.readdirSync(dir).sort()) {
        if (!fs.existsSync(path.join(dir, d, 'case.json'))) continue;
        const c = loadCase(path.join(dir, d));
        console.log(`${c.id.padEnd(28)} ${c.type.padEnd(12)} ${c.summary || ''}`);
      }
      break;
    }
    case 'validate-case': {
      const c = loadCase(path.resolve(target));
      process.exitCode = printValidation(c, validateCase(c)) ? 0 : 1;
      break;
    }
    case 'validate': {
      const x = loadExperiment(path.resolve(target));
      let ok = true;
      console.log(`experiment "${x.name}": ${x.arms.length} arms, ${x.caseDefs.length} cases, ${x.runs} runs → ${x.arms.length * x.caseDefs.length * x.runs} agent runs`);
      const binName = x.harness === 'command' ? 'bash' : ((x.bins && x.bins[x.harness]) || process.env[`EMPIRICAL_${x.harness.toUpperCase()}_BIN`] || x.harness);
      if (!which(binName)) { ok = false; console.log(`✘ harness binary not found: ${binName}`); }
      for (const a of x.arms) {
        if (a.plugin_dir && !fs.existsSync(a.plugin_dir)) { ok = false; console.log(`✘ arm ${a.name}: plugin_dir not found: ${a.plugin_dir}`); }
        if (a.plugin_dir && x.harness !== 'claude' && !a.install) console.log(`! arm ${a.name}: plugin_dir is only loaded by the claude harness; add "install" for ${x.harness}`);
      }
      for (const c of x.caseDefs) ok = printValidation(c, validateCase(c)) && ok;
      console.log(ok ? '✔ ready' : '✘ fix the problems above before running');
      process.exitCode = ok ? 0 : 1;
      break;
    }
    case 'freeze': {
      const x = loadExperiment(path.resolve(target));
      const lock = freeze(x);
      console.log(`frozen ${Object.keys(lock.files).length} files → ${path.join(x.dir, 'PROTOCOL.lock.json')} (${lock.hash.slice(0, 12)})`);
      console.log('commit the experiment folder now, so the freeze is visible in history.');
      break;
    }
    case 'deviate': {
      const x = loadExperiment(path.resolve(target));
      const reason = rest.join(' ').trim();
      if (!reason) throw new Error('usage: empirical deviate <exp> "reason"');
      const v = verify(x);
      if (!v.frozen) throw new Error('nothing to deviate from: the protocol is not frozen');
      deviate(x, reason, v.changed);
      console.log(`recorded in DEVIATIONS.md (${v.changed.length ? v.changed.join(', ') : 'no file changes'}); protocol re-frozen`);
      break;
    }
    case 'run': {
      const x = loadExperiment(path.resolve(target));
      x.jobs = Number(opt(args, 'jobs', x.jobs));
      x.force = flag(args, 'force');
      const pilot = flag(args, 'pilot');
      const label = pilot ? 'pilot' : 'main';
      if (!pilot) {
        const v = verify(x);
        if (!v.frozen) throw new Error('the main run needs a frozen protocol: run `empirical freeze` first (or use --pilot)');
        if (!v.ok) {
          const reason = opt(args, 'deviation', null);
          if (!reason || reason === true) throw new Error(`protocol changed since freeze (${v.changed.join(', ')}). Re-run with --deviation "why" to record it.`);
          deviate(x, reason, v.changed);
          console.log(`deviation recorded in DEVIATIONS.md and protocol re-frozen`);
        }
      }
      const runs = Number(opt(args, 'runs', pilot ? x.pilot_runs : x.runs));
      console.log(`${label}: ${x.arms.length} arms × ${x.caseDefs.length} cases × ${runs} runs, ${x.jobs} at a time${x.budget_usd !== null ? `, budget $${x.budget_usd}` : ''}`);
      await runExperiment(x, {
        label, runs,
        onResult: (m, b) => console.log(`${m.skipped ? '–' : m.error ? '✘' : '✔'} ${m.arm}.${m.case}.${m.run} score=${m.score ?? '—'}${m.token ? ` (${m.token})` : ''} cost=${m.cost_usd ?? '—'} time=${m.time_s ?? '—'}s${m.skipped ? ` skipped: ${m.skipped}` : ''}${m.error ? ` error: ${String(m.error).slice(0, 120)}` : ''} · spent $${b.spent.toFixed(2)}`),
      });
      console.log(`next: empirical score ${target}${pilot ? ' --pilot' : ''} && empirical report ${target}${pilot ? ' --pilot' : ''}`);
      break;
    }
    case 'score': {
      const x = loadExperiment(path.resolve(target));
      await scoreRuns(x, flag(args, 'pilot') ? 'pilot' : 'main', {
        mutation: !flag(args, 'no-mutation'), review: !flag(args, 'no-review'), force: flag(args, 'force'),
        onResult: (m) => console.log(`scored ${m.arm}.${m.case}.${m.run}: mutation=${m.mutation ?? '—'} review=${m.review ?? '—'}`),
      });
      break;
    }
    case 'report': {
      const x = loadExperiment(path.resolve(target));
      const label = flag(args, 'pilot') ? 'pilot' : 'main';
      const md = buildReport(x, loadRuns(x, label), label);
      const file = path.join(x.dir, label === 'pilot' ? 'RESULTS.pilot.md' : 'RESULTS.md');
      fs.writeFileSync(file, md);
      console.log(md);
      console.log(`\nwritten to ${file}`);
      break;
    }
    case undefined: case '-h': case '--help': case 'help':
      console.log(HELP);
      break;
    default:
      throw new Error(`unknown command "${cmd}"\n\n${HELP}`);
  }
}

main().catch((e) => { console.error(`empirical: ${e.message}`); process.exitCode = 1; });
