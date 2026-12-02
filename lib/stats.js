'use strict';
// Small statistics helpers: means and a seeded bootstrap confidence interval for the difference
// or ratio of two arms' means.

function mean(xs) { return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN; }

function sd(xs) {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1));
}

// Deterministic PRNG (mulberry32) so reports are reproducible.
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function resample(xs, r) { return xs.map(() => xs[Math.floor(r() * xs.length)]); }

// Bootstrap CI of stat(a) vs stat(b) where compare is 'diff' (a − b) or 'ratio' (a / b).
function bootstrap(a, b, compare, { iterations = 5000, level = 0.9, seed = 42 } = {}) {
  const r = rng(seed);
  const point = compare === 'ratio' ? mean(a) / mean(b) : mean(a) - mean(b);
  if (a.length < 2 || b.length < 2) return { point, low: NaN, high: NaN };
  const vals = [];
  for (let i = 0; i < iterations; i += 1) {
    const ma = mean(resample(a, r)); const mb = mean(resample(b, r));
    const v = compare === 'ratio' ? ma / mb : ma - mb;
    if (Number.isFinite(v)) vals.push(v);
  }
  vals.sort((x, y) => x - y);
  const q = (p) => vals[Math.min(vals.length - 1, Math.max(0, Math.floor(p * vals.length)))];
  return { point, low: q((1 - level) / 2), high: q(1 - (1 - level) / 2) };
}

// Verdict for a hypothesis "metric(arm) compare metric(against) direction threshold".
// supported: the whole CI is past the threshold; refuted: the whole CI is on the wrong side;
// inconclusive: the CI straddles the threshold (or there is too little data).
function verdict(h, a, b) {
  if (!a.length || !b.length) return { verdict: 'no data', ci: null };
  const ci = bootstrap(a, b, h.compare);
  const past = (v) => (h.direction === 'greater' ? v >= h.threshold : v < h.threshold);
  let v;
  if (!Number.isFinite(ci.low)) v = past(ci.point) ? 'inconclusive (point estimate meets threshold, too few runs for a CI)' : 'inconclusive (too few runs for a CI)';
  else if (past(ci.low) && past(ci.high)) v = 'supported';
  else if (!past(ci.low) && !past(ci.high)) v = 'refuted';
  else v = 'inconclusive';
  return { verdict: v, ci };
}

module.exports = { mean, sd, bootstrap, verdict, rng };
