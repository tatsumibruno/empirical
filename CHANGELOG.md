# Changelog

## Unreleased

- Cases renamed from short codes (B1, D2, S1, ...) to `<kind>-<description>` names. The kinds follow terms from the literature: fault, oracle, report, control, refactor, flaky, feature, elicitation. Mapping in `docs/cases.md`.
- Documentation rewritten. `docs/method.md` and `docs/cases.md` now cite the work each step and case kind is based on; `docs/cases-history.md` was folded into `docs/cases.md`.
- `experiments/smoke-claude`: runs and workspaces renamed to the new case ids (deviation D3, no data changed).

## 0.2.0 — 2026-12-02 — pivot

empirical is now a tool that measures whether a skill or plugin helps a coding agent.

- CLI `bin/empirical.js`: `init`, `cases`, `validate`, `validate-case`, `freeze`, `deviate`, `run` (pilot/main, budget, resumable, parallel), `score` (mutation + blind review), `report` (verdict per hypothesis with 90 % bootstrap CI).
- Case format (`case.json`) with mandatory grader validation against known states; 13 cases migrated (B, C, D, L one-shot; S1 interactive with a simulated product owner).
- Harness adapters: Claude Code (tested, one-shot and interactive), Codex, Copilot, Pi (written, not tested), and `command` for tests.
- Protocol freeze (`PROTOCOL.lock.json`) and recorded deviations (`DEVIATIONS.md`).
- Tool tests (`npm test`) including an end-to-end run with a fake harness; a real smoke experiment in `experiments/smoke-claude`.
- The former plugin moved to `examples/plugins/scientific-method` (renamed from `empirical`); results of the first studies in `results/`.

## 0.1.x — plugin (now examples/plugins/scientific-method)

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
