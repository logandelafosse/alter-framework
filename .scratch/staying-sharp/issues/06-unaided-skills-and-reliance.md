# Unaided skills and a reliance line

Status: resolved

## What to build

The learner names the skills they will not delegate. ALTER tests those skills with no help and reports how much the learner leans on hints.

**Interview.** The Orchestrator's interview gains one question: "Which skills in this topic do you want to perform with no help at all, AI included?" Offer two or three candidates drawn from the destination.

**Curriculum.** A fourth section, `## Unaided`, after `## Cut list`. Each item is `- <skill>: <why it must stay yours>`. `None.` is allowed. `learner/curriculum.ts` (from 04) requires the section. Migrate every committed curriculum, as in 04. The Advisor asks the learner rather than inventing entries.

**Constraint.** `unaided` is a reserved constraint slug. Practice passes it like any course constraint. Under `unaided`, Practice gives no hints at all: a wrong answer gets hint 4/4 directly.

**Gate.** `parseGate` accepts `<node> unaided`: effective successes with `constraint === 'unaided'` and `hints === 0` on at least two distinct dates.

**Reliance line.** `report.ts` gains `reliance(evidence, today, days = 7)`. `session-report.mjs` prints:

```
RELIANCE answers=<n> hinted=<h> given=<g> [HEAVY]
```

over the last 7 days:

- `hinted` counts answers with `hints >= 1`.
- `given` counts answers with `hints === HINT_LADDER`.
- `HEAVY` appears when `given / answers > 0.25`.

The Orchestrator copies the line into a `## Reliance` section of `progress.md`. When it ends in `HEAVY`, the Orchestrator tells the learner, the same way it reports `MOSTLY-READING`.

**Docs.** `docs/box.md`: the `## Unaided` section, the `unaided` constraint, the `## Reliance` section. Advisor and Orchestrator instructions.

## Acceptance criteria

- [x] A curriculum without `## Unaided` fails the checker.
- [x] `<node> unaided` blocks with one qualifying day and allows with two.
- [x] A success under `unaided` with `hints: 1` does not count toward `unaided`.
- [x] `RELIANCE` prints `HEAVY` for 3 given out of 10 answers, and not for 2 out of 10.

## Blocked by

04, 05 (gate grammar and curriculum module)

## Comments

- 2026-12-15: `checkCurriculum` requires `## Unaided` (`None.` or `- <skill>: <why>` lines). `parseGate` accepts `<node> unaided`, which needs recall successes under `constraint: "unaided"` with `hints: 0` on two dates. `reliance()` in `report.ts` counts each answer once by its source, over the last 7 days. `session-report.mjs` prints `RELIANCE answers= hinted= given= [HEAVY]` and takes `--today` for tests (`report-cli.test.ts`). Fixtures got an example entry. The three committed courses got `## Unaided` with `None.` as a placeholder, because nobody has asked the learner the new interview question yet. Advisor (four sections, never invent entries), Orchestrator (fourth interview question, `## Reliance`, `HEAVY` message, `unaided` gates), Practice (`unaided` gives no hints) and `docs/box.md` updated.
