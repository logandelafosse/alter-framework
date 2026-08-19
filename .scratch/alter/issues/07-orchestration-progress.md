# Orchestration loop + progress tracking

Status: ready-for-agent

## What to build

The full orchestration loop: the orchestrator sequences Advisor → Librarian → Tutor → Editor → Roommate, hands the learner off between the interactive roles, and maintains `progress.md` (a milestone checklist with statuses plus a streak/coverage summary). Context passes between roles through the box files so a role switch never loses state.

## Acceptance criteria

- [ ] Running the workflow end-to-end on a sample topic sequences all five roles in order.
- [ ] `progress.md` reflects milestone status and updates as milestones complete.
- [ ] Switching from one role to another does not lose curriculum/library context.

## Blocked by

- 01-box-orchestrator-advisor
- 02-librarian
- 04-tutor
- 05-editor
- 06-roommate
