# Registrar: extract nodes, links and evidence from a session

Status: ready-for-agent

## What to build

A new agent, the Registrar, in `.agents/agents/registrar.md` (mode `all`). It never edits `graph.json` or `evidence.jsonl` directly. It writes a proposal for one session, and a pure, tested merge function (`scripts/merge-session.mjs`) applies it, so idempotency is guaranteed by code. Given a captured session and the course's current `graph.json`, the proposal:

1. Reuses existing node ids when the session restates a known idea, and creates new nodes only for new ones.
2. Writes a link only where the session shows a reasoning step (premises → conclusion), including links to other courses' nodes.
3. Writes one evidence line per answer the learner gave, using the thinking and confidence captured in the turn (issue 04).
4. Is idempotent per session (see `extracted` in the spec), then runs both checkers until they pass.

The Orchestrator runs it at the end of every Tutor, practice or Editor session.

## Acceptance criteria

- [ ] Re-running on the same session leaves `graph.json` and `evidence.jsonl` unchanged.
- [ ] Re-running after the log changes replaces that session's contributions only.
- [ ] Every node, link and evidence line points to a message that exists in the log.
- [ ] The merge function is unit-tested: applying a proposal twice equals applying it once; a changed proposal replaces only that session's contributions.
- [ ] Tested on one real session from an existing course.

## Blocked by

01, 02
