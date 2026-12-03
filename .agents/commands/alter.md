---
description: Start or resume an ALTER learning session for a topic.
agent: alter-orchestrator
---

Start an ALTER learning session for the topic: $ARGUMENTS

Begin the Orchestrator workflow at the Advisor step: interview the learner for their goal/destination, current baseline, and weekly time budget, then delegate to the Advisor agent to write `courses/<topic-slug>/curriculum.md`.

If $ARGUMENTS is empty, ask the learner what they want to learn first.
