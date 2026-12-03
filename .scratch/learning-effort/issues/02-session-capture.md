# Session capture: export verbatim logs into the box

Status: resolved

## What to build

A script that copies a finished session's verbatim log into `courses/<slug>/sessions/<session-id>.json` in one normalized shape (`{id, source, started, messages: [{id, role, text, at}]}`). Two sources: `opencode export <sessionID>` and Claude Code transcripts (`~/.claude/projects/<project>/<id>.jsonl`). Keep tool calls out of `messages`; keep user and assistant text verbatim.

## Acceptance criteria

- [x] Both sources normalize to the same shape; tested against a small fixture from each.
- [x] Running it twice on the same session writes the same file.
- [x] Nothing under `sessions/` is tracked by git.

## Blocked by

01

## Comments

Built in `templates/shared/src/learner/capture.ts` (with `capture.test.ts` and `capture-cli.test.ts`) and `scripts/capture-session.mjs`. Fixtures in `templates/shared/src/learner/fixtures/` are synthetic copies of the real structures.

Deviations and decisions:

- **opencode export goes through a temporary file.** Under Node's stdio socket, `opencode export` (1.18.30) exits before flushing and cut the real 599,290-byte export off at 146,176 bytes while still exiting 0. A shell pipe is not affected. The CLI gives opencode a file for stdout, reads it and deletes it.
- **The normalizers return `Result<Session>`**, following the parser convention in `architecture.md`, so malformed input reports errors instead of throwing.
- **The CLI checks before it writes.** It runs the exact bytes through `parseSession` first, so an invalid file never lands in `sessions/`.
- **More entries are dropped than the brief listed.** From opencode: `synthetic` and `ignored` text parts (opencode injects these, for example a file read for an `@` mention). From Claude Code: `isCompactSummary`, `isVisibleInTranscriptOnly`, `isApiErrorMessage` or `<synthetic>`-model entries, and user text that is harness output (`<task-notification>`, `<bash-stdout>`, `<bash-stderr>`, `<local-command-*>`, `<system-reminder>`). Slash-command invocations (`<command-message>...`) and `!` inputs (`<bash-input>`) are kept, because the learner typed them. Whitespace-only text parts are skipped.
- **Claude Code ids.** An assistant turn is streamed as one transcript line per content block, so its lines are grouped by API `message.id`, which becomes the message id. A user message keeps its entry `uuid`. Order is file order. Timestamps in real transcripts are not monotonic, so they are not used for ordering. `started` is the timestamp of the first main-thread user or assistant entry.
- **Session ids are restricted to `[A-Za-z0-9_-]`**, because the id names the output file.
- The gitignore criterion was already met by issue 01. `checkers.test.ts` covers it.

Not covered by an automated test: `--opencode` needs the `opencode` binary, so no test spawns it. I verified it on the real session `ses_fe405b8e3ffebd8TMQzMeDPFhY`, captured into a folder outside the repo. It gave 24 messages (8 user, 16 assistant) and identical bytes on two runs, and check-session passed. The ids match the raw export's text-bearing messages, and every source text part appears verbatim. A real Claude Code transcript gave 24 messages, and check-session passed.

