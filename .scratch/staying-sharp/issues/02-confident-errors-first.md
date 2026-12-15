# Confident errors come back first

Status: resolved

## What to build

Use the hypercorrection effect: a high-confidence error is the moment the learner is most ready to correct a belief.

In `learner/practice.ts`:

- `HIGH_CONFIDENCE = 70`.
- A node is **surprised** when its most recent graded evidence is not an effective success (outcome `fail` or `partial`, or `hints === HINT_LADDER`), has `confidence >= HIGH_CONFIDENCE`, and no effective success comes after it.
- A surprised node is due once at least 1 day has passed since that evidence, whatever its status interval.
- `dueNodes` sorts surprised nodes first, then by `overdue` as today. `DueNode` gains `surprised: boolean`.

Pedagogy skill (`.agents/skills/pedagogy/SKILL.md`): add **Hypercorrection**. Errors made with high confidence are corrected more readily than low-confidence ones, so revisit them soon. *Citation: Butterfield & Metcalfe (2001).* Note that the lecture's "expectation failure" (Schank) names the same moment.

No agent change: Practice already takes node order from the script.

## Acceptance criteria

- [x] A `transferred` node failed yesterday at confidence 80 is due today and sorts ahead of a node 5 days overdue.
- [x] The same failure at confidence 40 follows the normal 7-day interval.
- [x] A later effective success clears the surprise.
- [x] Evidence with `confidence: null` never marks a node surprised.

## Blocked by

None.

## Comments

- 2026-12-15: `practice.ts` marks a node `surprised` when its last graded evidence is a confident miss (confidence >= `HIGH_CONFIDENCE` = 70) with no effective success after it. Such a node is due one day later and sorts first. `isEffectiveSuccess` is now exported from `status.ts`. Six new tests in `practice.test.ts`. Pedagogy skill and `architecture.md` updated.
