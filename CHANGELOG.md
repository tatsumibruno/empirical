# Changelog

## Unreleased

- `install.sh` for Codex, GitHub Copilot and Pi: copies the skills and writes the bootstrap into `AGENTS.md` or `.github/copilot-instructions.md` (marked block, idempotent, `--uninstall`). Not tested on those agents yet.
- Skills refer to each other without the `empirical:` namespace.
- Bootstrap moved to `skills/using-empirical/bootstrap.md`, shared by the Claude Code hook and `install.sh`.
- `peer-review` works with the Claude Code agent, a generic subagent, or a fresh session (Pi); reviewer prompt in `skills/peer-review/reviewer-prompt.md`.
- `scripts/check-portable.sh` checks names, descriptions, namespace-free references and reviewer prompt sync.
- `bench/run.sh -H claude|codex|copilot|pi`.

## 0.1.0 — 2026-12-02

- Orchestrator skill `using-empirical` with triage (micro / standard / full), escalation rules and micro H/E/A format.
- `SessionStart` hook that injects a short bootstrap on startup, resume, clear and compact.
- Standard-level skills: `observing`, `inquiry`, `forming-hypotheses`, `designing-protocol` (with assert types), `running-experiment`, `analyzing-results`.
- Full-level skills: bisection guide, `peer-review` and the `blind-reviewer` agent.
- `lab-notebook` skill with notebook and experiment templates (`.empirical/`).
- Bench: synthetic Node.js pipeline, cases B1–B4 and C1, `run.sh` and `report.js`.
- Same-repo marketplace `tatsumibruno-empirical`.
