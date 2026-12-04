# Learning effort: a learner model that keeps the struggle

Status: needs-triage

## Problem Statement

ALTER can make learning feel easy in the wrong way. When an AI explains, fixes and summarizes, the learner follows along and feels progress, but the effort that builds usable knowledge (retrieving, predicting, producing) never happens. That is an illusion of learning, and it is the biggest risk of learning with AI.

ALTER also cannot see what the learner understands. `progress.md` counts milestones, streak and coverage, which measure what the learner went through, not what they can recall. Tutor notes are dated summaries that no role reads back in a structured way, so no session can target a weakness found in an earlier one.

Source of the idea: "Agent Harness for Learning Things" (YouTube). It describes a probe → plan → teach loop, raw-thinking capture, adaptive practice, and a graph of propositions and reasoning chains extracted from chat logs.

## Principle

ALTER takes over the work *around* learning (finding sources, planning, scheduling, bookkeeping) and never the learning itself. Explanations should be easy: one reasoning step at a time, each landing as obviously true. Retrieval and production should be effortful: recall that succeeds with effort. How much is left to the learner grows with expertise (expertise reversal: novices learn more from worked examples, experts from problems).

## Solution

Two new data structures in the box, kept separate on purpose:

- **The graph** (`graph.json`) holds *what has been taught and how ideas connect*. It is extracted from verbatim session logs. Nodes are propositions ("Consistent hashing limits how many keys move when a node joins") or skills ("Can find the subnet for a given host count"). Links are reasoning steps: these premises lead to this conclusion. Links may cross courses.
- **The evidence** (`evidence.jsonl`) holds *what the learner showed they can do*. Each line is one observation about one node: success or failure, under what cue and constraint, with the learner's confidence. Sessions, Editor rounds and outside tools (Causer, Consigne) all append to it.

A node's **status** is computed from its evidence by a pure function, never stored:

| Status | Meaning |
|---|---|
| taught | in the graph, no successful recall yet |
| recalled | recalled when the cue resembles the lesson |
| transferred | recalled from an unfamiliar cue or in a new context |
| automatic | recalled under a constraint (time pressure, combined with other nodes, no reference) on at least two separate days |

