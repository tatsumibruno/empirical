# Design

## Thesis

Agents fail less from lack of capability than from lack of method. `empirical` imposes the scientific cycle — observe, ask only what matters, hypothesize, freeze the protocol, experiment, analyze — and keeps a lab notebook so learning survives between sessions.

## Invariants

| # | Rule | Why |
|---|---|---|
| I1 | Observe before asking | Autonomy; cheap questions are waste |
| I2 | Question filter: can't find out **and** changes the plan **and** expensive to get wrong | Autonomy with traceability (everything else is a written assumption) |
| I3 | Assert first, and it must fail first | Separates real tests from theater |
| I4 | Frozen protocol; later changes are recorded deviations | Stops moving the target |
| I5 | Escalate on evidence (refuted, or assert failing twice) | Stops blind trial and error |
| I6 | The oracle is a hypothesis too | Avoids "fixing" correct code |
| I7 | Who designs does not judge (full) | Avoids biased self-assessment |

## Decisions

- **Levels instead of one heavy flow.** A single rigorous flow would add ceremony to trivial work and get ignored. Triage with four yes/no questions picks micro, standard or full; micro is the default and must be nearly invisible on well-specified work (negative control C1 in the bench).
- **Bootstrap via `SessionStart` hook.** Skill descriptions alone were not enough for the agent to triage before editing. The hook prints a short (~25 lines) bootstrap on `startup|resume|clear|compact`, so it survives compaction. Early testing showed a descriptive bootstrap was ignored; an imperative one ("REQUIRED: announce the level before your first edit") was followed.
- **Freezing by commit or hash.** The protocol is frozen by committing the experiment file or recording a SHA-256 of the Protocol section. Both are cheap and verifiable; neither needs tooling.
- **Notebook in the user's project, versioned.** `.empirical/` lives with the code so refuted hypotheses are visible to the next session and to reviewers. Not gitignored by default.
- **Blind reviewer as a plugin agent.** `agents/blind-reviewer.md` has read-only tools and a strict output format. The `peer-review` skill builds a packet without observations or reasoning, so the reviewer judges evidence only. Any critical finding blocks the conclusion.
- **Portable frontmatter.** Skills use only `name` and `description` so they can be uploaded outside Claude Code. No `bin/` and no root `CLAUDE.md`.
- **Same-repo marketplace.** `.claude-plugin/marketplace.json` with `source: "./"` keeps install to two commands.
- **Bench in plain Node.js.** No dependencies, so cases are reproducible anywhere Node 18+ runs. Bugs are injected by `setup.sh` into a fresh workspace outside the repo, so the agent never sees `answer.md` or `grade.md`.
- **Custom runner, not `claude plugin eval` (yet).** `plugin eval` already compares with/without the plugin and offers `regex`, `tool_used`, `file_exists` and `llm` graders, but the bench needs a per-run workspace with an injected bug and a correctness script run afterwards. `run.sh` does that. Moving trigger-level checks (e.g. "C1 announces micro") to `evals/` is a good next step.

## Defaults chosen

| Item | Choice |
|---|---|
| License | MIT |
| `.empirical/` versioned | Yes |
| Bench language | Plain Node.js |
| Max questions per interaction in `inquiry` | 3 |

## Future (out of scope for 0.1)

- Codex / `AGENTS.md` and other harnesses.
- A "replication" skill: rerun old notebook experiments after large changes.
- Aggregated notebook metrics (refutation rate, average level per task type).
- `evals/` suite for `claude plugin eval` covering triage and trigger behavior.
