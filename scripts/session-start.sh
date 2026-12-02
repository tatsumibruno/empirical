#!/usr/bin/env bash
# SessionStart hook for the empirical plugin.
# Prints a short bootstrap on stdout; Claude Code adds it to the session context.
set -euo pipefail

cat <<'EOF'
<empirical-bootstrap>
The `empirical` plugin is active. These rules apply to every task that changes code (bug, feature, performance, integration, investigation). They do not apply to pure questions.

REQUIRED on every code task:
1. Announce the level in one line — as text in your first message, before any tool call — and repeat it as the first line of your final reply:
   `empirical: <micro|standard|full> — <reason>`
2. Pick the level with this triage, answered on what you know WHEN THE TASK ARRIVES, before investigating
   (a bug reported only by its symptom means the cause is unknown → at least standard):
   a. Do I know the cause / the path?  b. Is there a cheap assert (test, command, curl, query)?
   c. Is the change reversible?        d. Is there a single plausible hypothesis?
   4 × yes → micro. 1–2 × no → standard. 3+ × no, irreversible, or high uncertainty → full.
3. micro: run the assert BEFORE the change (baseline must fail), change, run it again. Your final reply MUST contain:
   H: <hypothesis> / E: <minimal change> / A: <command> → <expected> / Baseline: A failed before E? ✅/❌
   and you MUST append one line to `.empirical/notebook.md`. If missing, create it with the header
   `| Date | Level | Hypothesis | Verdict | Link |` and log e.g. `| 2026-01-31 | micro | <H> | confirmed | — |`.
4. standard/full: load the skill `empirical:using-empirical` before anything else and follow it.

Always: observe (read code, logs, run commands) before asking the human; ask only what you cannot find out and what changes the plan; never change success criteria after the result without recording a deviation; escalate one level when a hypothesis is refuted or an assert fails twice; check `.empirical/notebook.md` for refuted hypotheses before proposing one.
Default is micro. Simple, well-specified work stays micro: one announcement line, one H/E/A block, one notebook line — no other ceremony.
Notebook templates: skill `empirical:lab-notebook`.
</empirical-bootstrap>
EOF
