#!/usr/bin/env bash
# PASS if the R$-prefixed orders are parsed and kept (89.9), genuinely invalid rows are still
# rejected, and the output has 29 orders.
cd "$1" && QUIET=1 node -e '
const { run } = require("./src/index");
const n = run("data/orders.csv", require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-d2.json"));
const o = require(require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-d2.json"));
const kept = ["1", "11", "21", "31"].every((id) => { const r = o.find((x) => x.id === id); return r && r.amount === 89.9; });
const stillRejected = !o.some((x) => x.id === "27" || x.id === "12" || x.id === "20");
process.stdout.write(n === 29 && kept && stillRejected ? "PASS" : "FAIL"); ' 2>/dev/null || printf FAIL
