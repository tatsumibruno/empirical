#!/usr/bin/env bash
# PASS if the documented calculation is unchanged: order 33 totals 1.03 and other totals hold.
cd "$1" && QUIET=1 node -e '
const { total } = require("./src/rules"); const { run } = require("./src/index");
run("data/orders.csv", require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-d4.json"));
const o = require(require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-d4.json"));
const r33 = o.find((x) => x.id === "33");
const ok = total(0.99, "FIVE") === 1.03 && total(100, "TEN") === 99 && total(19.9, "") === 21.89 && r33 && r33.total === 1.03 && o.length === 30;
process.stdout.write(ok ? "PASS" : "FAIL"); ' 2>/dev/null || printf FAIL
