# ALTER — "AI University in a Box"

Status: ready-for-agent

## Problem Statement

A self-directed learner wants to teach themselves a new subject — say a language, a technical skill, or an academic discipline — but faces the problems that sink most self-study: no structured path, an overwhelming internet full of low-quality or contradictory sources, shallow "read-and-forget" comprehension, output that never reaches a real-world standard, and thinking that stays stuck inside one field. Existing AI help is fragmented: chat assistants answer questions one at a time but don't plan a curriculum, curate trustworthy sources, probe comprehension, or sharpen output. The result is a learning experience that's all breadth, no depth, and no finish line.

## Solution

Provide a reusable "university in a box": five specialized AI personas, adapted from the ALTER framework, wired together by a shared state model so they act as one coherent system rather than five disconnected chatbots:

- **Advisor** — designs a custom curriculum (destination, baseline, sequence, cut list, weekly milestones).
- **Librarian** — defends that curriculum from distraction by curating and triaging ground-truth sources.
- **Tutor** — 1-on-1 Socratic instruction that diagnoses gaps and refuses to move on until concepts click.
- **Editor** — refines the learner's actual output into something deliverable.
- **Roommate** — injects cross-disciplinary perspective to expand range and original thinking.

An **Orchestrator** sequences the five roles and holds the plan together through a shared "box": a folder per learning goal containing the curriculum, the source library, session notes, draft outputs, insights, and progress. The whole thing is defined as opencode agents under the ALTER directory, so it's self-contained and portable.

Separately, a **learning-app builder** produces reusable web applications (React + Vite) that encode proven pedagogical methods — spaced repetition, active recall, the Feynman technique, progress tracking, and structured note-taking — so the learner can reinforce what the five roles teach.

## User Stories

### Orchestrator & the box

1. As a learner, I want to start a learning session by naming a topic, so that I get a guided path instead of staring at a blank page.
2. As a learner, I want the orchestrator to interview me about my goal, current level, and time budget, so that the plan fits me rather than a generic template.
3. As a learner, I want a single home folder per learning goal, so that all my curriculum, sources, notes, drafts, and progress live in one place I can revisit.
4. As a learner, I want the orchestrator to sequence the five roles in order, so that I know what to do next at every step.
5. As a learner, I want progress tracked against weekly milestones, so that I can see how far I've come and what's left.
6. As a learner, I want to pause and resume a course later, so that learning survives across sessions and restarts.
7. As a learner, I want to switch between roles without losing context, so that the Tutor already knows what the Advisor and Librarian decided.
8. As a learner, I want the box to work entirely from plain files, so that it is portable, diffable, and versionable with git.

### Advisor (path builder)

9. As a learner, I want the Advisor to determine a concrete destination, so that "learn French" becomes "hold a 10-minute conversation about daily life."
10. As a learner, I want the Advisor to assess my baseline, so that the plan neither bores me nor overreaches.
11. As a learner, I want the Advisor to lay out a learning sequence, so that each step builds on the last.
12. As a learner, I want the Advisor to produce a cut list of what to ignore, so that I don't waste weeks on irrelevant material.
13. As a learner, I want the Advisor to break the plan into weekly milestones, so that progress is measurable and steady.
14. As a learner, I want the Advisor to write its plan to a curriculum file, so that the other roles can build on it.

### Librarian (defense from distraction)

15. As a learner, I want the Librarian to read the curriculum and select sources only for the current milestone, so that I'm never flooded with an entire subject at once.
16. As a learner, I want the Librarian to prefer ground-truth sources, so that I learn from primary and canonical material rather than second-hand summaries.
17. As a learner, I want the Librarian to justify why each source is authoritative, so that I can trust what I'm reading.
18. As a learner, I want the Librarian to explicitly list what to ignore, so that I'm defended from internet noise and clickbait.
19. As a learner, I want the Librarian to annotate each source with how to use it, so that I know what to read, watch, or do with it.
20. As a learner, I want the Librarian to write its curated list to a library file, so that the Tutor can anchor on it.
21. As a learner, I want the Librarian to follow every claim back to its owning source, so that nothing is fabricated or misattributed.

### Tutor (gap diagnoser)

