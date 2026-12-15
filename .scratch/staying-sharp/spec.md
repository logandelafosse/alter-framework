# Staying sharp: close the gaps a learning-science lecture exposed

Status: needs-triage

## Problem Statement

ALTER already keeps the learning effort with the learner (see `.scratch/learning-effort/spec.md`). A review against a learning-science lecture found six places where it still makes learning easier in the wrong way, or measures less than it claims:

1. **Tag lines give away the answer.** Every Tutor and Practice turn opens with a tag the learner can read, such as `[predict nodes=new:ice-open-lattice]`. The slug names the concept the learner is about to predict, or which skill an interleaved prompt needs. Prediction and skill selection are exactly the effort the protocol exists to protect.
2. **Confidence is collected but steers nothing.** Every answer carries a 0–100 confidence. Only `report.ts` reads it, for the `CALIBRATION` line. The practice scheduler ignores it, so a confidently wrong answer gets no more attention than a hesitant one.
3. **Practice restarts from the easiest level every session.** `controlsAfter` in `practice.ts` starts at `combined=1, cue=familiar` even for `automatic` nodes, which ignores expertise reversal.
4. **No milestone says what level of mastery it needs, or what its output is for.** Milestones name outcomes but not whether the learner must remember, apply, analyze, evaluate or create. The Orchestrator tells the learner to "draft something in `outputs/`" with no stated purpose, so the Editor cannot check a draft against one.
5. **Nothing measures above "apply".** The four statuses (`taught → recalled → transferred → automatic`) measure retrieval strength and transfer. The agent always writes the questions. Writing a question that separates understanding from memorization (analyze) and finding the flaw in a worked answer (evaluate) never happen in Practice and never reach a gate.
6. **No record of what the learner refuses to delegate, or how much they lean on help.** The cut list names content to skip, not skills the learner wants to do unaided. Hint use is in `evidence.jsonl` but nobody reviews it.

## Source

Stanford CS193T Lecture 8, "Staying Sharp: How to Use AI for Learning", Cynthia Bailey (Stanford Online, YouTube `RMt6D0oxBDg`). The relevant parts:

- Herb Simon: learning results only from what the student does and thinks (~07:30).
- Bloom's taxonomy (Bloom 1956; Anderson & Krathwohl 2001). Learners believe they are higher on it than they are. AI-generated practice exams keep the learner at understand/apply; writing your own questions pushes to analyze/evaluate (~09:00–19:00).
- The artifact was never the point. State the why behind each task (~23:00).
- Transfer, and the harder stage: a mix where the learner must recognize which skill applies (~28:00).
- Productive struggle (~29:30) and expectation failure (~32:00). The research-backed form of expectation failure is the hypercorrection effect (Butterfield & Metcalfe 2001): high-confidence errors are the ones most likely to be corrected.
- No-delegation zones and an AI dependency log reviewed periodically (~41:00–45:00).
- Responsible use changes with expertise (~46:00).

## Solution

| # | Ticket | Fixes gap |
|---|---|---|
| 01 | Opaque node handles in tag lines | 1 |
| 02 | Confident errors come back first | 2 |
| 03 | Start practice difficulty from the node's status | 3 |
| 04 | Milestones name a Bloom level and an output's purpose | 4 |
| 05 | Author and critique prompts, gated by milestone level | 5 |
| 06 | Unaided skills and a reliance line | 6 |

Order: 01, 02 and 04 can start in parallel. 03 follows 02 (same file). 05 follows 01, 03 and 04. 06 follows 04 and 05.

## Decisions

- **Handles, not hidden tags.** Hiding tags (HTML comments, end-of-message placement) depends on how each client renders markdown and is unverified. A handle derived from the node id works in every client and needs no graph schema change.
- **Bloom-level tasks are orthogonal to status.** Status stays a retrieval-strength ladder. Analyze and evaluate evidence gets its own `task` field and its own gate words, so a node can be `automatic` and never `authored`.
- **New gate words, one grammar.** `Gate:` keeps `<node> <status>` and gains `<node> authored`, `<node> critiqued` (05) and `<node> unaided` (06). `parseGate` stays the only parser.
- **Migrate, don't fork.** Every committed curriculum is rewritten to the new shape in the ticket that changes it. No legacy branch in the checker. Today that is `courses/ccna-200-301-v2`. `systems-design-and-architecture` exists only as uncommitted files on one machine; migrate it too if it is committed by then.
- **Old logs stay readable.** Captured sessions with readable ids or `new:<slug>` still parse. Evidence lines without `task` read as `recall`.

## Out of scope

- AI-use disclosure on outputs, and model cards (lecture ~50:00 on).
- A hostile-reviewer Editor mode.
- Status decay after later failures. `status()` still counts the best evidence ever. 02 brings failed nodes back sooner but does not lower their status.

## Settled during triage

- 05: `create`-level milestones gate on `critiqued` nodes plus an existing output file. A stricter rule waits for an Editor protocol change.
- 06: the `HEAVY` threshold is 0.25 of answers given at hint 4/4. Revisit after two weeks of real evidence.
