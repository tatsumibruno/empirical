# Deviations from the frozen protocol

- **D1 (2026-12-02):** Report formatting only: values below 0.1 now show 3 decimals (costs printed as 0.01 hid differences). No run, grader or verdict logic changed.
  Changed: `lib/report.js`
- **D2 (2026-12-02):** Store run workspaces as paths relative to the experiment folder (no absolute local paths in committed results); score resolves them. No effect on agents, graders or verdicts.
  Changed: `lib/runner.js`, `lib/score.js`