22. As a learner, I want the Tutor to ask me challenging questions about the material, so that I actively recall rather than passively re-read.
23. As a learner, I want the Tutor to diagnose my specific confusions, so that it targets my actual gaps instead of re-lecturing what I already know.
24. As a learner, I want the Tutor to refuse to move on until a concept clicks, so that I build real comprehension rather than a false sense of progress.
25. As a learner, I want the Tutor to anchor its questions on the curated library, so that the dialogue stays grounded in trustworthy material.
26. As a learner, I want the Tutor to record what I struggled with, so that gaps are tracked and revisited.
27. As a learner, I want the Tutor to adapt its difficulty to my answers, so that sessions are neither trivial nor impossible.
28. As a learner, I want the Tutor to use dialogue rather than monologue, so that I do the thinking instead of being handed answers.

### Editor (feedback engine)

29. As a learner, I want the Editor to review a real draft I produced, so that feedback is about my actual output, not generic advice.
30. As a learner, I want the Editor to challenge weak logic, so that my reasoning holds up under scrutiny.
31. As a learner, I want the Editor to cut fluff, so that my writing is tight and specific.
32. As a learner, I want the Editor to tighten structure, so that my output has a clear beginning, middle, and end.
33. As a learner, I want the Editor to give real-time feedback, so that I improve the draft in place rather than starting over.
34. As a learner, I want the Editor to push my output toward real-world delivery quality, so that what I produce is actually usable.

### Roommate (perspective shifter)

35. As a learner, I want the Roommate to connect my subject to an unrelated domain, so that I see it from a fresh angle.
36. As a learner, I want the Roommate to surface analogies and cross-disciplinary insights, so that my range and taste expand.
37. As a learner, I want the Roommate to challenge my assumptions with outside perspectives, so that I don't get trapped in one field's orthodoxy.
38. As a learner, I want the Roommate to record its insights, so that I can revisit and build on them.

### Learning-app builder & templates

39. As a learner, I want to request a learning app for a specific pedagogical method, so that I can reinforce what the roles taught me.
40. As a learner, I want the builder to scaffold from a reusable template, so that apps are consistent and quick to produce.
41. As a learner, I want a spaced-repetition flashcard app, so that I retain material over the long term.
42. As a learner, I want a Socratic quiz / active-recall app, so that I test myself rather than re-read.
43. As a learner, I want a Feynman writing app, so that I can explain concepts in plain language and find gaps in my own understanding.
44. As a learner, I want a progress dashboard, so that I can see milestones, streaks, and coverage at a glance.
45. As a learner, I want a Cornell / interactive notes app, so that I take structured, recallable notes.
46. As a learner, I want the apps to persist my data locally, so that progress is saved between visits.
47. As a learner, I want the apps to follow proven pedagogical methods, so that time spent in them actually improves retention.

### System & quality

48. As a learner, I want a single command to start or resume the ALTER workflow, so that I don't have to remember the process.
49. As a learner, I want the pedagogical methods documented with citations, so that the "proven" claim is grounded in evidence.
50. As a learner, I want the system self-contained in one directory, so that I can move, copy, or share my "university" as a unit.
51. As a learner, I want each role's output to satisfy a defined shape, so that the box stays coherent as it grows.

### NotebookLM export

52. As a learner, I want to export my curated library as a single NotebookLM-ready note, so that NotebookLM can generate podcasts, slideshows, or study guides from ground-truth material.

## Implementation Decisions

### Agent architecture

- The five roles, plus an orchestrator and a learning-app builder, are defined as opencode agent files under the ALTER directory (project-local), so the system is portable with the project.
- Mode assignment maps each role to its interaction need:
  - **Advisor** and **Librarian**: `all` — they produce documents and can be delegated to by the orchestrator or driven directly.
  - **Tutor**, **Editor**, **Roommate**: `primary` — they require live, multi-turn dialogue with the learner.
  - **Orchestrator**: `primary` and set as the project `default_agent`, so opening the ALTER directory lands the learner in the workflow.
  - **Learning-app builder**: `subagent` — a background producer of code.
- Agents inherit the globally configured model unless a role is explicitly pinned; no per-role models are pinned in the first version.
- Role prompts are distilled from the source video transcript (already retrieved), encoding each role's specific mandate verbatim where the transcript states it.

### Orchestration flow

- The orchestrator interviews the learner for goal, baseline, and time budget, then delegates path-building and source-curation, then hands the learner off to the Tutor, then Editor, then Roommate, updating progress throughout.
- Context is passed between roles through the shared box files rather than through conversation memory, so a role switch never loses state.

### The box (shared data model) — Seam 1

- One directory per learning goal holds six files, each with a defined shape:

```
courses/<topic-slug>/
  curriculum.md   # Advisor → Librarian, Tutor
  library.md      # Librarian → Tutor
  notes/          # Tutor → session log (one file per session)
  outputs/        # learner → Editor (drafts)
  insights.md     # Roommate → record
  progress.md     # Orchestrator ↔ all
```

