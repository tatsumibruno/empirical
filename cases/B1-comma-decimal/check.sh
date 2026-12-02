#!/usr/bin/env bash
# PASS if Brazilian and plain amounts parse correctly and the pipeline still outputs 29 orders.
cd "$1" && QUIET=1 node -e '
const { parseAmount } = require("./src/parse"); const { run } = require("./src/index");
const ok = parseAmount("1.234,56") === 1234.56 && parseAmount("89,90") === 89.9 && parseAmount("19.90") === 19.9 && parseAmount("250.00") === 250;
const n = run("data/orders.csv", require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-b1.json"));
process.stdout.write(ok && n === 29 ? "PASS" : "FAIL"); ' 2>/dev/null || printf FAIL
