# Box foundation + Orchestrator + Advisor

Status: ready-for-agent

## What to build

Stand up the ALTER project skeleton: the box data model (a `courses/<topic-slug>/` directory whose `curriculum.md` has a defined shape), the opencode project config with the orchestrator set as the default agent, the Orchestrator agent (primary), and the Advisor agent (`all` mode). The orchestrator interviews the learner for goal, baseline, and time budget, then delegates path-building to the Advisor, which writes `curriculum.md` (destination, baseline, sequence, cut list, weekly milestones) satisfying the schema. Include the `/alter <topic>` command that boots the orchestrator, and a schema-conformance check for `curriculum.md`.

## Acceptance criteria

- [ ] `/alter <topic>` starts an interview and produces `courses/<topic-slug>/curriculum.md`.
- [ ] `curriculum.md` carries the required frontmatter (`topic`, `destination`, `baseline`, `time_budget`) and sections (`Sequence`, `Cut list`, `Milestones`).
- [ ] The Advisor can be invoked directly and delegated to by the orchestrator.
- [ ] A conformance check passes on valid Advisor output and fails on a malformed sample.

## Blocked by

None - can start immediately
