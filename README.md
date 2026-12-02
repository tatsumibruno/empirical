# empirical

**Scientific-method skills for coding agents.**

Coding agents rarely fail for lack of capability. They fail for lack of method: they assume the cause, fix the symptom, declare success with a different check than the one that mattered, and retry ideas that already failed.

`empirical` makes the agent work like a careful experimenter:

```
Observe → Ask (only what matters) → Hypothesis → Protocol (frozen) → Experiment → Analysis
   ↑                                                                                 │
   └──────────────────────── refuted: go back with what you learned ─────────────────┘
                              (everything recorded in the lab notebook)
```

What sets it apart:

1. **Falsifiable hypotheses** — "If X, then Y, measured by Z. Refuted if W."
2. **Protocol frozen before code** — success criteria cannot move after the result is known; any change is a recorded deviation.
3. **Persistent lab notebook** — hypotheses, assumptions and results (refuted ones too) live in `.empirical/` in your project.
4. **Rigor proportional to uncertainty** — a minimal flow by default, escalating only on evidence.

## Install

| Agent | Status |
|---|---|
| Claude Code | Supported and benchmarked |
| OpenAI Codex CLI | Installable; **not tested yet** |
| GitHub Copilot (CLI, VS Code agent mode) | Installable; **not tested yet** |
| Pi | Installable; **not tested yet** |

Every agent gets the same skills (`SKILL.md` with only `name` and `description`) and the same short bootstrap (`skills/using-empirical/bootstrap.md`), which makes the agent triage each coding task before touching code.

### Claude Code

```bash
claude plugin marketplace add tatsumibruno/empirical
claude plugin install empirical@tatsumibruno-empirical
```

The bootstrap comes from a `SessionStart` hook. To try it from a local clone without installing: `claude --plugin-dir /path/to/empirical`.

### Codex, Copilot, Pi

Clone the repo and run `install.sh` for your agent, either per project or for your user:

```bash
git clone https://github.com/tatsumibruno/empirical.git
./empirical/install.sh --agent codex --dir /path/to/project
./empirical/install.sh --agent copilot --dir /path/to/project
./empirical/install.sh --agent pi --scope user
```

| Agent | Skills go to (project / user) | Bootstrap goes to (project / user) |
|---|---|---|
| codex | `.agents/skills/` / `~/.agents/skills/` | `AGENTS.md` / `~/.codex/AGENTS.md` |
| copilot | `.github/skills/` / `~/.copilot/skills/` | `.github/copilot-instructions.md` / `~/.copilot/copilot-instructions.md` |
| pi | `.agents/skills/` / `~/.pi/agent/skills/` | `AGENTS.md` / `~/.pi/agent/AGENTS.md` |

The bootstrap is written between `<!-- empirical:begin -->` and `<!-- empirical:end -->`; the rest of the file is left alone. Re-run to update; add `--uninstall` to remove.

Differences outside Claude Code:
- **Blind peer review** (full level) uses a generic subagent on Codex and Copilot. Pi has no subagents, so the skill asks for a separate fresh `pi -p` session with read-only tools.
- **Invoking a skill by hand:** `$using-empirical` (Codex), `/using-empirical` (Copilot), `/skill:using-empirical` (Pi).

## Levels

Before changing code the agent answers four questions silently: Do I know the cause? Is there a cheap assert? Is the change reversible? Is there a single plausible hypothesis?

| Level | When | Flow |
|---|---|---|
| **micro** | 4 × yes | H/E/A block with a baseline, one notebook line |
| **standard** | 1–2 × no | Experiment file: observations, one hypothesis, frozen asserts, verdict |
| **full** | 3+ × no, irreversible, or high uncertainty | Standard + competing hypotheses, bisection, blind peer review |

It starts at micro and escalates when a hypothesis is refuted or an assert fails twice. Simple, well-specified work stays micro, with no ceremony.

### micro example

```
empirical: micro — cause known, unit test covers it
H: Pagination skips the last item because the loop uses `< size - 1`
E: change the bound to `< size`
A: npm test -- page.test.js → "includes last item" passes
Baseline: A failed before E? ✅
```

### standard example

`.empirical/experiments/003-missing-orders.md`, abridged:

```markdown
# EXP-003: Orders missing between parse and persist
Level: standard · Status: concluded · Date: 2026-12-02

## Research question
Why do orders with an empty `coupon` disappear before persist?

## Observations
- upload=32, parse=32, rules=8, persist=8 — stage logs, `npm start`
- rules.js:18 filters rows with any empty value — added in a1b2c3d

## Hypotheses
- H1: If the "drop malformed rows" filter removes rows with empty optional fields,
  then removing it yields rules=29, measured by stage logs. Refuted if rules stays at 8.

## Protocol (frozen at 9f8e7d6)
- Experiment type: incremental
- Asserts: [binary] `npm start 2>&1 | grep 'stage=rules rows=29'` → match
- Baseline: no match (rules=8)

## Results
Baseline: stage=rules rows=8 · After: stage=rules rows=29

## Deviations from protocol
None

## Verdict
- Verdict: confirmed
- Learnings: required-field validation already logs rejections; the extra filter was silent.
```

## Skills

| Skill | Role |
|---|---|
| `using-empirical` | Orchestrator: triage, levels, escalation |
| `observing` | Collect facts with sources before asking or hypothesizing |
| `inquiry` | Research question; ask the human only what passes a strict filter |
| `forming-hypotheses` | Falsifiable hypotheses, competing ones, and the "expected result is wrong" hypothesis |
| `designing-protocol` | Binary / threshold / observational asserts, baseline, bisection, freeze |
| `running-experiment` | Minimal change, same asserts, raw results |
| `analyzing-results` | Verdict, deviations, rerun all checkpoints |
| `peer-review` | Blind review by the `blind-reviewer` agent (full level) |
| `lab-notebook` | `.empirical/notebook.md` and `experiments/NNN-slug.md` |

## Bench

`bench/` checks the method with the method: a small Node.js pipeline (`upload → parse → rules → persist`) with planted bugs, run with and without the plugin. See [`bench/README.md`](bench/README.md) and [`bench/RESULTS.md`](bench/RESULTS.md).

## Design

Decisions and reasoning: [`docs/design.md`](docs/design.md).

## License

MIT
