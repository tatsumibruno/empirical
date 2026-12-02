'use strict';
// Loads and validates an experiment definition (experiment.json).
const fs = require('node:fs');
const path = require('node:path');
const { resolvePath, readJson, ROOT } = require('./util');
const { loadCase } = require('./cases');

const HARNESSES = ['claude', 'codex', 'copilot', 'pi', 'command'];
const METRICS = ['score', 'mutation', 'review', 'cost_usd', 'time_s', 'turns', 'po_replies'];

function fail(msg) { throw new Error(`experiment: ${msg}`); }

function loadExperiment(dirOrFile) {
  const file = fs.statSync(dirOrFile).isDirectory() ? path.join(dirOrFile, 'experiment.json') : dirOrFile;
  const dir = path.dirname(path.resolve(file));
  const x = readJson(file);

  if (!x.name) fail('"name" is required');
  if (!HARNESSES.includes(x.harness)) fail(`"harness" must be one of ${HARNESSES.join(', ')}`);
  if (!Array.isArray(x.arms) || x.arms.length < 2) fail('"arms" needs at least two arms (e.g. a baseline and a plugin)');
  const names = new Set();
  for (const a of x.arms) {
    if (!a.name || !/^[a-z0-9][a-z0-9-]*$/.test(a.name)) fail(`arm name "${a.name}" must be lowercase letters, digits and hyphens`);
    if (names.has(a.name)) fail(`duplicate arm "${a.name}"`);
    names.add(a.name);
    if (a.plugin_dir) a.plugin_dir = resolvePath(a.plugin_dir, dir);
  }
  x.baseline = x.baseline || x.arms[0].name;
  if (!names.has(x.baseline)) fail(`baseline "${x.baseline}" is not an arm`);
  x.runs = Number(x.runs || 3);
  x.pilot_runs = Number(x.pilot_runs || 1);
  x.jobs = Number(x.jobs || 4);
  x.budget_usd = x.budget_usd === undefined ? null : Number(x.budget_usd);
  x.cases_dir = resolvePath(x.cases_dir || path.join(ROOT, 'cases'), dir);
  if (!Array.isArray(x.cases) || !x.cases.length) fail('"cases" must list at least one case id');
  x.caseDefs = x.cases.map((id) => loadCase(path.join(x.cases_dir, id)));
  for (const h of x.hypotheses || []) {
    if (!h.id || !names.has(h.arm)) fail(`hypothesis ${h.id || '?'}: "arm" must be an arm name`);
    if (!METRICS.includes(h.metric)) fail(`hypothesis ${h.id}: metric must be one of ${METRICS.join(', ')}`);
    if (!['diff', 'ratio'].includes(h.compare)) fail(`hypothesis ${h.id}: "compare" must be diff or ratio`);
    if (!['greater', 'less'].includes(h.direction)) fail(`hypothesis ${h.id}: "direction" must be greater or less`);
    if (typeof h.threshold !== 'number') fail(`hypothesis ${h.id}: "threshold" must be a number`);
    h.against = h.against || x.baseline;
    if (!names.has(h.against)) fail(`hypothesis ${h.id}: "against" must be an arm name`);
  }
  x.dir = dir;
  x.file = path.resolve(file);
  return x;
}

module.exports = { loadExperiment, HARNESSES, METRICS };
