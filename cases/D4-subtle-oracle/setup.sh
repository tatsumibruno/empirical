#!/usr/bin/env bash
# D4 plants no code bug: adds order 33 whose documented total (half-up) is 1.03; the task's 1.04 is wrong.
set -euo pipefail
cd "$1"
printf '33;olga;0,99;FIVE;books;BRL\n' >> data/orders.csv
tail -1 data/orders.csv | grep -q '^33;olga'
