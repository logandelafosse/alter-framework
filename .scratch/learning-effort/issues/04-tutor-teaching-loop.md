# Tutor teaching loop: predict, explain, check

Status: ready-for-agent

## What to build

Rewrite `.agents/agents/tutor.md`:

- Read `graph.json` and the evidence first; teach from the learner's edge, not from the start.
- Each step: ask the learner to **predict** the next move, **explain** exactly one reasoning step, then **check** with a question that applies it.
- Hints before answers: nudge, point to the spot, partial explanation, full answer last. Count them.
- Every learner answer carries a line of raw thinking and a 0–100 confidence. The Tutor asks for both in a fixed format the Registrar can read.
- No walls of text: one step per turn.
- The notes file shrinks to what the graph can't hold (open confusions, the next step).

## Acceptance criteria

- [ ] A sample session shows predict → explain → check on every step and the hint ladder at least once.
- [ ] The Registrar extracts thinking, confidence and hint counts from that session without guessing.

## Blocked by

01
