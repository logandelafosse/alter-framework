# Editor, Roommate and Orchestrator changes

Status: ready-for-agent

## What to build

- **Editor:** the learner critiques their own draft first. The Editor then says *where* a problem is and waits for a revision; it names the fix only after a revision fails. Each problem it finds becomes evidence on the related node.
- **Roommate:** asks the learner to map the current idea to an unfamiliar domain before giving its own analogy. Analogies that work become cross-course links.
- **Orchestrator:** runs the Registrar after each session. Reports the session's retrieval ratio (learner turns that produced or retrieved something vs. turns spent reading) and flags sessions that were mostly reading. Reports calibration (confidence vs. outcome). Checks a milestone off only when its nodes reach the status the milestone names. `progress.md` gains `## Calibration` and replaces `## Coverage` with status counts.

The retrieval ratio, calibration and milestone gate are pure functions with unit tests; the Orchestrator runs a script for them rather than computing them in its head.

## Acceptance criteria

- [ ] `docs/box.md` documents the new `progress.md` sections.
- [ ] A milestone can no longer be checked off with no evidence behind it.

## Blocked by

03
