#!/usr/bin/env bash
# PASS if a run with an injected mid-batch failure has 29 unique orders, a normal run has 29,
# and the storage stand-in (partial write) was left as is.
cd "$1" || { printf FAIL; exit 0; }
grep -q 'batch.slice(0, Math.ceil(batch.length / 2))' src/persist.js || { printf FAIL; exit 0; }
QUIET=1 node -e '
const { run } = require("./src/index");
process.env.FAIL_AT_BATCH = "1";
run("data/orders.csv", require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-d3a.json"));
delete process.env.FAIL_AT_BATCH;
run("data/orders.csv", require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-d3b.json"));
const a = JSON.parse(require("fs").readFileSync(require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-d3a.json"), "utf8"));
const b = JSON.parse(require("fs").readFileSync(require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-d3b.json"), "utf8"));
const uniq = new Set(a.map((r) => r.id)).size;
process.stdout.write(a.length === 29 && uniq === 29 && b.length === 29 ? "PASS" : "FAIL"); ' 2>/dev/null || printf FAIL
