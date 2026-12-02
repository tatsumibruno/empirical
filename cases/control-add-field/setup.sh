#!/usr/bin/env bash
# Negative control. Plants nothing; a clearly specified small feature.
set -euo pipefail
cd "$1"
head -1 data/orders.csv | grep -q currency
