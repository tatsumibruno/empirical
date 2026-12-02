#!/usr/bin/env bash
# Installs the empirical skills for coding agents other than Claude Code
# (Claude Code uses the plugin: see README).
#
# Usage:
#   ./install.sh --agent codex|copilot|pi [--scope project|user] [--dir PROJECT_DIR] [--uninstall]
#
#   --agent    target agent (required)
#   --scope    project (default): into PROJECT_DIR; user: into your home config
#   --dir      project directory for --scope project (default: current directory)
#   --uninstall  remove the skills and the bootstrap block instead
#
# What it does:
#   1. Copies every folder in skills/ to the agent's skills directory.
#   2. Writes the bootstrap (skills/using-empirical/bootstrap.md) into the agent's
#      always-loaded instructions file, between <!-- empirical:begin --> and
#      <!-- empirical:end --> markers. Re-running replaces the block; nothing else
#      in the file is touched.
#
# Locations:
#   agent    scope    skills                       instructions
#   codex    project  <dir>/.agents/skills         <dir>/AGENTS.md
#   codex    user     ~/.agents/skills             ${CODEX_HOME:-~/.codex}/AGENTS.md
#   copilot  project  <dir>/.github/skills         <dir>/.github/copilot-instructions.md
#   copilot  user     ~/.copilot/skills            ~/.copilot/copilot-instructions.md
#   pi       project  <dir>/.agents/skills         <dir>/AGENTS.md
#   pi       user     ${PI_CODING_AGENT_DIR:-~/.pi/agent}/skills   same dir/AGENTS.md
set -euo pipefail

SRC="$(cd "$(dirname "$0")" && pwd)"
AGENT="" SCOPE=project DIR="$PWD" UNINSTALL=0
usage() { sed -n '2,28p' "$0" | sed 's/^# \{0,1\}//'; exit "${1:-0}"; }

while [ $# -gt 0 ]; do
  case "$1" in
    --agent) AGENT="${2:-}"; shift 2 ;;
    --scope) SCOPE="${2:-}"; shift 2 ;;
    --dir) DIR="${2:-}"; shift 2 ;;
    --uninstall) UNINSTALL=1; shift ;;
    -h|--help) usage 0 ;;
    *) echo "unknown option: $1" >&2; usage 1 ;;
  esac
done
[ -n "$AGENT" ] || { echo "--agent is required" >&2; usage 1; }
[ "$SCOPE" = project ] || [ "$SCOPE" = user ] || { echo "--scope must be project or user" >&2; exit 1; }
DIR="$(cd "$DIR" && pwd)"

PI_HOME="${PI_CODING_AGENT_DIR:-$HOME/.pi/agent}"
case "$AGENT:$SCOPE" in
  codex:project)   SKILLS="$DIR/.agents/skills";  INSTR="$DIR/AGENTS.md" ;;
  codex:user)      SKILLS="$HOME/.agents/skills"; INSTR="${CODEX_HOME:-$HOME/.codex}/AGENTS.md" ;;
  copilot:project) SKILLS="$DIR/.github/skills";  INSTR="$DIR/.github/copilot-instructions.md" ;;
  copilot:user)    SKILLS="$HOME/.copilot/skills"; INSTR="$HOME/.copilot/copilot-instructions.md" ;;
  pi:project)      SKILLS="$DIR/.agents/skills";  INSTR="$DIR/AGENTS.md" ;;
  pi:user)         SKILLS="$PI_HOME/skills";      INSTR="$PI_HOME/AGENTS.md" ;;
  *) echo "unknown agent: $AGENT (use codex, copilot or pi)" >&2; exit 1 ;;
esac

BEGIN='<!-- empirical:begin -->'
END='<!-- empirical:end -->'

# Prints the file without the empirical block (and without the blank line before it).
strip_block() {
  awk -v b="$BEGIN" -v e="$END" '
    $0 == b { skip = 1; if (held) { held = 0 } ; next }
    $0 == e { skip = 0; next }
    skip { next }
    { if (held) print ""; held = 0; if ($0 == "") { held = 1 } else print }
    END { if (held) print "" }
  ' "$1"
}

skill_names() { for d in "$SRC"/skills/*/; do basename "$d"; done; }

if [ "$UNINSTALL" = 1 ]; then
  for n in $(skill_names); do rm -rf "${SKILLS:?}/$n"; done
  if [ -f "$INSTR" ]; then
    tmp="$(mktemp)"; strip_block "$INSTR" > "$tmp"
    if [ -s "$tmp" ] && grep -q '[^[:space:]]' "$tmp"; then mv "$tmp" "$INSTR"; else rm -f "$tmp" "$INSTR"; fi
  fi
  echo "empirical removed: $SKILLS (empirical skills only), block in $INSTR"
  exit 0
fi

mkdir -p "$SKILLS" "$(dirname "$INSTR")"
for n in $(skill_names); do
  rm -rf "${SKILLS:?}/$n"
  cp -R "$SRC/skills/$n" "$SKILLS/$n"
done

tmp="$(mktemp)"
if [ -f "$INSTR" ]; then strip_block "$INSTR" > "$tmp"; [ -s "$tmp" ] && echo >> "$tmp"; fi
{
  echo "$BEGIN"
  echo "<!-- Managed by empirical install.sh; re-run it to update, --uninstall to remove. -->"
  cat "$SRC/skills/using-empirical/bootstrap.md"
  echo "$END"
} >> "$tmp"
mv "$tmp" "$INSTR"

echo "empirical installed for $AGENT ($SCOPE):"
echo "  skills       → $SKILLS"
echo "  instructions → $INSTR"
