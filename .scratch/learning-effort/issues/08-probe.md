# Probe before the Advisor plans

Status: resolved

## What to build

After the interview, and before the Advisor writes the curriculum, a short probe of quick questions finds the edge of what the learner knows, narrowing in like a binary search. It captures thinking and confidence like any session, so the Registrar seeds the graph and evidence from it. The Advisor then plans the shortest path of prerequisites from the graph to the destination, and the cut list may name "already known" as a reason. Subjects with their own diagnostic (the Louisiana French battery, Causer) feed evidence instead of, or alongside, the generic probe.

## Acceptance criteria

- [x] A new course starts with a seeded graph and evidence, not an empty box.
- [x] `baseline` in `curriculum.md` cites the probe, not only self-report.

## Comments

- 2026-12-03: Probe agent added. The Orchestrator runs it after the interview and runs the Registrar before the Advisor writes. The Advisor stops if the probe has not been merged, and `baseline` must cite the probe session id. A subject diagnostic (Louisiana French battery, Causer) is fed in instead of, or alongside, the generic binary search.

## Blocked by

03
