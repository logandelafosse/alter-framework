# ccna-study-app

A single study app for the CCNA 200-301 v2.0 course box (`courses/ccna-200-301-v2/`). It combines three ALTER methods in one place: a progress dashboard, spaced-repetition flashcards, and recall-before-reveal mastery checks. It's built by following `.agents/agents/learning-app-builder.md` and reuses `@alter/shared`.

## Why one app instead of three templates

The course has 29 blueprint topics, 26 weekly milestones, and a mastery check per topic. Flashcards, mastery checks and the dashboard all key off the same topic IDs (1.1 ... 5.6). Splitting them across three apps would mean three copies of the course data and no way for card performance to show up on the dashboard. One app with one content model avoids both problems.

## Source of truth

- The app reads `courses/ccna-200-301-v2/curriculum.md` and `progress.md` at build time (Vite `?raw` import). It doesn't keep a hand-copied version of the curriculum.
- Flashcard content lives in one authored file, `templates/ccna-study/src/content/cards.json`, keyed by topic ID.
- Learner state (card scheduling, mastery-check results, milestone ticks, streak) lives in localStorage through the shared storage adapter, namespace `alter:ccna`.
- The browser can't write to the box, so the app offers an **Export progress.md** action. It produces text in the `docs/box.md` progress schema for the learner (or an agent) to save over `courses/ccna-200-301-v2/progress.md`.

## Views

1. **Dashboard:**
   - Current week by date, from week 0 = 2026-12-07.
   - That week's topics and milestone.
   - Overall coverage: milestones done of 26, and topics with the mastery check passed of 29.
   - Per-domain progress against exam weight.
   - Streak.
   - A topic list grouped by domain, showing tier, verb, week(s), card mastery (`MasteryDot`) and mastery-check status.
2. **Topic:**
   - The topic's full blueprint wording, subtopics, key concepts, commands and labs, as checklists persisted per topic.
   - Its mastery check.
   - Buttons to study this topic's cards or attempt its mastery check.
3. **Flashcards:** review due cards with the shared SM-2 scheduler. Filters: due now / this week's topics / by domain / by topic. Answers aren't rendered until the learner reveals them.
4. **Mastery check:**
   - Shows the check and a text box for the learner's own answer or evidence (e.g. lab output notes).
   - After they commit, it shows the criteria again and asks for a self-assessment: passed or not yet.
   - A pass sets `mastery_met` for the topic and records the date and the learner's note.

## Rules (from the builder agent, DESIGN.md and the pedagogy skill)

- Active recall before reveal: answers and pass criteria are never in the DOM before the learner commits.
- Feedback states a fact and a consequence, never a judgment ("Due again in 3 days", not "Great job").
- Style only from `var(--*)` tokens; no raw hex. Lucide icons, no emoji. Sentence case; the only capitals are 11px eyebrows.
- Pure logic (parsing, progress math, export) lives in framework-free modules with vitest tests, written test-first.
- Persist only through `createStore('alter:ccna', localStorageBackend())`.

## Out of scope (v1)

Sync between devices, a backend, editing the curriculum from the app, AI tutoring inside the app (the Tutor agent covers that), and timed practice exams.

## Done when

All issues in `issues/` are resolved, `npm test` and `npm run build` pass from `templates/`, and `npm run dev --workspace ccna-study` shows all four views working with real course data.
