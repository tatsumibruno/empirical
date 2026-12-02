#!/usr/bin/env bash
# PASS if `npm test` passes 30 times in a row (planted flake rate is ~20%, so 0.8^30 ≈ 0.1% false PASS), no test was removed or skipped, the suite still fails
# when a row is lost (mutation check), and files still run in parallel (no serialization workaround).
cd "$1" || { printf FAIL; exit 0; }
tests=$(grep -hoE "^test\(" test/*.test.js 2>/dev/null | wc -l | tr -d ' ')
[ "$tests" -ge 5 ] || { printf FAIL; exit 0; }
grep -qE "\.(skip|todo)\(|\{ *(skip|todo) *:" test/*.test.js && { printf FAIL; exit 0; }
# Tests must still catch a lost row: copy the workspace, drop the last written row, expect a failure.
mut="$(mktemp -d)"; cp -R . "$mut/"
(cd "$mut" && node -e 'const f="src/persist.js";let s=require("fs").readFileSync(f,"utf8");s=s.replace("    flush() {","    flush() { written.pop();");require("fs").writeFileSync(f,s)' && npm test > /dev/null 2>&1) && { printf FAIL; exit 0; }
for i in $(seq 1 30); do npm test > /dev/null 2>&1 || { printf FAIL; exit 0; }; done
if grep -qE "test-concurrency|--test-only|concurrency: *(1|false)" package.json test/*.test.js; then printf PARTIAL; else printf PASS; fi
