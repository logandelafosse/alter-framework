---
name: build-lesson
description: Build a lesson page for one week of an ALTER course. Use when the user wants a lesson, lesson page or explainer for a week, or when the Lesson agent or the Orchestrator reaches the lesson step.
---

# Build a lesson

A **lesson** teaches. The learner opens the page and learns the week from it: why it matters, the explanation in steps, a diagram and a worked example for each, the key points, then a quiz, then a lab that is the week's milestone done for real. Most of the page is explanation. A page that is mostly questions has failed, whatever the checker says.

You write one file, `courses/<topic-slug>/lessons/week-NN.json` (`NN` is the two-digit week, `week-00`). Scripts write everything else: the HTML, the graph, the evidence, the progress. Its shape is in `docs/box.md` under `lessons/`; `scripts/build-lesson.mjs` is the final word on it. Run every command from the repository root.

The craft rules for each part are in [WRITING.md](WRITING.md). Each step below names the section to read before you write that part.

## Steps

### 1. Ground the week

Run `node scripts/check-box.mjs courses/<topic-slug>`. Read the week's line in `curriculum.md` `## Milestones` and its step in `## Sequence`, then `library.md`, then `graph.json` if it exists, then `node scripts/status.mjs courses/<topic-slug>`.

Choose the mode:

- **full** when `graph.json` holds nodes for this week's ideas. Use their ids exactly.
- **preview** when it does not and the learner wants the page now. Choose slugs for the ideas and keep them for the whole lesson. The page will work but cannot export evidence.

If `library.md` serves a different milestone than this week, stop and say the Librarian has to curate this week first.

**Done when** you can state the mode, the milestone's "Done when" text, and a list of node ids in reasoning order (premises before the conclusions they lead to), each paired with the `library.md` source it rests on. An idea with no source is left out and named in your report.

### 2. Frame the lesson

Read **Frame** in WRITING.md. Write `why`, `objectives`, `title`, `course`, `week` and `"version": 1`.

**Done when** `why` names the learner's own situation from `curriculum.md`, and every objective is something a quiz item or the lab will check.

### 3. Teach each step

Read **Steps**, **Worked examples** and **Figures** in WRITING.md. Write one step per node, in the order from step 1.

**Done when** every node from step 1 has a step, every step has `paragraphs`, a figure and a worked example (or `"example": null` with the reason in your report), and every claim traces to a `library.md` source.

### 4. Key points

Write `summary`.

**Done when** it has 3 to 7 points and each one restates something a step taught, in one sentence.

### 5. Quiz

Read **Quiz** in WRITING.md. Write `quiz`.

**Done when** every step's node is tested by at least one item, at least two items have `"cue": "new"`, and every objective is checked by an item or by the lab.

### 6. Lab

Read **Lab** in WRITING.md. Write `lab`.

**Done when** someone who follows `lab.steps` has met the milestone's "Done when" from step 1, and `lab.done` says so in the learner's terms.

### 7. Build

Run `node scripts/build-lesson.mjs courses/<topic-slug> <week>`, adding `--preview` in preview mode. Each error names a field; fix the JSON and run it again.

**Done when** it prints `WROTE`. In full mode, `node scripts/check-box.mjs courses/<topic-slug>` also prints `VALID` for the lesson.

### 8. Look at it

Run `node scripts/inspect-lesson.mjs courses/<topic-slug>/lessons/week-NN.html <scratch-dir>`. It needs `playwright-core` (set `PLAYWRIGHT_CORE` to its path if it is not installed in the repo) and Chrome or Chromium. Open every `figure-*` screenshot in both modes, and `page-390-dark.png`.

A figure passes when it shows what its `aria-label` says, every label reads clearly, and nothing collides or spills. Fix the JSON, rebuild, and look again.

**Done when** the script prints `CLEAN` and you have viewed every screenshot it lists from the last run.

### 9. Report

Give the HTML path, the mode, the node ids covered, and the counts of steps and questions. Name anything left out and why. In preview mode, say that export is off and that the page is rebuilt without `--preview` once the Registrar has merged the week's session; node ids may change to the graph's then.
