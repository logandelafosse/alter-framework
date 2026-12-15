# Writing a lesson

Craft rules for each part of `lessons/week-NN.json`. The [skill](SKILL.md) says when to read each section.

Text fields may use `backticks` for inline code. Nothing else is interpreted. Sentence case, no emoji. State facts and their consequences; leave out praise.

## Frame

- `title`: what the learner can do after the page, in sentence case. "Read the SQL your ORM sent", not "Week 0: SQL basics".
- `why`: two to four sentences tying the week to the learner's destination and baseline in `curriculum.md`. Name their situation (their incident, their job, their exam), then say what this week makes possible and what later weeks build on it.
- `objectives`: 2 to 5 things they can do by the end, each starting with a verb a teammate could check: find, label, say, read, explain why.

## Steps

A step teaches one node so that someone at the learner's baseline can follow it without the Tutor.

- `heading` states the step as a claim: "WHERE keeps only rows where its condition is true".
- `predict` is a short think-first question shown above the step. It invites a guess and hides nothing.
- `paragraphs`: 1 to 4 paragraphs, 220 words at most across them. Define each term the first time it appears. Give the reason, not only the rule. Cover the trap a newcomer falls into (the `NULL` row that vanishes, the model association with no constraint behind it). If it needs more room, it is two steps.
- Order steps so each one uses only what earlier steps taught.
- Every claim comes from a `library.md` source. When the library is silent on something, leave it out.

## Worked examples

`example` shows the step happening: `{ "title", "code", "explain" }`.

- `code` is verbatim: a statement and its real output, a real log line, a real error message, a terminal session. Run it on a throwaway setup when you can, or copy it from a `library.md` source. Output you have neither run nor read in a source is left out.
- When output is trimmed, say so in `explain`.
- `explain` points at the part of `code` that matters, by name: "`$1` is `'open'`", "the error names the constraint".
- A step whose idea has nothing to run or show gets `"example": null`.

## Figures

The figure shows the structure the words describe: rows a filter keeps, a plan tree, two sessions and the lock between them, a table and the table its key points at. It earns its place by making the step faster to grasp.

- One inline `<svg>` with `role="img"`, an `aria-label` that says in words what it shows, and a `viewBox`.
- Color comes only from design tokens: `fill="var(--accent)"`, `stroke="var(--line-2)"`, `fill="var(--fg-2)"`, `fill="var(--sunken)"`, `fill="var(--accent-muted)"`. Code-like labels use `style="font-family: var(--font-mono)"`.
- Gold (`--accent`) marks the one thing the step is about. Everything else is `--fg-*` and `--line-*`.
- Every state carries a word and a shape as well as a color: filled versus hollow dot, solid versus dashed box, a struck-through row.
- SVG collapses repeated spaces. Give each column of text its own `<text>` with its own `x`, or add `white-space: pre` to its style for aligned terminal output.
- Size boxes to their longest line, and keep every label inside the `viewBox`. `inspect-lesson.mjs` flags text that collides or runs past its box.
- The checker accepts only plain drawing: shapes, paths, text and groups. No scripts, event attributes, `<image>`, `<foreignObject>`, `<use>` or URLs.
- `caption` is one sentence that tells the learner how to read the figure: "Filled dot and solid box: kept. Hollow dot and struck-through row: dropped."

## Quiz

At least 3 items, usually 6 to 8. The quiz comes after the teaching and makes the learner use it.

- Each `prompt` puts the idea to work on a case: predict the rows, read a log line, name the error, choose the command. Recalling the explanation word for word is not a question.
- `cue` is `familiar` when the case looks like the lesson's, and `new` for a different case or context. At least two items are `new`.
- An item that needs two nodes together lists both in `nodes`.
- `answer` is short enough to compare at a glance. `why` is one sentence: the reason.
- Every step's node is tested at least once.

## Lab

The lab is the week's milestone, done for real.

- `title` names the real task: "Read one statement your app really sent".
- `steps`: 2 to 8 imperative steps, in order, on a setup the learner can throw away. The first step names that setup. Written output goes to `courses/<topic-slug>/outputs/week-NN.md`, where the Editor can pick it up.
- `done` restates the milestone's "Done when" in the learner's terms, and says it is the milestone.
