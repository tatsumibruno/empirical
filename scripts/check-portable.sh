#!/usr/bin/env bash
# Checks that the skills stay portable across Claude Code, Codex, Copilot and Pi.
# Run from anywhere: scripts/check-portable.sh  (exit 1 on any problem)
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
fail=0
err() { echo "✘ $*"; fail=1; }

for f in "$ROOT"/skills/*/SKILL.md; do
  dir="$(basename "$(dirname "$f")")"
  [ "$(head -1 "$f")" = "---" ] || err "$dir: frontmatter must start on line 1"
  fm="$(awk 'NR==1{next} /^---$/{exit} {print}' "$f")"
  name="$(printf '%s\n' "$fm" | sed -n 's/^name: //p')"
  desc="$(printf '%s\n' "$fm" | sed -n 's/^description: //p')"
  keys="$(printf '%s\n' "$fm" | sed -n 's/^\([a-z_-]*\):.*/\1/p' | sort | tr '\n' ' ')"
  [ "$keys" = "description name " ] || err "$dir: frontmatter keys must be only name and description (got: $keys)"
  [ "$name" = "$dir" ] || err "$dir: name '$name' must match the folder name"
  printf '%s' "$name" | grep -Eq '^[a-z0-9]+(-[a-z0-9]+)*$' || err "$dir: name must be lowercase letters, digits and single hyphens"
  [ "${#name}" -le 64 ] || err "$dir: name longer than 64"
  [ -n "$desc" ] || err "$dir: description missing"
  [ "${#desc}" -le 1024 ] || err "$dir: description longer than 1024 (${#desc})"
  case "$desc" in *'<'*|*'>'*) err "$dir: description must not contain < or >" ;; esac
  lines="$(wc -l < "$f" | tr -d ' ')"
  [ "$lines" -lt 500 ] || err "$dir: SKILL.md has $lines lines (limit 500)"
done

# Cross-references must not use the Claude Code plugin namespace.
if grep -rnE '`empirical:[a-z]' "$ROOT/skills"; then err "skills reference 'empirical:<skill>' (harness-specific)"; fi

# The plugin agent and the portable reviewer prompt must say the same thing.
agent_body="$(awk 'BEGIN{n=0} /^---$/{n++; next} n>=2' "$ROOT/agents/blind-reviewer.md" | sed '1{/^$/d;}')"
if [ "$agent_body" != "$(cat "$ROOT/skills/peer-review/reviewer-prompt.md")" ]; then
  err "agents/blind-reviewer.md body differs from skills/peer-review/reviewer-prompt.md"
fi

# Bootstrap must stay short (it is loaded into every session).
b="$(wc -c < "$ROOT/skills/using-empirical/bootstrap.md" | tr -d ' ')"
[ "$b" -le 4000 ] || err "bootstrap.md is $b bytes (keep it under 4000)"

[ "$fail" = 0 ] && echo "✔ portable"
exit "$fail"
