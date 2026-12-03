# Graph viewer template

Status: ready-for-agent

## What to build

A `templates/knowledge-graph` app (React + Vite, using `templates/shared`) that loads every course's `graph.json`, and `evidence.jsonl` when present. Nodes are colored by status, with a word and shape as well as color (pedagogy skill rule). A layout option puts reasoning depth on the Y axis, so premises sit below conclusions. Selecting a node shows the session excerpts it came from and its evidence history. Cross-course links are drawn.

## Acceptance criteria

- [ ] Loads the fixture graphs from issue 01 and a real course.
- [ ] Depth layout is a pure function, unit-tested to place every conclusion above all its premises.
- [ ] Works with the keyboard alone and respects reduced motion.

## Blocked by

01, 03
