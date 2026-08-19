---
name: notebooklm-export
description: Export the curated library into a single NotebookLM-ready note. Use when the learner wants NotebookLM to generate podcasts, slideshows, or study guides from a course's ground-truth sources.
---

# NotebookLM Export

Consolidate `courses/<topic-slug>/library.md` into a single self-contained note the learner can paste into NotebookLM, so NotebookLM can generate podcasts, slideshows, or study guides from ground-truth material.

## Steps

1. Read `courses/<topic-slug>/library.md`.
2. Write `courses/<topic-slug>/notebooklm.md` containing, for each source: the title, kind, full URL, the `authority` note, the `use` note, and the `ignore` note — rendered as clean, readable prose (or a simple list) suitable for pasting directly into NotebookLM.
3. Include the topic and milestone at the top so NotebookLM has context.
4. Keep it fully self-contained: full URLs, no repo-relative references.
5. Report the output path and confirm it is ready to paste.

## Rules

- v1 exports the library only; session notes and insights are a later extension.
- Preserve every source's `authority` and `use` — that context is what makes NotebookLM's output grounded.
- Do not invent or add sources; only consolidate what is already in `library.md`.
