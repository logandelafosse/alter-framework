# Opaque node handles in tag lines

Status: ready-for-agent

## What to build

The learner reads every tag line. A tag must not name the idea it tests.

- **Handle for a known node.** New module `learner/handle.ts`: `handle(id) = 'n' + sha256(id).slice(0, 5)`. Pure, with `handle.test.ts`.
- **Graph validation.** `parseGraph` rejects a graph where two node ids share a handle (the error names both ids) and rejects a node id that itself matches `^n[0-9a-f]{5}$`.
- **New ideas.** A session names an idea that is not in the graph yet `new:1`, `new:2` and so on, numbered in order of first use and kept for the whole session. The Registrar picks the real slug from the turns that teach it.
- **Resolution.** `draftProposal` resolves each tag token in this order: a handle of a graph node, then a raw graph node id (old logs), then `new:<x>`. `refId` and the draft's `nodes` use the resolved id. `protocol.ts` stays syntax-only.
- **Scripts.** `status.mjs` prints `<handle> <node-id> <status>`. `next-prompt.mjs` prints handles in `nodes=`. `next-prompt.mjs --nodes` accepts ids or handles.
- **Agents.** Tutor, Practice, Probe, Editor and Roommate copy handles from `status.mjs` or `next-prompt.mjs` into tags and use `new:<n>` for new ideas. Never a readable id or a descriptive slug. Notes files keep readable ids (the learner is not answering anything there).
- **Registrar.** Step 3 changes: a `new:<n>` id gets a slug chosen from the explain turns that teach it, unless the session restates a graph node.
- **Eval check.** `eval-checks.ts` gains `tagsAreOpaque(sessionText, graph)`: fails when any tag names a readable graph node id or a `new:` value that is not a positive integer.
- **Docs.** Update the session protocol in `.scratch/learning-effort/architecture.md` and the protocol section of `docs/box.md`.

## Acceptance criteria

- [ ] A fixture session written with handles drafts the same proposal as the same session written with raw ids.
- [ ] A graph with a handle collision fails `check-graph.mjs` and names both ids.
- [ ] `next-prompt.mjs` output contains no readable node id (test against a fixture graph).
- [ ] An existing captured session with `new:<slug>` tags still drafts without errors.
- [ ] `tagsAreOpaque` passes on the new Tutor fixture and fails on the current one.

## Blocked by

None.

## Comments