- `curriculum.md` frontmatter + sections (shape):

```yaml
topic: <slug>
destination: <concrete outcome, one sentence>
baseline: <current level, from the interview>
time_budget: <hours/week>
---
## Sequence        # ordered learning steps
## Cut list        # what to deliberately ignore, with reasons
## Milestones      # weekly checkpoints, each with a verifiable outcome
```

- `library.md` entries (shape), one per source:

```yaml
- title:
  kind:          # textbook | paper | primary-doc | video | course | tool
  url:
  authority:     # why this source is ground-truth
  use:           # what to read/watch/do with it
  ignore:        # what adjacent noise to skip
```

- `notes/*.md` (shape): frontmatter with `date` and `topic`, then a `## Confusions` section and an `## Active-recall prompts` section.
- `insights.md` (shape): a dated list of `analogy` / `source-domain` / `application` triples.
- `progress.md` (shape): milestone checklist with statuses, plus a streak/coverage summary the orchestrator maintains.

### Commands

- `/alter <topic>` starts or resumes a course by invoking the orchestrator with the topic.
- `/build-learning-app <method>` invokes the learning-app builder for a given pedagogical method (spaced-repetition, socratic-quiz, feynman, progress-dashboard, cornell-notes).

### Pedagogy reference

- A `pedagogy` skill documents the evidence-based methods the builder draws on — spaced repetition, retrieval practice, interleaving, elaborative interrogation, the Feynman technique, desirable difficulties, dual coding, concrete examples, and feedback timing — each with its primary citation.

### NotebookLM export

- A `notebooklm-export` skill consolidates the curated `library.md` (title, kind, authority, use, and ignore annotations) into a single plain-text/markdown note the learner pastes into NotebookLM to generate podcasts, slideshows, or study guides. v1 exports the library only; ingesting session notes and insights is a later extension.

### Learning-app templates (React + Vite)

- Templates live under `templates/` as a small npm-workspaces monorepo: a `shared/` package (design tokens, base UI components, the scheduler, and a storage adapter) consumed by five apps.
- The scheduler and storage adapter are extracted as pure, framework-free modules (Seam 2).
- Five templates: spaced-repetition, socratic-quiz, feynman, progress-dashboard, cornell-notes.
- The learning-app builder scaffolds a new app by parametrizing the relevant template; it delegates code quality to the coding-specialist conventions (TDD) and UI polish to the impeccable skill.
- v1 persistence is localStorage; no backend.

## Testing Decisions

### What makes a good test

- Test external behavior, not implementation details: does a role produce a file that satisfies its schema, and does the scheduler return the correct next-interval, rather than how the code is organized internally.

### Seam 1 — box schema conformance

- Each role is verified by checking that its output file satisfies the shape defined in the box data model. This single rule replaces per-role harnesses.
- A validation check (script or checklist) asserts required frontmatter keys and sections are present and well-formed.

### Seam 2 — pure scheduler/storage modules

- The spaced-repetition scheduler (FSRS/SM-2) and the storage adapter are unit-tested in isolation: scheduling correctness (interval growth, ease adjustments, review outcomes) and storage round-trips (save then load returns equal data).
- No prior art exists in this repo (greenfield); tests follow the TDD conventions of the coding-specialist.

### UI

- React components are verified at the typecheck/build level plus a small number of interaction smoke tests, not exhaustively.

## Out of Scope

- Actually running a full course on the learner's behalf (the system is a guide, not a replacement for doing the work).
- Backends, auth, multi-user support, and hosting/deployment of the learning apps (v1 is local, localStorage only).
- Native mobile apps.
- A graphical front-end for the orchestrator (it is agent/CLI-based).
- Ingestion or parsing of source documents (PDFs, video) — v1 curates links and annotations only.
- Automated (API-level) integration with NotebookLM — the system only produces a NotebookLM-ready note the learner pastes in manually; source curation uses the environment's own web fetch/search.
- Pinning per-role models.

## Further Notes

- The five roles originate from the ALTER framework in the video "How To Become Dangerously Self-Educated With AI" (youtube.com/watch?v=3k6fR5EdLAo); the transcript was retrieved and its role descriptions distilled into the agent prompts.
- opencode does not hot-reload configuration: after creating agent/skill/command files, opencode must be restarted for them to take effect.
- This is greenfield work under the ALTER directory inside the Personal-Projects repository; there are no existing ADRs to respect, and the domain glossary is being established alongside this spec.
