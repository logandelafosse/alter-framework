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

Must start with a YAML frontmatter block, then two sections, in order.

```markdown
---
topic: <slug>
milestone: <which milestone these sources serve>
---

## Sources

- title:
  kind:          # textbook | paper | primary-doc | video | course | tool
  url:
  authority:     # why this source is ground-truth
  use:           # what to read/watch/do with it
  ignore:        # what adjacent noise to skip

## Ignore

<!-- what to avoid entirely, and why -->
```

- At least three sources, each with all six fields.
- `authority` must justify why the source is ground-truth (primary/canonical, not a secondary write-up).
- `## Ignore` is explicit — it's the "defense from distraction".

Validate with `node scripts/check-library.mjs courses/<topic-slug>/library.md`.

## notes/ (Tutor)

One file per session. Frontmatter with `date` and `topic`, then a `## Confusions` section and an `## Active-recall prompts` section.

## insights.md (Roommate)

A dated list of `analogy` / `source-domain` / `application` triples.

## progress.md (Orchestrator)

```markdown
---
topic: <slug>
started: <YYYY-MM-DD>
---

## Milestones

- [ ] Week 1 — <verifiable outcome>
- [ ] Week 2 — <verifiable outcome>

## Streak

<!-- last active date + consecutive active days -->

## Coverage

<!-- fraction of milestones completed -->
```

The orchestrator checks off milestones as the learner completes them and updates the streak and coverage on each session.