A new role, the **Registrar** (the office that keeps a student's transcript), reads each finished session's log and writes its nodes, links and evidence. Every other role reads the graph and the evidence instead of guessing.

The teaching loop changes to make the learner do the work:

- **Probe** the edge of what the learner knows before the Advisor plans, and seed the graph from it.
- **Teach** in steps of *predict → explain one step → check*, with hints before answers.
- **Capture** a line of raw thinking and a 0–100 confidence with every answer.
- **Practice** as its own mode: prompts tagged with node ids, difficulty tuned by how many nodes a prompt combines, how familiar the cue is, and a subject-specific constraint, aiming for roughly 70–85% success.
- The **Editor** locates problems and waits instead of fixing them. The **Roommate** asks the learner to map an idea to the other domain before offering its own analogy. The **Orchestrator** reports a retrieval ratio per session, tracks calibration, and checks milestones off only when the evidence supports them.

## Data shapes

`courses/<slug>/sessions/<session-id>.json`: a verbatim session log, normalized from `opencode export <id>` or a Claude Code transcript. **Gitignored**: the repo is public and logs are personal.

`courses/<slug>/graph.json`:

```json
{
  "version": 1,
  "nodes": [
    { "id": "consistent-hashing-key-movement", "kind": "proposition",
      "statement": "Consistent hashing limits how many keys move when a node joins.",
      "sources": [{ "session": "ses_abc", "message": "msg_123" }] }
  ],
  "links": [
    { "from": ["hash-ring", "node-owns-arc"], "to": "consistent-hashing-key-movement",
      "sources": [{ "session": "ses_abc", "message": "msg_130" }] }
  ],
  "extracted": { "ses_abc": { "at": "2026-12-03", "sha256": "…" } }
}
```

- `kind` is `proposition` or `skill`. A link id in another course is written `<course-slug>:<node-id>`.
- Every node and link carries `sources` that point back to the exact message, so the viewer can open the original turn.
- `extracted` makes extraction idempotent. Re-extracting a session first removes that session's earlier sources (and any node or link left with none), then adds the new ones. An unchanged log (same hash) is skipped.

`courses/<slug>/evidence.jsonl`, one object per line, append-only:

```json
{ "node": "consistent-hashing-key-movement", "date": "2026-12-03",
  "source": { "kind": "session", "ref": "ses_abc#msg_140" },
  "outcome": "success", "cue": "new", "combined": 2, "constraint": null,
  "confidence": 70, "hints": 1 }
```

- `outcome` is `success`, `partial` or `fail`. `cue` is `familiar` or `new`. `hints` counts how many hints came before the answer; a success after the final hint (the full answer) counts as `fail`.
- `source.kind` is `session`, `output` or `external`. External sources (Causer, Consigne) write the node id they observed.

## Decisions

- **Graph per course, with links across courses.** It keeps the box self-contained, and the viewer can still load every course into one picture.
- **Status is derived, never stored.** One pure function, tested, is the only definition of "learned".
- **Extraction is an agent; validation and merging are scripts.** The LLM proposes nodes, links and evidence; `scripts/check-graph.mjs` and `scripts/check-evidence.mjs` validate them, as the existing curriculum and library checkers do.
- **What is committed (the repo is public):** `graph.json` is committed. `evidence.jsonl` and `sessions/` are gitignored, because they hold personal performance data and raw conversations. Decided 2026-12-03.
- **Practice spacing starts as a simple interval per status** (see `architecture.md`), not FSRS, until there is enough evidence for FSRS to mean anything.
- **Code layout, data types and the session protocol** are fixed in `architecture.md`.
- **Verbatim logs, not Tutor-written summaries**, are the extraction input, because the learner's raw thinking is the data.

## Validation

Agents can't be unit-tested, so every rule that can be code is code, and the agents only propose. Four layers:

1. **Unit tests (vitest, `npm test` from `templates/`), test-first.** Pure functions for everything deterministic: `status()`, merging a Registrar proposal into the graph (idempotent per session), the session normalizers, the practice difficulty controller and node picker, the retrieval ratio, calibration, the milestone gate, and the viewer's depth layout.
2. **Box checkers (`scripts/check-*.mjs`).** One checker per file, plus `check-box.mjs` for a whole course folder. A test runs each checker on its valid and invalid fixtures, and on every course committed in `courses/`. A test fails if `sessions/` or `evidence.jsonl` is not gitignored.
3. **Transcript lint and agent evals (`scripts/eval/`, run on demand, not in CI).** Committed synthetic session fixtures go through the real Registrar with `opencode run`; the result must pass the checkers, cite only messages that exist, and come out the same on a second run. A scripted learner with a planted misconception runs the Tutor; a deterministic lint checks the transcript for predict → explain → check on every step, a thinking and confidence request on every answer, the hint ladder before any answer, and a turn-length cap.
4. **CI (GitHub Actions).** Layers 1 and 2 plus `npm run build` on every push and pull request. Layer 3 needs model keys and costs money, so it runs by hand before merging a change to an agent prompt.


## Out of scope

Real-time extraction during a session, dictation, a desktop app, and editing the graph by hand in the viewer.

## Issues

1. Graph and evidence schemas, validators and the status function
2. Session capture: export verbatim logs into the box
3. Registrar: extract nodes, links and evidence from a session
4. Tutor teaching loop: predict → explain → check, hints, thinking and confidence
5. Practice mode
6. Graph viewer template
7. Editor, Roommate and Orchestrator changes
8. Probe before the Advisor plans
9. Pedagogy skill additions
10. Transcript lint and agent evals
