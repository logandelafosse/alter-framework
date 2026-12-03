# Graph and evidence schemas, validators and the status function

Status: ready-for-agent

## What to build

Add `graph.json`, `evidence.jsonl` and `sessions/` to the box schema in `docs/box.md` (shapes in `../spec.md`). Write `scripts/check-graph.mjs` and `scripts/check-evidence.mjs`, matching the existing checkers. Write a pure `status(nodeId, evidence)` function in `templates/shared/src/` returning `taught | recalled | transferred | automatic`, test-first. Gitignore `courses/*/sessions/` and `courses/*/evidence.jsonl`.

## Acceptance criteria

- [ ] `check-graph` rejects: a link to a missing node (cross-course ids resolved against that course's graph), a node or link without `sources`, duplicate node ids, a cycle.
- [ ] `check-evidence` rejects an unknown node id, an outcome outside the enum, a confidence outside 0–100.
- [ ] `status` tests cover each level, a success after the final hint counting as a fail, and `automatic` needing two separate days.
- [ ] Fixtures for valid and malformed files live under `scripts/fixtures/`.
- [ ] `check-box.mjs` validates a whole course folder; a vitest test runs every checker on its fixtures (the existing curriculum and library fixtures included) and on every committed course.
- [ ] A test fails if `courses/*/sessions/` or `courses/*/evidence.jsonl` is not gitignored.
- [ ] A GitHub Actions workflow runs `npm ci`, `npm test` and `npm run build` in `templates/` on every push and pull request.

## Blocked by

None - can start immediately
