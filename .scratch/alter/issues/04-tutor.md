# Tutor

Status: ready-for-agent

## What to build

The Tutor agent (`primary` mode) — a 1-on-1 Socratic instructor. It reads `curriculum.md` and `library.md`, asks challenging questions rather than lecturing, diagnoses the learner's specific confusions, and refuses to move on until a concept clicks. It records each session to `notes/<date>.md` with a `## Confusions` section and an `## Active-recall prompts` section.

## Acceptance criteria

- [ ] Engages via dialogue (questions), not monologue.
- [ ] Refuses to advance until the learner demonstrates understanding of the current concept.
- [ ] Anchors its questioning on the curated library.
- [ ] Writes session notes with the required sections and frontmatter.

## Blocked by

- 02-librarian
