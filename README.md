# ALTER — AI University in a Box

A self-contained system of AI agents for self-directed learning, built on the ALTER framework:

- **A — Advisor**: path builder — designs a custom curriculum (destination, baseline, sequence, cut list, milestones).
- **L — Librarian**: defense from distraction — curates and triages ground-truth sources.
- **T — Tutor**: gap diagnoser — Socratic 1-on-1 that refuses to move on until concepts click.
- **E — Editor**: feedback engine — refines your actual output toward real-world delivery.
- **R — Roommate**: perspective shifter — cross-disciplinary insights to expand range and original thinking.

An **Orchestrator** sequences the five roles and holds state in a shared "box" (a folder per learning goal). A **learning-app builder** additionally generates reusable React + Vite web apps that encode proven pedagogical methods (spaced repetition, active recall, the Feynman technique, progress tracking, Cornell notes).

## Layout

- `.agents/` — agent, command and skill definitions (see `AGENTS.md`); `.opencode/` holds symlinks so opencode loads them
- `templates/` — the reusable learning apps (to be added)
- `courses/` — one folder per learning goal ("the box" state)
- `.scratch/alter/` — spec + implementation issues
- `docs/agents/` — issue-tracker / triage-label / domain-doc conventions
- `docs/design-system-prompt.md` — the prompt to paste into Claude Design

## Status

See `.scratch/alter/spec.md` for the full spec and `.scratch/alter/issues/` for the implementation tickets.
