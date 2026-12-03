# Practice mode

Status: ready-for-agent

## What to build

A practice mode for the Tutor (or a separate agent if the prompt grows too large). It picks nodes from the graph by status and how recently they were seen. It poses prompts, each tagged with its node ids. It adjusts three controls: how many nodes a prompt combines, how familiar the cue is, and a constraint the course defines (time pressure, no reference, a new context). It aims for roughly 70–85% success and gives hints, not answers. Prompts from the learner's own files (a problem set, an exam) are allowed too, tagged the same way.

The node picker and the difficulty controller are pure functions in `templates/shared` (history in, next prompt spec out), unit-tested. The agent asks the script what to pose next instead of deciding by itself.

## Acceptance criteria

- [ ] Every prompt in a session log names its node ids.
- [ ] After three successes in a row the next prompt is harder on at least one control; after two failures, easier.
- [ ] Results reach `evidence.jsonl` through the Registrar.

## Blocked by

03, 04
