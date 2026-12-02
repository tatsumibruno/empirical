# Harnesses

The adapter for each agent CLI lives in `lib/harness.js`. Executables default to `claude`, `codex`, `copilot`, `pi`; override with `"bins": { "claude": "/path" }` in `experiment.json` or `EMPIRICAL_<NAME>_BIN`.

## Loading the plugin under test

| Arm field | Effect |
|---|---|
| `plugin_dir` | Claude Code: passed as `--plugin-dir` on every turn |
| `install` | any harness: a shell command run in the fresh workspace before the agent starts; `{ws}` and `{plugin_dir}` are replaced. The result is committed, so it does not show up in the agent's diff |

Examples:

```json
{ "name": "scientific-method", "plugin_dir": "../../examples/plugins/scientific-method",
  "install": "{plugin_dir}/install.sh --agent codex --dir {ws}" }
{ "name": "my-skills", "install": "mkdir -p {ws}/.agents/skills && cp -R ~/src/my-skills/skills/. {ws}/.agents/skills/" }
```

## Claude Code (`claude`) — tested

- Turn: `claude -p <prompt> --output-format stream-json --verbose --permission-mode acceptEdits --allowedTools <list> [--model] [--plugin-dir] [--resume <session>]`.
- Reads session id, final text, cost, turns and loaded skills from the stream.
- Interactive cases: supported (`--resume`).
- Tools: `allowed_tools` in `experiment.json` overrides the default list (file tools, Skill, Agent, TodoWrite and a set of read-mostly shell commands).

## Codex CLI (`codex`) — not tested

- Turn: `codex exec --json --sandbox workspace-write [-m model] <prompt>`; the final message is read best-effort from the JSON events.
- No cost reported; interactive cases not supported yet (needs `codex exec resume`).

## GitHub Copilot CLI (`copilot`) — not tested

- Turn: `copilot -p <prompt> --allow-all-tools --no-ask-user [--model]`; stdout is the final text. Workspaces are throwaway copies, which is why all tools are allowed.
- No cost reported; interactive cases not supported yet.

## Pi (`pi`) — not tested

- Turn: `pi --mode json [--model] <prompt>`; final text read best-effort from the JSON events.
- No cost reported; interactive cases not supported yet. Pi has no subagents.

## `command` — for tests and custom agents

Runs `arm.command` (or `x.command`) with `{ws}` and `{prompt_file}` replaced. `fake_cost` sets a cost per run. `test/e2e.test.js` uses it to run the whole flow without a model.

## Adding a harness

Add a case to `makeTurn` in `lib/harness.js` that returns `{ sessionId, text, cost, turns, error, skills, raw }` for a prompt (and, to support interactive cases, resumes `sessionId`), then set `SUPPORTS_INTERACTIVE`. Run a pilot and read the transcripts before trusting it.
