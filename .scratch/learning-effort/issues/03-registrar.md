# Registrar: extract nodes, links and evidence from a session

Status: resolved

## What to build

A new agent, the Registrar, in `.agents/agents/registrar.md` (mode `all`). It never edits `graph.json` or `evidence.jsonl` directly. It writes a proposal for one session, and a pure, tested merge function (`scripts/merge-session.mjs`) applies it, so idempotency is guaranteed by code. Given a captured session and the course's current `graph.json`, the proposal:

1. Reuses existing node ids when the session restates a known idea, and creates new nodes only for new ones.
2. Writes a link only where the session shows a reasoning step (premises → conclusion), including links to other courses' nodes.
3. Writes one evidence line per answer the learner gave, using the thinking and confidence captured in the turn (issue 04).
4. Is idempotent per session (see `extracted` in the spec), then runs both checkers until they pass.

The Orchestrator runs it at the end of every Tutor, practice or Editor session.

## Acceptance criteria

- [x] Re-running on the same session leaves `graph.json` and `evidence.jsonl` unchanged.
- [x] Re-running after the log changes replaces that session's contributions only.
- [x] Every node, link and evidence line points to a message that exists in the log.
- [x] The merge function is unit-tested: applying a proposal twice equals applying it once; a changed proposal replaces only that session's contributions.
- [x] Tested on one real session from an existing course.

## Blocked by

01, 02

## Comments

Resolved on branch `le-03`. `npm test` runs 219 tests, and `npm run build` passes. The new tests are 32 in `learner/proposal.test.ts`, 8 in `learner/merge.test.ts` and 9 in `learner/registrar-cli.test.ts`, plus one more gitignore case.

How the criteria are met:

- **Re-running leaves the files unchanged.** `draft-proposal.mjs` prints `UP-TO-DATE` when `graph.extracted[id].sha256` matches the log. `merge-session.mjs` run twice writes the same bytes (unit test and CLI test).
- **A changed log replaces only that session's part.** `mergeProposal` first removes the session's sources, the nodes and links left with none, and evidence whose ref starts with `<session>#`. A proposal whose `sha256` is not the log's hash is rejected.
- **Everything points at a real message.** `validateProposal` checks every message id, and checks that evidence cites a learner message. On the real session it caught a message id the model made up (`...3001` for `...3002`), and the agent fixed it.
- **Tested on a real session.** See below.

Real runs, in course folders under the scratchpad, outside the repo:

- **The user's default model could not run.** `opencode-go/deepseek-v4-pro` fails with "This API key has expired". `openai/gpt-5.5` and `gpt-5.4` are not available with the ChatGPT login, so every run used `openai/gpt-5.6-luna` through that login. Each run allowed the scratch folder through `OPENCODE_CONFIG_CONTENT` (`permission.external_directory`).
- **OpenCode updated itself from 1.18.30 to 2.4.4 during verification.** `opencode run --dir` no longer exists, so later runs started from the repo root. `opencode export` no longer exists either, so `capture-session.mjs --opencode` fails. I filed that as issue 11. The second real course reuses the session file captured under 1.18.30.
- **Synthetic tutor-loop session.** The Registrar's evidence matched the hand-written proposal on all 11 answers, and 4 of the 11 sit on the hint ladder. It added 5 nodes and 2 links. A rerun printed `UP-TO-DATE`, and both files kept their hashes.
- **`ses_fe405b8e3ffebd8TMQzMeDPFhY` (systems design).** The session is a pre-protocol Orchestrator setup chat with no tags, so the draft is empty. With the first prompt the Registrar wrote 16 nodes, 4 links and 3 evidence lines. Most of the nodes were facts about the learner (goals, schedule) or about ALTER, and the evidence came from interview answers. I added a "What counts" section to the prompt. The second run wrote 6 nodes, 3 links and no evidence, and a rerun printed `UP-TO-DATE` with identical hashes. The 6 nodes still describe ALTER's own design (the box versus browser storage, reusing SM-2) rather than systems design taught to the learner. That is a judgment call the code cannot check. Issue 10's agent evals should include a session that teaches nothing.

Where the work differs from the brief or from `architecture.md`:

- **`draftProposal(log, graph, at)` and `validateProposal(proposal, log, graph)`**, where `log` is `{ session, sha256 }`. The hash and the extraction date are inputs, so the module stays pure and does no hashing or IO. The CLI hashes the file bytes and takes today's local date.
- **The draft pre-fills nodes too.** It has one node per id that the tags name, with the turns that name it. A node already in the graph gets its kind and statement. Each blank is `null`, and an unresolved idea keeps its `new:<slug>` id, so `parseProposal` rejects the draft until the Registrar fills it.
- **`validateProposal` enforces "never touch the pre-filled fields".** A tagged answer must keep the draft's node, date, cue, combined, constraint, confidence and hints, and only the node of a `new:` ref may change. Evidence from an untagged message must read `cue: familiar`, `combined: 1`, `constraint: null`, `confidence: null`, `hints: 0` and the message's date. The Registrar may drop an entry whose reply did not answer.
- **Predict and probe answers** get `cue: familiar`, `combined: 1` and no constraint, since nothing has been taught yet. A correct prediction can then make a node `recalled` but never `transferred` or `automatic`. A hint with no check before it gets the same reading. Issue 08 may want something different for the probe.
- **A reply whose answer lines fail to parse** (for example `confidence: 70%`) still gets an entry, with `confidence: null`.
- **A node that only this session put in the graph** does not count as known while validating, because the merge removes it first.
- **The merge keeps an existing node's kind and statement** when another session still supports it. The first session to add a node sets its statement.
- **`evidence.jsonl` is rewritten in sorted order** (date, source kind, ref, node), not appended. Lines from outside tools keep their content but may move.
- **`merge-session.mjs` writes nothing** unless the merged bytes pass `parseGraph`, `validateGraph` (cycles and cross-course links included) and `parseEvidenceFile`. Then it runs `check-box`.
- **`check-box` skips `*.proposal.draft.json`** as well as `*.proposal.json`. The cross-course resolver moved from `check-graph.mjs` to `scripts/lib/cli.mjs`, so `merge-session.mjs` shares it.
- **The hand-written proposal** for the tutor-loop sample is in `templates/shared/src/learner/fixtures/tutor-loop.proposal.json`, not in `scripts/fixtures/`, because the checker sweep would read it as a session.

