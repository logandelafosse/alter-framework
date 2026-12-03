# Session capture: export verbatim logs into the box

Status: ready-for-agent

## What to build

A script that copies a finished session's verbatim log into `courses/<slug>/sessions/<session-id>.json` in one normalized shape (`{id, source, started, messages: [{id, role, text, at}]}`). Two sources: `opencode export <sessionID>` and Claude Code transcripts (`~/.claude/projects/<project>/<id>.jsonl`). Keep tool calls out of `messages`; keep user and assistant text verbatim.

## Acceptance criteria

- [ ] Both sources normalize to the same shape; tested against a small fixture from each.
- [ ] Running it twice on the same session writes the same file.
- [ ] Nothing under `sessions/` is tracked by git.

## Blocked by

01
