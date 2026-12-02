#!/usr/bin/env bash
# Plants no code bug: the expected value in the task contradicts docs/RULES.md.
set -euo pipefail
cd "$1"
grep -q 'applied \*\*after\*\* the discount' docs/RULES.md
