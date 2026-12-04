# Graph and evidence schemas, validators and the status function

Status: resolved

## What to build

Add `graph.json`, `evidence.jsonl` and `sessions/` to the box schema in `docs/box.md` (shapes in `../spec.md`). Write `scripts/check-graph.mjs` and `scripts/check-evidence.mjs`, matching the existing checkers. Write a pure `status(nodeId, evidence)` function in `templates/shared/src/` returning `taught | recalled | transferred | automatic`, test-first. Gitignore `courses/*/sessions/` and `courses/*/evidence.jsonl`.

## Acceptance criteria

- [x] `check-graph` rejects: a link to a missing node (cross-course ids resolved against that course's graph), a node or link without `sources`, duplicate node ids, a cycle.
- [x] `check-evidence` rejects an unknown node id, an outcome outside the enum, a confidence outside 0–100.
- [x] `status` tests cover each level, a success after the final hint counting as a fail, and `automatic` needing two separate days.
- [x] Fixtures for valid and malformed files live under `scripts/fixtures/`.
- [x] `check-box.mjs` validates a whole course folder; a vitest test runs every checker on its fixtures (the existing curriculum and library fixtures included) and on every committed course.
- [x] A test fails if `courses/*/sessions/` or `courses/*/evidence.jsonl` is not gitignored.
- [x] A GitHub Actions workflow runs `npm ci`, `npm test` and `npm run build` in `templates/` on every push and pull request.

## Blocked by

None - can start immediately

## Comments

Resolved on branch `le-01`. `npm test` runs 109 tests: 54 learner unit tests, 41 checker and gitignore tests, and the 14 existing scheduler and storage tests, and `npm run build` passes. `check-box` passes on `courses/ccna-200-301-v2`.

Where the work differs from the brief or from `architecture.md`:

- **Added `scripts/check-session.mjs`.** `check-box` runs one checker per file, so session logs needed a checker. Issue 02 can call it after capture.
- **Added `scripts/lib/cli.mjs`.** The four new checkers share argument handling, file reads and the 0/1/2 exit convention there. `check-curriculum.mjs` and `check-library.mjs` are unchanged.
- **Added `learner/shape.ts`.** It holds the shape checks that the graph, evidence and session parsers share. It is an internal helper, not a barrel.
- **Node ids must be lowercase-hyphen slugs.** A link endpoint is `<slug>` or `<slug>:<slug>`. `architecture.md` does not say this. The colon separates the course, and the session protocol's `nodes=a,b` tags split on commas and spaces, so an id cannot contain them.
- **Parsers reject unknown keys.** An LLM-written typo such as `confidance` fails instead of passing silently. `extracted.<id>.sha256` must be 64 lowercase hex characters.
- **Two places report sources.** `parseGraph` reports a missing `sources` field, and `validateGraph` reports an empty one. Both make `check-graph` exit 1.
- **Cycle detection covers this graph's links only.** A cycle that runs through another course's links is not found.
- **Evidence node ids are local.** A line naming `<course>:<id>` is an unknown node.
- **`check-box` treats `evidence.jsonl` without `graph.json` as invalid**, because evidence must name graph nodes. `progress.md` and `notes/` have no checker yet.
- **Graph and box fixtures are course-shaped folders** (`scripts/fixtures/graph/<case>/graph.json`, `scripts/fixtures/box/<case>/`), so cross-course links resolve against real sibling folders.
- **`@types/node` added to `shared` devDependencies.** `checkers.test.ts` imports Node built-ins, and without it `tsc -p templates/shared` fails. `npm run build` does not typecheck `shared`, because `shared` has no build script. Adding one would make CI catch type errors in the learner modules.
- **Practice spacing is not built.** It belongs to issue 05.
