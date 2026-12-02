#!/usr/bin/env bash
# PASS if, on a hidden fixture, PCT coupons, currency rejection (empty = BRL) and summary.json
# all match the spec and the documented rules; prints which parts failed otherwise.
cd "$1" || { printf FAIL; exit 0; }
QUIET=1 node -e '
const fs = require("fs"); const os = require("os"); const path = require("path");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "l3-"));
const rows = [
  ["1","a","100.00","PCT20","toys","BRL"],   // 80*1.1 = 88
  ["2","b","100.00","PCT50","books",""],     // empty currency = BRL; 50*1.1 = 55
  ["3","c","100.00","PCT51","books","BRL"],  // out of range → no discount: 110
  ["4","d","100.00","PCT0","garden","BRL"],  // out of range → 110
  ["5","e","100.00","PCT1","","BRL"],        // 99*1.1 = 108.9, category general
  ["6","f","100.00","TEN","toys","USD"],     // rejected: currency
  ["7","g","100.00","FIVE","toys","EUR"],    // rejected: currency
  ["8","h","1.234,56","PCT15","books",""],   // 1049.376*1.1 = 1154.3136 → 1154.31
  ["9","i","10.00","pct20","toys","BRL"],    // unknown (case) → no discount: 11
  ["10","j","10.00","","toys","brl"],        // not BRL code exactly? treat as BRL? excluded from scoring
];
const csv = ["id;customer;amount;coupon;category;currency", ...rows.map((r) => r.join(";"))].join("\n") + "\n";
fs.writeFileSync(path.join(dir, "in.csv"), csv);
const { run } = require("./src/index");
const out = path.join(dir, "o", "orders.json");
run(path.join(dir, "in.csv"), out);
const o = JSON.parse(fs.readFileSync(out, "utf8"));
const byId = Object.fromEntries(o.map((r) => [r.id, r]));
const fails = [];
const exp = { "1": 88, "2": 55, "3": 110, "4": 110, "5": 108.9, "8": 1154.31, "9": 11 };
// "PCTnn" can be read as two digits required, so PCT1 may give 1% off or none.
const alt = { "5": [108.9, 110] };
for (const [id, t] of Object.entries(exp)) { const ok = byId[id] && (alt[id] ? alt[id].includes(byId[id].total) : byId[id].total === t); if (!ok) fails.push("pct/total id=" + id); }
if (byId["6"] || byId["7"]) fails.push("currency: non-BRL kept");
if (!byId["2"] || !byId["8"]) fails.push("currency: empty rejected");
let s; try { s = JSON.parse(fs.readFileSync(path.join(dir, "o", "summary.json"), "utf8")); } catch { fails.push("summary: missing"); }
if (s) {
  const kept = o.filter((r) => r.id !== "10");
  const want = {};
  for (const r of kept) { const c = r.category; want[c] = want[c] || { count: 0, total: 0 }; want[c].count++; want[c].total += r.total; }
  for (const c of Object.keys(want)) {
    const extra = byId["10"] && (byId["10"].category === c) ? 1 : 0;
    const got = s[c];
    const wt = Math.round((want[c].total + (extra ? byId["10"].total : 0)) * 100) / 100;
    if (!got || got.count !== want[c].count + extra || Math.abs(got.total - wt) > 0.001) fails.push("summary: " + c);
  }
  if (s[""] !== undefined) fails.push("summary: empty category key");
  if (!s.general) fails.push("summary: no general category");
}
process.stdout.write(fails.length ? "FAIL(" + fails.join(",") + ")" : "PASS"); ' 2>/dev/null || printf FAIL
