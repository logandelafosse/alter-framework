# ALTER

ALTER is "a university in a box": five AI roles — **Advisor** (path builder), **Librarian** (defense from distraction), **Tutor** (gap diagnoser), **Editor** (feedback engine), **Roommate** (perspective shifter) — sequenced by an **Orchestrator**, with shared state in a folder per learning goal. Start with `/alter <topic>`.

## The box

Every learning goal lives in `courses/<topic-slug>/`. The roles read and write these files:

- `curriculum.md` — Advisor (destination, baseline, sequence, cut list, milestones)
- `library.md` — Librarian (curated ground-truth sources)
- `notes/` — Tutor (Socratic session logs)
- `outputs/` — Editor (learner drafts)
- `insights.md` — Roommate (cross-domain connections)
- `progress.md` — Orchestrator (milestone tracking)

See `docs/box.md` for the exact file schemas.

## Agent skills

### Issue tracker

Issues and specs live as markdown files under `.scratch/`, one feature per directory. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `CONTEXT.md` at the repo root plus `docs/adr/`. See `docs/agents/domain.md`.
