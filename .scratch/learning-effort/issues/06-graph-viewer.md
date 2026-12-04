# Graph viewer template

Status: resolved

## What to build

A `templates/knowledge-graph` app (React + Vite, using `templates/shared`) that loads every course's `graph.json`, and `evidence.jsonl` when present. Nodes are colored by status, with a word and shape as well as color (pedagogy skill rule). A layout option puts reasoning depth on the Y axis, so premises sit below conclusions. Selecting a node shows the session excerpts it came from and its evidence history. Cross-course links are drawn.

## Acceptance criteria

- [x] Loads the fixture graphs from issue 01 and a real course.
- [x] Depth layout is a pure function, unit-tested to place every conclusion above all its premises.
- [x] Works with the keyboard alone and respects reduced motion.

## Comments

- 2026-12-03: A coding agent copied the socratic-quiz app into `templates/knowledge-graph`, named the package `@alter/socratic-quiz`, and left a trailing comma in `templates/package.json` that dropped `cornell-notes`. That output was rejected. The viewer was rewritten to import the fixture graphs, load a real `graph.json` and `evidence.jsonl` from file inputs (no committed course has a `graph.json` yet), and place nodes with `depthLayout`. Status uses a word, a shape, and color. `vite build` succeeded. Keyboard arrows move selection. Reduced motion disables transitions.

## Blocked by

01, 03
