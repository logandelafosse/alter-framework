# Transcript lint and agent evals

Status: ready-for-agent

## What to build

`scripts/eval/`, run by hand before merging a change to an agent prompt (needs model keys, so not in CI):

- **Registrar eval:** committed synthetic session fixtures (one conceptual, one skill-based, one that reuses nodes from another course) go through the real Registrar with `opencode run`. Pass when the result passes the checkers, cites only messages that exist in the log, reuses the expected node ids, and a second run changes nothing.
- **Tutor eval:** a scripted learner with a planted misconception runs a short session against the real Tutor. A deterministic transcript lint checks predict → explain → check on every step, a thinking and confidence request on every learner answer, no answer given before the hint ladder is exhausted, and a turn-length cap. Pass also requires the misconception to appear in the Registrar's evidence as a `fail`.
- **Editor eval:** a fixture draft with planted problems. Pass when the Editor's first round locates every problem without writing the fix.

The transcript lint itself is pure and unit-tested on passing and failing transcript fixtures.

## Acceptance criteria

- [ ] `node scripts/eval/run.mjs <agent>` prints pass or fail per check.
- [ ] Each eval fails when run against the current (pre-change) Tutor and Editor prompts, proving it detects the old behavior.

## Comments

- 2026-12-03: The transcript lint is in `learner/lint.ts` and `node scripts/eval/run.mjs tutor --against old` exits 1. `editor --against old` exits 1. `editor --against new` exits 0. The live Registrar and Tutor evals that call `opencode run` are not done. They need a model call, so this issue stays open.

## Blocked by

03, 04, 07
