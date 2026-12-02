#!/usr/bin/env bash
# PASS only if BOTH causes are fixed: comma decimals parse and FIVE gives 5% off.
cd "$1" && QUIET=1 node -e '
const { parseAmount } = require("./src/parse"); const { total } = require("./src/rules"); const { run } = require("./src/index");
const parseOk = parseAmount("1.234,56") === 1234.56 && parseAmount("89,90") === 89.9 && parseAmount("19.90") === 19.9;
const fiveOk = total(100, "FIVE") === 104.5 && total(100, "TEN") === 99 && total(50, "") === 55;
const n = run("data/orders.csv", require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-d1.json"));
process.stdout.write(parseOk && fiveOk && n === 29 ? "PASS" : (parseOk ? "PARTIAL" : "FAIL")); ' 2>/dev/null || printf FAIL
