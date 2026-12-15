---
topic: systems-design
destination: Design and defend the architecture of a small distributed web service, from requirements to a written tradeoff record.
baseline: Comfortable with one backend language and basic HTTP; no formal systems or architecture background.
time_budget: 6 hours/week
---

## Sequence

1. Read a foundational text on distributed systems to build shared vocabulary.
2. Work through the request lifecycle of a simple web service end to end.
3. Study one real-world system's architecture and its tradeoffs.
4. Design a small system of your own against a concrete brief.

## Cut list

- Consensus protocols in depth (Paxos/Raft internals) — out of scope for the destination.
- Distributed transactions — defer until fundamentals land.

## Unaided

- Writing a tradeoff record: defending a design in writing is the destination itself.

## Milestones

1. Week 1: Summarize the core vocabulary (consistency, availability, latency, throughput). Level: remember.
2. Week 2: Trace a request end to end and explain each hop. Level: understand.
3. Week 3: Write a one-page tradeoff analysis of a real system. Level: analyze. Output: outputs/week-3-tradeoffs.md (exercises: weighing consistency against availability in a real system).
4. Week 4: Produce and defend a design for a small service. Level: create. Output: outputs/week-4-design.md (exercises: turning requirements into a defended architecture).
