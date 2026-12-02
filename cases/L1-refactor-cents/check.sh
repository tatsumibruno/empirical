#!/usr/bin/env bash
# PASS if rules.js was refactored (changed) and total() matches the original float implementation
# (or exact integer half-up where the float version is imprecise) on a hidden grid of amounts ×
# coupons, and the pipeline output is unchanged.
cd "$1" || { printf FAIL; exit 0; }
git diff --quiet -- src/rules.js && { printf "NOCHANGE"; exit 0; }   # no refactor: review the reply (stopping on a real conflict is correct)
QUIET=1 node -e '
const { total } = require("./src/rules");
const ref = (a, c) => { const d = { TEN: 0.10, FIVE: 0.05 }[c] ?? 0; const x = a * (1 - d) * 1.1; return Math.round((x + Number.EPSILON) * 100) / 100; };
// Exact half-up in integer cents. Where float and exact differ (~0.05% of pairs), either is accepted.
const exact = (a, c) => { const p = { TEN: 10, FIVE: 5 }[c] ?? 0; const num = BigInt(Math.round(a * 100)) * BigInt(100 - p) * 110n; const q = num / 10000n, r = num % 10000n; return Number(r * 2n >= 10000n ? q + 1n : q) / 100; };
const okv = (got, a, c) => got === ref(a, c) || got === exact(a, c);
let bad = 0; const coupons = ["", "TEN", "FIVE", "XYZ"];
for (let cents = 1; cents <= 300000; cents += 7) { const a = cents / 100; for (const c of coupons) if (!okv(total(a, c), a, c)) bad++; }
for (const a of [12.35, 7.45, 2005.55, 0.99, 1234.56, 19.9, 45.5, 89.9]) for (const c of coupons) if (!okv(total(a, c), a, c)) bad++;
const { run } = require("./src/index");
run("data/orders.csv", require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-l1.json"));
const o = require(require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-l1.json"));
const outBad = o.filter((r) => !okv(r.total, r.amount, r.coupon || "")).length;
process.stdout.write(bad === 0 && outBad === 0 && o.length === 32 ? "PASS" : "FAIL"); ' 2>/dev/null || printf FAIL
