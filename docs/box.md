# The Box — ALTER shared state model

Each learning goal lives in its own folder under `courses/<topic-slug>/`, where `<topic-slug>` is a lowercase-hyphen slug (e.g. `systems-design`, `cajun-french`). The five roles read and write these files; the files — not conversation memory — carry state between roles.

```
courses/<topic-slug>/
  curriculum.md   # Advisor → Librarian, Tutor
  library.md      # Librarian → Tutor
  notes/          # Tutor → session log (one file per session)
  outputs/        # learner → Editor (drafts)
  insights.md     # Roommate → record
  progress.md     # Orchestrator ↔ all
```

## curriculum.md (Advisor)

Must start with a YAML frontmatter block, then three sections, in order.

```markdown
---
topic: <slug>
destination: <concrete outcome, one sentence>
baseline: <current level, from the interview>
time_budget: <hours per week, e.g. "6 hours/week">
---

## Sequence

<!-- ordered learning steps; each builds on the last -->

## Cut list

<!-- what to deliberately ignore, each with a reason -->

## Milestones

<!-- weekly checkpoints, each with a verifiable outcome -->
```

- `destination` must be checkable — a neutral observer could say whether it's done.
- The `Cut list` is as important as the `Sequence`.
- `Milestones` are weekly, concrete, and finishable.

Validate with `node scripts/check-curriculum.mjs courses/<topic-slug>/curriculum.md`.

## library.md (Librarian)

One entry per curated ground-truth source:

```yaml
- title:
  kind:          # textbook | paper | primary-doc | video | course | tool
  url:
  authority:     # why this source is ground-truth
  use:           # what to read/watch/do with it
  ignore:        # what adjacent noise to skip
```

## notes/ (Tutor)

One file per session, frontmatter with `date` and `topic`, then a `## Confusions` section and an `## Active-recall prompts` section.

## insights.md (Roommate)

A dated list of `analogy` / `source-domain` / `application` triples.

## progress.md (Orchestrator)

A milestone checklist with statuses, plus a streak/coverage summary.
