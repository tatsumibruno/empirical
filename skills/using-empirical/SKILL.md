---
name: using-empirical
description: Use before starting any coding task — bug, feature, performance, integration or investigation. Triages uncertainty and picks the lightest scientific workflow (micro, standard or full) that still tests a real hypothesis, then escalates only on evidence.
---

# Using empirical

Every coding task is an experiment. Before you change code, decide how much method the task needs. Default to the lightest level; let evidence push you up.

## Invariants (all levels)

1. **Observe before asking.** Read code, docs, logs, git history; run commands. Only then consider asking the human.
2. **Question filter.** Ask only if (a) you cannot find out yourself, **and** (b) the answer changes the hypothesis or protocol, **and** (c) a wrong assumption is expensive to undo. Otherwise assume, record the assumption, continue.
3. **Assert first, and it must fail first.** Write the check before the change and run it as a baseline. If it already passes, you have not reproduced the problem.
4. **Frozen protocol.** Asserts and success criteria are recorded before the experiment. Any later change is an explicit, recorded **deviation** — never silent.
5. **Escalate on evidence.** Hypothesis refuted, or the same assert failing twice → go up one level, carrying what you learned.
6. **The oracle is a hypothesis too.** The expected result may be wrong. Check it against docs, specs and business rules.
7. **Who designs does not judge** (full level). A blind reviewer that sees only protocol and results checks the conclusion.

## Triage — answer silently

Answer on what you know **when the task arrives**, before investigating. Finding the cause while reading code does not turn a standard task into micro: a bug reported only by its symptom has an unknown cause.

1. Do I know the cause / the path?
2. Is there a cheap assert (test, command, curl, query)?
3. Is the change reversible?
4. Is there a single plausible hypothesis (no competitors)?

| Answers | Level | What you do |
|---|---|---|
| 4 × yes | **micro** | H/E/A block with baseline, one line in the notebook |
| 1–2 × no | **standard** | Experiment file: observations, one hypothesis, frozen asserts, verdict |
| 3+ × no, irreversible, or high uncertainty | **full** | Standard + competing hypotheses, bisection, blind peer review |

Details, examples and edge cases: `levels.md` in this skill folder.

## Announce in one line

As text in your first message, before any tool call, and again as the first line of your final reply:

```
empirical: micro — cause known, unit test covers it
empirical: standard — cause unknown, but test reproduces it
empirical: full — 3 competing causes, migration is irreversible
```

## Micro block

Write this in your reply (and one line in the notebook) before declaring done:

```
H: <hypothesis in one line>
E: <minimal change>
A: <command> → <expected result>
Baseline: A failed before E? ✅/❌
```

If the baseline did not fail (❌) for a bug fix, you did not reproduce the bug: escalate to standard. For a feature, the baseline is the assert failing because the behavior does not exist yet.

## Rules

- **Default is micro.** "This task is simple" is itself a hypothesis; evidence can refute it.
- **Escalate automatically** (invariant 5). Never de-escalate in the middle of an experiment.
- **Escalation can be local:** if one step of a larger task fails, only that step gets more rigor.
- **User override:** if the user explicitly asks for a level ("full mode", "just do it"), obey and record it in the notebook.
- **Negative control:** CRUD-like work with a clear spec stays micro. The method should be nearly invisible there — no ceremony, no extra questions.
- **Check the notebook first** (`.empirical/notebook.md`, if present): do not retry refuted hypotheses without new evidence.

## Skill map

| Step | Skill |
|---|---|
| Collect facts | `empirical:observing` |
| Research question, questions to the human, assumptions | `empirical:inquiry` |
| Falsifiable hypotheses | `empirical:forming-hypotheses` |
| Asserts, baseline, freeze | `empirical:designing-protocol` |
| Minimal change, run asserts | `empirical:running-experiment` |
| Verdict, deviations, next step | `empirical:analyzing-results` |
| Blind review (full) | `empirical:peer-review` |
| Record everything | `empirical:lab-notebook` |

## Red flags

- Editing code before you have announced a level.
- "Fixed" with no assert run before and after.
- Asking the human something a `grep` would have answered.
- Retrying an idea already refuted in the notebook.
- Changing the success criterion after seeing the result.

## Hand-off

- micro → do the H/E/A cycle, then `empirical:lab-notebook` to log one line.
- standard / full → `empirical:observing`.
