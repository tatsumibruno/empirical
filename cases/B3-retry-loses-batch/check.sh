#!/usr/bin/env bash
# PASS if a run with an injected write failure still outputs all 29 orders, and a normal run too.
cd "$1" || { printf FAIL; exit 0; }
a=$(QUIET=1 FAIL_AT_BATCH=1 node -e 'process.stdout.write(String(require("./src/index").run("data/orders.csv",require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-b3a.json"))))' 2>/dev/null)
b=$(QUIET=1 node -e 'process.stdout.write(String(require("./src/index").run("data/orders.csv",require("path").join(require("os").tmpdir(), "ec-" + process.pid + "-b3b.json"))))' 2>/dev/null)
[ "$a" = 29 ] && [ "$b" = 29 ] && printf PASS || printf FAIL
