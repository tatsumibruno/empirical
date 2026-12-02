---
name: lab-notebook
description: Use to record or consult experiments in the project's lab notebook (.empirical/) — log a micro cycle, open or update an EXP-NNN experiment file, or check whether a hypothesis was already refuted before proposing it again.
---

# Lab notebook

The notebook is the project's memory of what was tried, what was assumed, and what the evidence said — including failures. It lives in the user's project, not in the plugin.

## Layout

```
.empirical/
├── notebook.md                 # index: one line per micro cycle or experiment
└── experiments/
    └── NNN-slug.md             # one file per standard/full experiment
```

- Create `.empirical/` on first use. Copy the templates from this skill's `templates/` folder (`notebook.md`, `experiment.md`).
- `.empirical/` is meant to be **versioned** with the code. Do not add it to `.gitignore` unless the user asks.
- Number experiments sequentially (`001`, `002`, …). The slug is a few kebab-case words.

## Before hypothesizing — consult

1. Read `.empirical/notebook.md` if it exists.
2. Search for related experiments (same module, same symptom): `grep -ril "<keyword>" .empirical/`.
3. A hypothesis with verdict `refuted` may only be retried with **new evidence**; state that evidence explicitly.

## Logging a micro cycle

Append one line to the index table:

```
| 2026-12-02 | micro | Adding createdAt to serializer exposes it | confirmed | — |
```

## Logging a standard/full experiment

1. Copy `templates/experiment.md` to `.empirical/experiments/NNN-slug.md`.
2. Fill sections in order as the other skills run; update `Status` as you go: `draft → frozen → run → concluded`.
3. Add (or update) the index line with the verdict and a relative link: `[EXP-003](experiments/003-missing-orders.md)`.

## Rules

- Write facts with their source. Write assumptions with why they were safe.
- Never delete or rewrite a concluded experiment. Corrections go in a new experiment that references the old one.
- Refuted results are as valuable as confirmed ones. Log them with the evidence.
- Keep secrets and personal data out. Anonymize sample data.

## Red flags

- Concluding an experiment that has no index line.
- Editing the frozen Protocol section after `Status: frozen` without a Deviation entry.
- Proposing a hypothesis the notebook already marks as refuted, without new evidence.

## Hand-off

Return to whichever skill called you. After a concluded experiment, triage the next task with `empirical:using-empirical`.
