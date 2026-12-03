# Dashboard and topic views

Status: ready-for-agent
Type: task

## What to build

**Dashboard:**
- Eyebrow "CCNA 200-301 v2.0", then "Week N of 25" and the week's focus and milestone text.
- `ProgressRing` for overall coverage, the streak, and the number of cards due today.
- Five domain rows: title, exam weight, and topics passed out of total in the domain.
- A topic list grouped by domain. Each row shows the ID, a short title (first clause of the blueprint wording), tier `Chip`, verb, week(s), `MasteryDot` for cards and the mastery-check status. Highlight this week's topics.
- Buttons: mark this week's milestone done, and **Export progress.md**. Export copies the text to the clipboard and also offers a file download named `progress.md`. A `StateNote` after copying says where to save it: `courses/ccna-200-301-v2/progress.md`.

**Topic:**
- Full blueprint wording, subtopics, key concepts and labs as persisted checkboxes, and commands in monospace.
- The mastery-check status with its date and note if passed. The mastery-check text itself is hidden until the learner opens the Mastery check view.
- Actions: "Study these cards" (opens Flashcards filtered to this topic) and "Attempt mastery check".

Follow `DESIGN.md`: tokens only, Lucide icons, sentence case, calm and editorial. Run the impeccable/design review the builder agent calls for.

## Acceptance criteria

- [ ] Dashboard numbers match `progress.ts` for a seeded test state (a component test, or a documented manual check).
- [ ] Exported text saved over `courses/ccna-200-301-v2/progress.md` still passes the round-trip parser, and the diff only touches checkboxes, streak and coverage.
- [ ] Keyboard-navigable; visible focus states from the shared components.

## Blocked by

- 04-progress-model-and-export
