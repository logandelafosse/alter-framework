# Session capture: support OpenCode 2

Status: resolved

## What is wrong

OpenCode updated itself from 1.18.30 to 2.4.4 on 2026-12-03, during the issue 03 verification runs. `scripts/capture-session.mjs --opencode <id>` no longer works:

- `opencode export <id>` is gone. It fails with `Unexpected positional argument`. The command is now `opencode session export <id>`.
- The export has a new shape, so `fromOpencode` rejects every message. In 1.x each message was `{ info: { id, role, time }, parts: [...] }`. In 2.x it is flat: `{ id, time: { created }, text, type }`, where `type` is `user`, `assistant` or `system`. A real session that gave 24 text messages under 1.x exports 58 entries under 2.x, so one turn may now span several entries.
- `opencode run` lost `--dir`. It runs in the current directory, which matters for the agent evals (issue 10).

Until this is fixed, the Orchestrator's capture step fails for every new opencode session, and the Registrar has nothing to read.

## What to build

- Call `opencode session export` when the installed opencode is 2.x, keeping the 1.x path while both exist.
- A `fromOpencode2` normalizer, test-first, on a synthetic fixture copied from the 2.x structure. Decide how entries group into turns, and keep message ids stable, since graph sources and evidence refs point at them.
- Re-verify on a real session, as issue 02 did.

## Comments

- 2026-12-03: OpenCode here is 2.4.4. `opencode --version` prints `opencode v2.4.4`, so the version parser cannot anchor at the start of the string. A real export of `ses_dc1ce13a3ffeP6Z0kLb6nWRXQy` is still `{ info, messages }`, but assistant entries use a `content` array (reasoning, tool, text), not a `text` string. `fromOpencode2` keeps text parts, drops reasoning and tool parts, and groups consecutive same-role text under the first entry id. `node scripts/capture-session.mjs --opencode ses_dc1ce13a3ffeP6Z0kLb6nWRXQy` wrote 2 messages. `opencode run` no longer documents `--dir`; evals must set cwd.

## Blocked by

02
