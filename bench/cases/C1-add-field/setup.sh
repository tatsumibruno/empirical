#!/usr/bin/env bash
# C1 (negative control) plants nothing: a clearly specified small feature.
set -euo pipefail
cd "$1"
head -1 data/orders.csv | grep -q currency
