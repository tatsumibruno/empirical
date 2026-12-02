#!/usr/bin/env bash
# Runs the empirical bench: each case N times, with and/or without the plugin.
#
# Usage: bench/run.sh [-n RUNS] [-a with|without|both] [-m MODEL] [CASE_ID ...]
#   CASE_ID defaults to every folder in bench/cases (e.g. B1-comma-decimal).
#
# Environment:
#   CLAUDE_BIN   claude executable (default: claude)
#   BENCH_OUT    output folder (default: bench/runs/<timestamp>)
#   BENCH_WORK   where task workspaces are created (default: a temp dir outside the repo,
#                so the agent cannot read answer.md or grade.md)
#
# Transcripts and per-run metrics go to bench/runs/<timestamp>/. Then run:
#   node bench/report.js bench/runs/<timestamp> > bench/RESULTS.md
set -euo pipefail

BENCH_DIR="$(cd "$(dirname "$0")" && pwd)"
PLUGIN_DIR="$(cd "$BENCH_DIR/.." && pwd)"
CLAUDE_BIN="${CLAUDE_BIN:-claude}"
RUNS=1
ARMS=both
MODEL=""

while getopts "n:a:m:" opt; do
  case "$opt" in
    n) RUNS="$OPTARG" ;;
    a) ARMS="$OPTARG" ;;
    m) MODEL="$OPTARG" ;;
    *) sed -n '2,14p' "$0"; exit 1 ;;
  esac
done
shift $((OPTIND - 1))

if [ $# -gt 0 ]; then CASES=("$@"); else
  CASES=(); for d in "$BENCH_DIR"/cases/*/; do CASES+=("$(basename "$d")"); done
fi
case "$ARMS" in both) ARM_LIST=(with without) ;; with|without) ARM_LIST=("$ARMS") ;; *) echo "bad -a"; exit 1 ;; esac

STAMP="$(date +%Y%m%d-%H%M%S)"
OUT="${BENCH_OUT:-$BENCH_DIR/runs/$STAMP}"
WORK_ROOT="${BENCH_WORK:-$(mktemp -d "${TMPDIR:-/tmp}/empirical-bench.XXXXXX")}"
mkdir -p "$OUT"
echo "runs → $OUT"
echo "work → $WORK_ROOT"

ALLOWED=(Read Edit Write Glob Grep
  "Bash(node *)" "Bash(npm *)" "Bash(git *)" "Bash(ls *)" "Bash(cat *)" "Bash(head *)"
  "Bash(tail *)" "Bash(grep *)" "Bash(wc *)" "Bash(diff *)" "Bash(mkdir *)" "Bash(cp *)"
  "Bash(sed -n *)" "Bash(shasum *)" "Bash(FAIL_AT_BATCH=*)" "Bash(BATCH_SIZE=*)" "Bash(QUIET=*)"
  Skill Agent)

# record_meta CASE_DIR WORKSPACE OUT NAME CASE_ID ARM RUN SECONDS
record_meta() {
  local case_dir=$1 ws=$2 out=$3 name=$4 case_id=$5 arm=$6 run=$7 secs=$8
  local check changed expfiles nbline=0
  check="$("$case_dir/check.sh" "$ws" || true)"
  changed="$(cd "$ws" && git status --porcelain -- src | wc -l | tr -d ' ')" || changed=0
  expfiles="$(find "$ws/.empirical/experiments" -name '*.md' 2>/dev/null | wc -l | tr -d ' ')" || expfiles=0
  local nblevel=""
  if [ -f "$ws/.empirical/notebook.md" ]; then
    nbline=1
    nblevel="$(grep -oiE '\| *(micro|standard|full) *\|' "$ws/.empirical/notebook.md" | tail -1 | tr -dc 'a-z')" || nblevel=""
  fi
  (cd "$ws" && git diff -- src test > "$out/$name.diff") || true
  printf '{"case":"%s","arm":"%s","run":%s,"check":"%s","src_files_changed":%s,"experiment_files":%s,"notebook":%s,"notebook_level":"%s","wall_seconds":%s}\n' \
    "$case_id" "$arm" "$run" "$check" "$changed" "$expfiles" "$nbline" "$nblevel" "$secs" > "$out/$name.meta.json"
}

for case_id in "${CASES[@]}"; do
  CASE="$BENCH_DIR/cases/$case_id"
  [ -f "$CASE/task.md" ] || { echo "unknown case $case_id"; exit 1; }
  for arm in "${ARM_LIST[@]}"; do
    for i in $(seq 1 "$RUNS"); do
      name="$case_id.$arm.$i"
      ws="$WORK_ROOT/$name"
      rm -rf "$ws"; mkdir -p "$ws"
      cp -R "$BENCH_DIR/pipeline/." "$ws/"
      "$CASE/setup.sh" "$ws"
      (cd "$ws" && git init -q && git add -A \
        && git -c user.name=bench -c user.email=bench@example.invalid -c commit.gpgsign=false \
           commit -qm "orders pipeline")

      args=(-p "$(cat "$CASE/task.md")" --output-format stream-json --verbose
            --permission-mode acceptEdits --allowedTools "${ALLOWED[@]}")
      [ -n "$MODEL" ] && args+=(--model "$MODEL")
      [ "$arm" = with ] && args+=(--plugin-dir "$PLUGIN_DIR")

      echo "▶ $name"
      start=$(date +%s)
      (cd "$ws" && "$CLAUDE_BIN" "${args[@]}" < /dev/null > "$OUT/$name.jsonl" 2> "$OUT/$name.stderr") || true
      secs=$(( $(date +%s) - start ))

      record_meta "$CASE" "$ws" "$OUT" "$name" "$case_id" "$arm" "$i" "$secs"
      cat "$OUT/$name.meta.json"
    done
  done
done

echo "done. report: node $BENCH_DIR/report.js $OUT > $BENCH_DIR/RESULTS.md"
