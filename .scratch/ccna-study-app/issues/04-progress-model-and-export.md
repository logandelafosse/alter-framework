# Progress model, persistence and progress.md export

Status: ready-for-agent
Type: task

## What to build

A pure module `templates/ccna-study/src/progress.ts`, test-first:

- **State in `alter:ccna`:**
  - `cards`: `Flashcard[]`, using the shared SM-2 type. Initialize from `cards.json` with `newCard`. Merge on load so new cards in `cards.json` get added and existing scheduling is kept.
  - `mastery`: `Record<topicId, { passed: boolean; date: string; note: string }>`
  - `checklists`: `Record<topicId, string[]>` (checked concept and lab items)
  - `milestones`: `number[]` (weeks marked done)
  - `activity`: `string[]` (YYYY-MM-DD dates with any study activity)
- **Derived values, all pure functions with an injectable `now`:**
  - `currentWeek(now)`, where week 0 starts on 2026-12-07, clamped to 0-25.
  - `streak(activity, now)`: consecutive days ending today or yesterday.
  - `coverage`: milestones done of 26, and topics passed of 29.
  - Per-domain progress: the share of the domain's topics passed, shown next to the exam weight.
  - Per-topic card mastery: the worst-case `masteryLevel` across the topic's cards, or a fraction mastered.
- **`exportProgressMd(course, state, now)`:** returns text that matches the `progress.md` schema in `docs/box.md`.
  - Keep the frontmatter `topic` and `started`.
  - Write `- [x]` / `- [ ]` milestone lines with the same text as the current `progress.md`.
  - Fill `## Streak` (last active date, consecutive days).
  - Fill `## Coverage` (milestones x/26, topics x/29).
  - Its output must still parse with issue 02's `progress.md` parser (round-trip test).

## Acceptance criteria

- [ ] Unit tests cover: week boundaries (2026-12-06 → 0, 2026-12-07 → 0, 2026-12-14 → 1, after 2027-06-06 → 25), streak with a gap, card-merge keeps scheduling, and an export round-trip.
- [ ] Storage goes only through `createStore('alter:ccna', localStorageBackend())`.

## Blocked by

- 02-curriculum-parser
- 03-author-card-deck
