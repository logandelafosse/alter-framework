# ALTER

ALTER is "a university in a box": five AI roles — **Advisor** (path builder), **Librarian** (defense from distraction), **Tutor** (gap diagnoser), **Editor** (feedback engine), **Roommate** (perspective shifter) — sequenced by an **Orchestrator**, with shared state in a folder per learning goal. Start with `/alter <topic>`.

## The box

Every learning goal lives in `courses/<topic-slug>/`. The roles read and write these files:

- `curriculum.md` — Advisor (destination, baseline, sequence, cut list, milestones)
- `library.md` — Librarian (curated ground-truth sources)
- `notes/` — Tutor (open confusions and the next step, one file per session)
- `outputs/` — Editor (learner drafts)
- `insights.md` — Roommate (cross-domain connections)
- `lessons/` — Lesson (weekly visual explainer and quiz; HTML is rendered and gitignored)
- `progress.md` — Orchestrator (milestone tracking)
- `scenarios/` — lab fault tickets aimed at missed nodes (`build-lab-scenario` skill)
- `graph.json` — Registrar (taught ideas and the reasoning steps between them)
- `evidence.jsonl` — Registrar (how the learner answered; gitignored)
- `sessions/` — session capture (verbatim logs; gitignored)
- `time.jsonl` — clock time per session, lesson page and outside activity such as labs (gitignored)

See `docs/box.md` for the exact file schemas.

## Agent definitions

All agent, command and skill definitions live in `.agents/`. Edit them there; nothing under `.opencode/` should be edited directly.

### Agents — `.agents/agents/`

| Agent | File | Mode | Role |
|---|---|---|---|
| Orchestrator | [`alter-orchestrator.md`](.agents/agents/alter-orchestrator.md) | primary (default) | Sequences the five roles and owns `progress.md` |
| Advisor | [`advisor.md`](.agents/agents/advisor.md) | all | Writes `curriculum.md` |
| Librarian | [`librarian.md`](.agents/agents/librarian.md) | all | Writes `library.md` |
| Tutor | [`tutor.md`](.agents/agents/tutor.md) | primary | Socratic sessions → `notes/` |
| Practice | [`practice.md`](.agents/agents/practice.md) | primary | Reviews due nodes; a script chooses the next prompt |
| Probe | [`probe.md`](.agents/agents/probe.md) | primary | Finds the edge of what the learner knows before the Advisor plans |
| Lesson | [`lesson.md`](.agents/agents/lesson.md) | all | Builds a week's lesson page with the `build-lesson` skill |
| Editor | [`editor.md`](.agents/agents/editor.md) | primary | Refines drafts in `outputs/` |
| Roommate | [`roommate.md`](.agents/agents/roommate.md) | primary | Writes `insights.md` |
| Registrar | [`registrar.md`](.agents/agents/registrar.md) | all | Records a captured session in `graph.json` and `evidence.jsonl` through `scripts/merge-session.mjs` |
| Learning-app builder | [`learning-app-builder.md`](.agents/agents/learning-app-builder.md) | subagent | Builds React + Vite apps from `templates/` |

### Commands — `.agents/commands/`

- [`/alter <topic>`](.agents/commands/alter.md) — start or resume a learning session (runs the Orchestrator).
- [`/build-learning-app`](.agents/commands/build-learning-app.md) — build a learning app from a template.

### Skills — `.agents/skills/`

- [`pedagogy`](.agents/skills/pedagogy/SKILL.md) — evidence-based learning methods with citations.
- [`build-lesson`](.agents/skills/build-lesson/SKILL.md) — build a week's lesson page; the Lesson agent follows it.
- [`build-lab-scenario`](.agents/skills/build-lab-scenario/SKILL.md) — build a fault ticket on the learner's lab, aimed at what they missed, and prove it on the FortiGate.
- [`notebooklm-export`](.agents/skills/notebooklm-export/SKILL.md) — export the library as one NotebookLM-ready note.

### How tools load them

- **opencode** reads skills from `.agents/skills/` natively. It only reads agents and commands from `.opencode/`, so `.opencode/agents` and `.opencode/commands` are symlinks into `.agents/`. `opencode.json` sets the Orchestrator as the default agent and loads this file as instructions. Restart opencode after adding or changing definitions; it doesn't hot-reload.
- **Claude Code** reads skills from `.claude/skills`, a symlink to `.agents/skills`.
- On Windows, git symlinks need `core.symlinks=true` (and Developer Mode); otherwise copy the directories.

## Agent skills

### Issue tracker

Issues and specs live as markdown files under `.scratch/`, one feature per directory. See `docs/agents/issue-tracker.md`.

### Triage labels

Five canonical labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context layout: `CONTEXT.md` at the repo root plus `docs/adr/`. See `docs/agents/domain.md`.
