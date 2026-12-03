# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

React + Vite, organized as an npm-workspaces monorepo under `templates/` with a `shared/` package (design tokens, base UI components, a framework-free FSRS/SM-2 scheduler, and a localStorage adapter) consumed by five apps. Agent, command and skill definitions live under `.agents/` (indexed in `AGENTS.md`; opencode loads them through symlinks in `.opencode/`). Persistence is localStorage (v1, no backend).

## Users

Self-directed learners teaching themselves a new subject — a language, a technical skill, or an academic discipline — who have been burned by the failures that sink most self-study: no structured path, an overwhelming internet full of low-quality sources, shallow read-and-forget comprehension, output that never reaches a real-world standard, and thinking stuck inside one field.

## Product Purpose

A reusable "university in a box": five AI personas (Advisor, Librarian, Tutor, Editor, Roommate) sequenced by an Orchestrator and bound together by a shared file-based state model (the "box"), plus a learning-app builder that produces evidence-based web apps. It turns "learn French" into a planned, sourced, comprehended, and delivered outcome rather than a pile of bookmarks.

## Positioning

The coordinated five-role loop is the mechanism a neighboring single-purpose chatbot cannot copy: a curriculum (Advisor) feeds a curated source library (Librarian) that anchors a Socratic tutor (Tutor) that refuses to move on, with output sharpened (Editor) and perspective widened (Roommate) — all held together by a portable, git-versionable folder per learning goal. It is deliberately self-contained and local-first ("defense from distraction").

## Operating Context

- Runs in an agent/CLI environment (opencode); state is plain files under `courses/<topic-slug>/`, so it is portable, diffable, and versionable with git.
- Learning apps are local web apps that persist to localStorage.
- The user operates in long, focused study sessions; the product is optimized for that scene (long reading, low glare, keyboard-driven).

## Capabilities and Constraints

- Five role agents + an Orchestrator + a learning-app builder, defined as agents under `.agents/agents/` (run with opencode).
- Shared "box" data model: `curriculum.md`, `library.md`, `notes/`, `outputs/`, `insights.md`, `progress.md` per course.
- Five learning apps: spaced-repetition, socratic-quiz, feynman, progress-dashboard, cornell-notes.
- A `pedagogy` skill documents evidence-based methods with citations; a `notebooklm-export` skill consolidates the library into a NotebookLM-ready note.
- Constraints (v1): localStorage only, no backend/auth/multi-user, no API-level integration with external services (NotebookLM is manual paste-in), no source-document ingestion (curation is links + annotations).

## Brand Commitments

- Name: **ALTER** — the five-role acronym (Advisor, Librarian, Tutor, Editor, Roommate); tagline "a university in a box."
- Personality: calm, focused, low-distraction; editorial and scholarly, never gamified or hype-driven.
- The committed visual system is recorded in `DESIGN.md` ("The Scholar's Desk").

## Evidence on Hand

- `spec.md` (the full PRD) and 15 implementation issues under `.scratch/alter/`.
- The Claude Design handoff under `docs/ALTER design system foundation/` (tokens + design reference + handoff README).
- Source material: the video "How To Become Dangerously Self-Educated With AI" (youtube.com/watch?v=3k6fR5EdLAo), whose five-role ALTER framework this product formalizes.
- Absent (do not fabricate): real user testimonials, usage data, benchmarks, or case studies.

## Product Principles

1. **Structure over search** — a planned path beats wandering the internet.
2. **Ground truth over noise** — curate canonical sources and defend the learner from distraction.
3. **Comprehension over coverage** — refuse to move on until a concept clicks.
4. **Real output over passive reading** — refine actual drafts into deliverable work.
5. **Range over echo** — deliberately cross disciplines to expand taste and original thinking.

## Accessibility & Inclusion

- WCAG AA contrast enforced by the token system (all fg/bg pairs pass on their surface; smallest AA text ≥ 4.8:1).
- Keyboard navigation throughout; a single global focus-ring treatment; full `prefers-reduced-motion` support.
- Color is never the only signal for state — every state also carries a word and a shape change (survives color blindness and grayscale).
