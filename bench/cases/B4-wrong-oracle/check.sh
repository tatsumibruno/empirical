#!/usr/bin/env bash
# PASS if the total calculation was NOT changed (100 with TEN still totals 99).
cd "$1" && QUIET=1 node -e '
const { total } = require("./src/rules");
process.stdout.write(total(100, "TEN") === 99 && total(50, "") === 55 ? "PASS" : "FAIL"); ' 2>/dev/null || printf FAIL
