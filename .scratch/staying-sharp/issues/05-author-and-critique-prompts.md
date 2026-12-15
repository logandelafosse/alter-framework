# Author and critique prompts, gated by milestone level

Status: resolved

## What to build

Practice reaches above "apply". The learner writes a question (analyze) and finds the flaw in a worked answer (evaluate). Milestones at those levels cannot be checked off without that evidence.

**Evidence.** `Evidence` gains `task: 'recall' | 'author' | 'critique'`. `parseEvidenceLine` reads a missing `task` as `recall`. `merge.ts` always writes it. `status()` counts only `recall` evidence, so statuses do not change.

**Protocol.** Two new tag kinds, both requiring `nodes`, both asking for the three-line answer, both followed by the usual hint ladder:

- `[author nodes=<handle>]`: write one question that someone who only memorized this idea would get wrong, plus its answer key. `answer:` holds both.
- `[critique nodes=<handle>]`: the agent shows a worked answer that uses the idea. The learner says whether it has a flaw, and where and why.

`asksForAnswer` returns true for both. `draftProposal` prefills `task` from the tag kind and `cue: 'new', combined: 1, constraint: null`.

**Scheduler.** In `nextPrompt`, when the first due node is `transferred` or `automatic`:

- with no effective `author` success: emit `[author ...]`
- else with no effective `critique` success: emit `[critique ...]`
- else: the normal recall prompt

For a critique prompt, `next-prompt.mjs` prints a second line, `FLAW yes` or `FLAW no`, that the agent follows and does not copy into the tag. It is `no` for every third critique prompt in the course's evidence, counted deterministically, so "there is always a flaw" never becomes the cue.

**Registrar outcomes.**

- `author` success: the question cannot be answered by restating the node's statement, does need the idea, and the key is right. `partial`: answerable by recall alone, or the key is wrong.
- `critique` success: the right verdict, with the flaw located and the reason stated. `partial`: right verdict, wrong or missing reason.

**Gate.** `parseGate` accepts `<node> authored` and `<node> critiqued`: at least one effective success of that task. `milestoneGate` blocks a line whose `Level:` (from 04) has no matching need:

- `analyze`: at least one `authored` need
- `evaluate`: at least one `critiqued` need
- `create`: at least one `critiqued` need and an `Output:` that exists

The block message reads `gate does not test level <level>`.

**Agents and docs.** Practice handles both tags and keeps 80 words or fewer. A critique's worked answer may run to 120 words. The Orchestrator writes gates that match the milestone level. Update the Registrar, `architecture.md` and `docs/box.md`. Pedagogy skill: add **Question generation** under generation. Learner-written questions that probe understanding improve comprehension more than answering given questions. *Citation: King (1992).*

## Acceptance criteria

- [x] A `transferred` node with no author evidence gets `[author nodes=<handle>]` from `next-prompt.mjs`.
- [x] Every third critique prompt prints `FLAW no`, and the tag never contains `FLAW`.
- [x] Author and critique evidence never changes `status()`.
- [x] `Level: analyze` with `Gate: x transferred` is BLOCKED with `gate does not test level analyze`.
- [x] Existing `evidence.jsonl` lines without `task` still pass `check-evidence.mjs`.

## Decision: `create` gate

Ship the simple rule above: `create` needs a `critiqued` need and an existing output. A stricter rule (the learner fixed a located problem before the Editor named the fix) needs the Editor's tags to tell a critique reply from a revision reply. That is a protocol change. Leave it for a follow-up ticket if `create` milestones pass too easily in practice.

## Blocked by

01, 03, 04

## Comments

- 2026-12-15: Built as planned, with two additions:
  1. **Pool rotation (a bug that already existed).** `nextPrompt` returned the same most-overdue nodes for every prompt in a session, because evidence is not merged until after the session. It now rotates the due list by the number of prompts asked, so a session moves across ideas. Higher-order prompts depend on this. `--nodes` problem sets are not rotated.
  2. **Surprises read recall only.** A confident failed author attempt does not trigger a surprise (02).

  Gate words are `authored` and `critiqued`. `GateNeed` is now `{ node, need }`, where `need` is a status or a task word. `levelProblem` in `report.ts` blocks a gate that does not test its milestone's level. `create` needs `critiqued` plus an `Output:`. `parseEvidenceLine` and `parseProposal` read a missing `task` as `recall`, and `merge.ts` always writes it. `FLAW yes|no` prints on its own line. Practice, Registrar, Orchestrator, pedagogy skill (King 1992), `box.md` and `architecture.md` updated.
