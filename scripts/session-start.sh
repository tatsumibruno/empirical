#!/usr/bin/env bash
# SessionStart hook for the empirical plugin (Claude Code).
# Prints the shared bootstrap on stdout; Claude Code adds it to the session context.
# Other harnesses get the same text through AGENTS.md / copilot-instructions (see install.sh).
set -euo pipefail

cat "$(cd "$(dirname "$0")/.." && pwd)/skills/using-empirical/bootstrap.md"
