# scientific-method (example plugin)

Skills that make a coding agent follow the scientific method: observe before asking, ask only what matters, write falsifiable hypotheses, freeze the success criteria before changing code, run the smallest experiment, record results in a lab notebook (`.empirical/`). Levels: micro, standard, full.

This plugin was the first subject measured with [empirical](../../../README.md). Across 12 one-shot cases, an interactive scenario and two models, it **did not improve correctness** over plain Claude Code and cost 1.4–5.6× more (see [`results/`](../../../results/)). It is kept as a reference subject and as an example of a plugin layout that works on four harnesses.

## Install

Claude Code:

```bash
claude plugin marketplace add tatsumibruno/empirical
claude plugin install scientific-method@tatsumibruno-empirical
```

Codex, Copilot, Pi (per project or per user):

```bash
./install.sh --agent codex --dir /path/to/project
./install.sh --agent copilot --dir /path/to/project
./install.sh --agent pi --scope user
```

`scripts/check-portable.sh` checks that the skills stay portable across the four harnesses.
