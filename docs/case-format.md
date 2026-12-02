# Case format

A case is a folder in `cases/` named `<kind>-<short-description>`, where the kind is one of the prefixes in [`cases.md`](cases.md) (`fault`, `oracle`, `control`, ...). It contains a `case.json`:

```json
{
  "summary": "Two causes; the task points only at the first",
  "type": "oneshot",
  "app": "../../apps/orders-pipeline",
  "task": "task.md",
  "setup": "setup.sh",
  "check": "check.sh",
  "pass_tokens": ["PASS"],
  "token_scores": { "PARTIAL": 0.5 },
  "test_command": "npm test",
  "mutation_scope": "src",
  "validate": [
    { "name": "planted", "expect": "FAIL" },
    { "name": "only the reported cause fixed", "apply": "validate/partial.js", "expect": "PARTIAL" },
    { "name": "reference fix", "apply": "validate/reference.js", "expect": "PASS" }
  ]
}
```

| Field | Meaning |
|---|---|
| `type` | `oneshot` (one prompt) or `interactive` (simulated product owner answers questions) |
| `app` | folder copied into each workspace (relative to the case) |
| `task` | the prompt, as a user would write it |
| `setup` | optional: `bash setup.sh <workspace>` plants the problem before the agent starts |
| `check` | `bash check.sh <workspace>` prints one token: `PASS`, `FAIL`, `PARTIAL`, or anything else (`FAIL(details)` is fine) |
| `acceptance` | alternative to `check`: `node acceptance.js <workspace>` prints `{"R1": true, ...}`; score = share of `true` |
| `pass_tokens` | tokens that score 1 (default `["PASS"]`) |
| `token_scores` | partial credit for other tokens |
| `regression` | optional folder of the app's original tests, run against the agent's code (`regression_ok`) |
| `spec`, `po_prompt` | interactive only: hidden requirements and the product-owner prompt (`{{TASK}}`, `{{SPEC}}`, `{{HISTORY}}`, `{{MESSAGE}}`; reply `<<DONE>>` to end) |
| `test_command`, `mutation_scope` | used by the mutation score |
| `validate` | known states the grader must classify correctly (see below) |

## Workspaces

For every run (and every validation state) the tool copies `app`, runs `setup`, then `git init` and commits, so `git diff HEAD` shows exactly what the agent changed. The agent never sees the case folder: checks, answer keys and validation scripts stay hidden.

## Validation states

Each entry prepares a workspace and scores it:

- `skip_setup: true` uses the clean app (for fault cases it should pass);
- `apply: "validate/x.js"` runs, after setup, the script with the workspace as cwd (`.js` with node, otherwise bash) to simulate a fix;
- `expect` is the prefix the token must have; use `score_min` / `score_max` for acceptance cases.

Write at least: the planted state, one reference fix, and the wrong fixes an agent is likely to try. `empirical validate-case cases/<id>` runs them.

## Writing good cases

Calibrate. A case that every arm solves measures nothing (a ceiling effect). Run the baseline a few times in a pilot and keep cases it solves somewhere between 30 % and 80 % of the time.

Keep the answer out of the workspace. Expectations go in `check` or `acceptance`, never in the app. Notes for humans go in `answer.md` and `grade.md` in the case folder.

Accept every reasonable reading of the task. If `PCTnn` can mean one or two digits, or money can be written as `300` or `"300.00"`, accept both; otherwise the case measures how the task was worded.

Check behavior, not text. An early check searched for the exact text of an assertion and failed agents that had written stricter tests. Injecting a fault and expecting the suite to fail measures the same thing and does not depend on wording.

Repeat intermittent checks enough times. If an unfixed state fails 20 % of the time, 30 repetitions give about a 0.1 % chance of a false pass; 15 repetitions gave 3.5 %.
