# NotebookLM export skill

Status: ready-for-agent

## What to build

A `notebooklm-export` skill (with an optional companion command) that consolidates the curated `library.md` into a single plain-text/markdown note the learner can paste into NotebookLM, so NotebookLM can generate podcasts, slideshows, or study guides from ground-truth material. v1 exports the library only (title, authority, use, ignore per source); ingesting session notes and insights is a later extension.

## Acceptance criteria

- [ ] Running the export produces a single self-contained note file derived from `library.md`.
- [ ] The note preserves each source's title, authority, use, and ignore annotations.
- [ ] Output is clean plain text/markdown suitable for pasting directly into NotebookLM.

## Blocked by

- 02-librarian
