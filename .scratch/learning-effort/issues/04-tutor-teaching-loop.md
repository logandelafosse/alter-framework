# Tutor teaching loop: predict, explain, check

Status: resolved

## What to build

Rewrite `.agents/agents/tutor.md`:

- Read `graph.json` and the evidence first; teach from the learner's edge, not from the start.
- Each step: ask the learner to **predict** the next move, **explain** exactly one reasoning step, then **check** with a question that applies it.
- Hints before answers: nudge, point to the spot, partial explanation, full answer last. Count them.
- Every learner answer carries a line of raw thinking and a 0–100 confidence. The Tutor asks for both in a fixed format the Registrar can read.
- No walls of text: one step per turn.
- The notes file shrinks to what the graph can't hold (open confusions, the next step).

## Acceptance criteria

- [x] A sample session shows predict → explain → check on every step and the hint ladder at least once.
- [x] The Registrar extracts thinking, confidence and hint counts from that session without guessing.

## Blocked by

01

## Comments

Resolved on branch `le-04`. `npm test` runs 153 tests and `npm run build` passes. The new tests are 37 in `learner/protocol.test.ts` (4 of them on the sample session), 6 in `learner/status-cli.test.ts`, and the existing checker sweep, which now also validates the sample session.

The first criterion is proven by `scripts/fixtures/session-valid-tutor-loop.json`, an invented session on why ice floats. A test reads it with `readSession` and finds three steps of predict, explain and check, hints 1/4 to 4/4 in order, no protocol errors, and no answer missing its thinking or confidence.

The second criterion stays open. The Registrar is issue 03, so nothing can extract from the session yet. The data it needs is in the parser's view of the session: each answer's thinking and confidence, and the hint step of each hint turn. Once issue 03 lands, run the Registrar on the sample session and tick the box.

Where the work differs from the brief or from `architecture.md`:

- **`parseTutorTag` and `parseLearnerAnswer` take a string, not `unknown`.** Their input is message text from a session that `parseSession` has already checked at the boundary.
- **A turn with no tag is not an error.** `parseTutorTag` returns `null` when the first line is not `[...]`. `readSession` lists such turns in `untagged`, apart from `errors`. The Tutor's closing turn has no tag, because no tag kind fits it. The transcript lint (issue 10) must allow it.
- **Hint 4/4 asks for no answer.** `asksForAnswer` is false for it, and the reply to it is not parsed. The Tutor follows it with a new check on the same node with `cue=new`.
- **A hint turn has no cue or combined.** An answer after `[hint n/4]` takes `hints: n`, and its cue, combined and constraint come from the check the ladder follows. Issue 03 should state this rule for the Registrar.
- **Tag parsing is strict.** Kinds and keys are lowercase. An unknown or repeated key is an error, and so is a node named twice. The hint total must be 4. `constraint=` is optional on check and practice. `locate`, `revise` and `map` take optional `nodes=`. Tag node ids are local slugs or `new:<slug>`, never `<course>:<id>`, as for evidence.
- **Answer parsing.** An answer or thinking runs on until the next field line. Confidence is one line of digits from 0 to 100, so `70%` is an error. Text before the first field and after the confidence line is ignored. A field given twice is an error, because picking one would be guessing.
- **`readSession` pairs a turn only with the message right after it.** A second learner message in a row is not paired and is not an error.
- **The sample session lives in `scripts/fixtures/`** rather than next to the test, so the existing `check-session` sweep validates it and the agent evals (issue 10) can reuse it.
- **`scripts/status.mjs` prints `<node-id> <status>` per node in graph order.** With no `graph.json` it prints `NO GRAPH` and exits 0, since a new course has none. Invalid graph or evidence exits 1.
- **Prompt choices issue 10 should match.** A turn is at most 80 words after the tag line. An explain turn ends by inviting "go" or a question, so the learner's reply to it is free text. Feedback on an answer opens the next turn instead of taking its own turn. A reply missing a line does not stop the session. The Tutor adds the one-line template to its next turn that asks for an answer.
- **`AGENTS.md`'s notes line changed** to match the smaller notes file. The Orchestrator prompt is untouched (issue 07).

Issue 03 closed the second criterion. `draftProposal` pre-fills each answer's confidence and hint count from the protocol parser, and `validateProposal` rejects any change to them, so the Registrar sets only the outcome. It reads the thinking line to judge that outcome, since evidence has no thinking field. The real Registrar (`opencode run --agent registrar`, `openai/gpt-5.6-luna`) ran on `scripts/fixtures/session-valid-tutor-loop.json` twice in fresh courses. Both runs merged on the first try. All 11 answers kept their pre-filled confidence and hints (1, 2 and 3 on the ladder), and the outcomes matched the hand-written proposal.

