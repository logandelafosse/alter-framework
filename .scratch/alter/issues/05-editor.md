# Editor

Status: ready-for-agent

## What to build

The Editor agent (`primary` mode) — a feedback engine. It reviews a real draft the learner produced in `outputs/`, challenges weak logic, eliminates fluff, tightens structure, and provides iterative real-time feedback to raise the draft toward real-world delivery quality.

## Acceptance criteria

- [ ] Given a draft in `outputs/`, returns specific, actionable, line-level feedback.
- [ ] Challenges logic, cuts fluff, and tightens structure.
- [ ] Operates on the draft in place across iterative rounds.

## Blocked by

- 01-box-orchestrator-advisor
