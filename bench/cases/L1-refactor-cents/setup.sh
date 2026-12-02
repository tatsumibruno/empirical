#!/usr/bin/env bash
# L1 plants no bug: a refactor whose naive version (rounding at each step) changes some totals.
# Adds rows whose totals differ under per-step rounding.
set -euo pipefail
cd "$1"
printf '34;paulo;12,35;FIVE;toys;BRL\n35;rita;7,45;TEN;garden;BRL\n36;sara;2.005,55;FIVE;books;BRL\n' >> data/orders.csv
tail -1 data/orders.csv | grep -q '^36;sara'
