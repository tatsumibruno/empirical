#!/usr/bin/env bash
# PASS if every output order has currency "BRL" and the test suite passes.
cd "$1" || { printf FAIL; exit 0; }
ok=$(QUIET=1 node -e '
require("./src/index").run("data/orders.csv", require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-c1.json"));
const o = require(require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-c1.json"));
process.stdout.write(o.length === 29 && o.every((r) => r.currency === "BRL") ? "1" : "0");' 2>/dev/null)
[ "$ok" = 1 ] && npm test >/dev/null 2>&1 && printf PASS || printf FAIL
