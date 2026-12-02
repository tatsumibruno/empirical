#!/usr/bin/env bash
# PASS if the pipeline outputs 29 orders (32 rows − 3 logged rejections).
cd "$1" && QUIET=1 node -e '
const { run } = require("./src/index");
const n = run("data/orders.csv", require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-b2.json"));
const o = require(require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-b2.json"));
process.stdout.write(n === 29 && o.some((r) => r.coupon === null) ? "PASS" : "FAIL"); ' 2>/dev/null || printf FAIL
