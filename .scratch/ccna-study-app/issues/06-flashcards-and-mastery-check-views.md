# Flashcards and mastery-check views

Status: ready-for-agent
Type: task

## What to build

**Flashcards:**
- Reuse the review loop from `templates/spaced-repetition/src/App.tsx` (shared `schedule`, `isDue`, `GradeBar`).
- Filters: due now (default), this week's topics, by domain, by topic. Show the topic ID on each card.
- The back isn't in the DOM until "Show answer".
- After grading, a `StateNote` states when the card is next due.
- Each review logs today in `activity`.
- An empty state for nothing due, offering "study this week's topics early".

**Mastery check:**
- Pick a topic (defaults to the first unpassed topic of the current week). Show the topic title and verb.
- The learner writes their answer or evidence in a textarea.
- Only after "Submit" does the mastery-check criterion appear, then a self-assessment: "Passed" or "Not yet".
- Passing records `{ passed: true, date, note }`. "Not yet" keeps the note and links to the topic's cards and labs.
- Either outcome logs activity.

## Acceptance criteria

- [ ] A test or DOM assertion shows the card back and mastery criterion aren't rendered before commit.
- [ ] Grading a card persists scheduling across reloads.
- [ ] Passing a mastery check updates the dashboard's coverage.
- [ ] `npm test` and `npm run build` pass from `templates/`. Update `templates/README.md` to list `ccna-study`.

## Blocked by

- 04-progress-model-and-export
- 05-dashboard-and-topic-views
