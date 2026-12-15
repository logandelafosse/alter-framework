# The Box — ALTER shared state model

Each learning goal lives in its own folder under `courses/<topic-slug>/`, where `<topic-slug>` is a lowercase-hyphen slug (e.g. `systems-design`, `cajun-french`). The five roles read and write these files; the files — not conversation memory — carry state between roles.

```
courses/<topic-slug>/
  curriculum.md   # Advisor → Librarian, Tutor
  library.md      # Librarian → Tutor
  notes/          # Tutor → open confusions and next step (one file per session)
  outputs/        # learner → Editor (drafts)
  insights.md     # Roommate → record
  lessons/        # Lesson → week-NN.json (committed), week-NN.html (rendered, gitignored)
  progress.md     # Orchestrator ↔ all
  graph.json      # Registrar → all (what was taught, how ideas connect)
  evidence.jsonl  # Registrar, outside tools → all (what the learner showed); gitignored
  sessions/       # session capture → Registrar (verbatim logs, Registrar proposals); gitignored
  time.jsonl      # capture, lesson pages, the learner → Orchestrator (clock time); gitignored
```

`sessions/`, `evidence.jsonl` and `time.jsonl` hold raw conversations and personal performance data. The repo is public, so `.gitignore` keeps them out of git. `graph.json` is committed.

Validate every file a course folder has with `node scripts/check-box.mjs courses/<topic-slug>`. It runs each checker below on the files that exist.

## curriculum.md (Advisor)

Must start with a YAML frontmatter block, then four sections, in order.

```markdown
---
topic: <slug>
destination: <concrete outcome, one sentence>
baseline: <current level, from the interview>
time_budget: <hours per week, e.g. "6 hours/week">
---

## Sequence

<!-- ordered learning steps; each builds on the last -->

## Cut list

<!-- what to deliberately ignore, each with a reason -->

## Unaided

- <skill>: <why it must stay the learner's>

## Milestones

- Week 1 — <outcome>. Level: <level>. Done when: <check>
- Week 2 — <outcome>. Level: <level>. Output: outputs/<file>.md (exercises: <skill>). Done when: <check>
```

- `destination` must be checkable — a neutral observer could say whether it's done.
- The `Cut list` is as important as the `Sequence`.
- `Unaided` lists the skills the learner said they will perform with no help, AI included, each as `- <skill>: <why>`. It says `None.` when they named none. Practice tests these skills under the reserved constraint `unaided`, which allows no hints.
- `Milestones` are weekly, concrete, and finishable.
- Every milestone line (`- ` or `1. `) has `Level:`, one of `remember`, `understand`, `apply`, `analyze`, `evaluate`, `create` (revised Bloom's taxonomy).
- A milestone line may have `Output: outputs/<file> (exercises: <skill>)`, naming the draft the milestone asks for and the skill it exercises.
- `Level:` and `Output:` come before `Done when:`, which lessons read to the end of the line.

Validate with `node scripts/check-curriculum.mjs courses/<topic-slug>/curriculum.md`.

## library.md (Librarian)

Must start with a YAML frontmatter block, then two sections, in order.

```markdown
---
topic: <slug>
milestone: <which milestone these sources serve>
---

## Sources

- title:
  kind:          # textbook | paper | primary-doc | video | course | tool
  url:
  authority:     # why this source is ground-truth
  use:           # what to read/watch/do with it
  ignore:        # what adjacent noise to skip

## Ignore

<!-- what to avoid entirely, and why -->
```

- At least three sources, each with all six fields.
- `authority` must justify why the source is ground-truth (primary/canonical, not a secondary write-up).
- `## Ignore` is explicit — it's the "defense from distraction".

Validate with `node scripts/check-library.mjs courses/<topic-slug>/library.md`.

## notes/ (Tutor)

One file per session, `notes/<YYYY-MM-DD>.md`, with `-2`, `-3` and so on added for a second session on the same day. The verbatim log in `sessions/` and the Registrar's graph and evidence record what was taught and how the learner did. The notes keep only what those can't hold: what is still confusing and where the next session starts.

```markdown
---
date: <YYYY-MM-DD>
topic: <slug>
---

## Open confusions

- <node id, or a few words naming the new idea>: <what the learner still gets wrong>

## Next step

<the one step the next session starts with, and its node id if it has one>
```

- `## Open confusions` says `None.` when nothing is open.
- The Tutor reads the newest notes file before its first turn and starts from an open confusion if there is one.
- Notes written before this shape have `## Confusions` and `## Active-recall prompts` sections. They have no checker and can stay as they are.

## insights.md (Roommate)

A dated list of `analogy` / `source-domain` / `application` triples.

## progress.md (Orchestrator)

```markdown
---
topic: <slug>
started: <YYYY-MM-DD>
---

## Milestones

- [ ] Week 1 — <verifiable outcome>. Level: <level>. Gate: <node-id> <status>, <node-id> <status>
- [ ] Week 2 — <verifiable outcome>. Level: <level>. Output: outputs/<file>.md (exercises: <skill>). Gate: <node-id> recalled

## Streak

- Last active: <YYYY-MM-DD or —>
- Consecutive active days: <n>

## Calibration

- Readings: <n>
- Gap: <confidence minus outcome, or —>

## Reliance

- Last 7 days: <answers> answers, <hinted> hinted, <given> given<, HEAVY>

## Status

- taught: <n>
- recalled: <n>
- transferred: <n>
- automatic: <n>

## Time

- Total: active <h m>, wall <h m>
- By mode: <mode> <active>, ...
- This week: active <h m>
```

`## Coverage` is gone. Status counts replace it. Milestone lines copy `Level:` and `Output:` from `curriculum.md`. A milestone line with no `Gate:` or no valid `Level:` cannot be checked off, and neither can one whose `Output:` file does not exist. A gate need is `<node-id> <word>`. The word is a status (`taught`, `recalled`, `transferred`, `automatic`), `authored` (an effective author success), `critiqued` (an effective critique success) or `unaided` (recall successes under `constraint: "unaided"` with no hints, on at least two different days).

The gate must test the milestone's level, or the line is blocked:

| Level | The gate needs |
|---|---|
| `remember`, `understand`, `apply` | statuses alone |
| `analyze` | at least one `<node> authored` |
| `evaluate` | at least one `<node> critiqued` |
| `create` | at least one `<node> critiqued`, and an `Output:` |

The Orchestrator does not compute these numbers. It runs:

```bash
node scripts/session-report.mjs courses/<topic-slug> [session-id]
node scripts/milestone-gate.mjs courses/<topic-slug> "<milestone line>"
node scripts/time-report.mjs courses/<topic-slug>
```

`session-report.mjs` prints `TIME` (with a session id), `RETRIEVAL`, `CALIBRATION`, `STATUS` and `RELIANCE answers=<n> hinted=<h> given=<g>`. `RELIANCE` covers the last 7 days and counts each answer once. `given` is answers reached only at hint 4/4. The line ends in `HEAVY` when `given` is more than a quarter of `answers`; `## Reliance` is copied from it. `time-report.mjs` prints the course's `TIME total`, a `MODE` line per mode and a `WEEK` line per ISO week; `## Time` is copied from it. A retrieval line ending in `MOSTLY-READING` means the session was mostly reading. `milestone-gate.mjs` prints `ALLOWED` or `BLOCKED`. Exit 0 is the only permission to change `- [ ]` to `- [x]`.

## graph.json (Registrar)

The ideas taught in this course and the reasoning steps between them. The Registrar proposes changes from a session log, and `scripts/merge-session.mjs` writes them (see [Recording a session](#recording-a-session-registrar)). No role edits the file by hand.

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
  "extracted": { "ses_abc": { "at": "2026-12-03", "sha256": "<64 hex characters>" } }
}
```

- A node `id` is a lowercase-hyphen slug and is unique in the file.
- `kind` is `proposition` (a claim) or `skill` (something the learner can do).
- A link says that the `from` premises lead to the `to` conclusion. `from` has at least one premise.
- A link endpoint in another course is written `<course-slug>:<node-id>`. The checker looks it up in `courses/<course-slug>/graph.json`.
- Every node and every link has at least one entry in `sources`, which points at the session message it came from.
- Links never form a cycle.
- `extracted` maps each extracted session id to the extraction date and the SHA-256 of its log, so re-extracting an unchanged log does nothing.
- Unknown keys are errors.

Validate with `node scripts/check-graph.mjs courses/<topic-slug>/graph.json`.

## evidence.jsonl (Registrar, outside tools)

What the learner showed they can do. Each line is one JSON object about one node. The file is append-only.

```json
{ "node": "consistent-hashing-key-movement", "date": "2026-12-03",
  "source": { "kind": "session", "ref": "ses_abc#msg_140" },
  "outcome": "success", "cue": "new", "combined": 2, "constraint": null,
  "confidence": 70, "hints": 1, "task": "recall" }
```

The example spans three lines for reading. In the file, each object sits on one line.

| Field | Values |
|---|---|
| `node` | a node id in this course's `graph.json` |
| `date` | `YYYY-MM-DD` |
| `source.kind` | `session`, `output` or `external` |
| `source.ref` | `<session-id>#<message-id>` for a session; free text otherwise |
| `outcome` | `success`, `partial` or `fail` |
| `cue` | `familiar` (the prompt resembles the lesson) or `new` |
| `combined` | an integer, 1 or more: how many nodes the prompt combined |
| `constraint` | `null`, or a name such as `timed` |
| `confidence` | `null`, or a number from 0 to 100 |
| `hints` | an integer from 0 to 4: how many hints came before the answer |
| `task` | `recall` (answering or applying), `author` (writing a question that tests the idea) or `critique` (judging a worked answer that uses it). A line with no `task` reads as `recall`. |

The fourth hint is the full answer. A line with `hints: 4` counts as a fail whatever its `outcome` says.

A node's status is computed from its evidence by `status()` in `templates/shared/src/learner/status.ts` and is never stored. Only an effective `recall` success counts: `outcome: "success"` with fewer than 4 hints. Author and critique evidence never changes the status. Milestone gates read it as `authored` and `critiqued`. The status is the highest level whose condition holds.

| Status | Condition |
|---|---|
| `taught` | no effective success |
| `recalled` | at least one effective success |
| `transferred` | an effective success with `cue: "new"` |
| `automatic` | effective successes with a `constraint` or `combined` of 2 or more, on at least two different dates |

Validate with `node scripts/check-evidence.mjs courses/<topic-slug>/evidence.jsonl courses/<topic-slug>/graph.json`. Every error names its line number.

## sessions/ (session capture)

One verbatim session log per file, `sessions/<session-id>.json`. The Registrar's draft and proposal for a session sit next to it as `sessions/<session-id>.proposal.draft.json` and `sessions/<session-id>.proposal.json`. `check-box` skips both.

Capture a finished session with `scripts/capture-session.mjs`:

```bash
node scripts/capture-session.mjs --opencode <sessionID> --course courses/<topic-slug>
node scripts/capture-session.mjs --claude-code ~/.claude/projects/<project-dir>/<session-id>.jsonl --course courses/<topic-slug>
```

- With `--opencode`, the script runs `opencode session export <sessionID>` on OpenCode 2, and `opencode export <sessionID>` on 1.x. With `--claude-code`, it reads the transcript file.
- Only user and assistant text is kept, verbatim. Tool calls, tool results, reasoning and steps are dropped, and so are messages left with no text. From opencode, synthetic and ignored text parts are dropped. From Claude Code, meta, sidechain (subagent), compaction-summary and API-error entries are dropped, and so is user text that is harness output (`<task-notification>`, `<bash-stdout>`, `<local-command-stdout>` and the like).
- A message's text parts are joined with a blank line.
- Message ids come from the source: the opencode message id, the Claude Code API `message.id` for an assistant turn (one turn spans several transcript lines), and the entry `uuid` for a user turn.
- The file has a fixed key order and a trailing newline, so capturing the same session again writes the same bytes. The script checks the result with the session parser before it writes.

```json
{
  "id": "ses_abc",
  "source": "opencode",
  "started": "2026-12-03T09:00:00.000Z",
  "messages": [
    { "id": "msg_123", "role": "assistant", "text": "[predict nodes=n3fa2c1]\n...", "at": "2026-12-03T09:00:01.000Z" }
  ]
}
```

- `source` is `opencode` or `claude-code`.
- `started` and each message's `at` are ISO timestamps.
- `role` is `user` or `assistant`.
- Message ids are unique in the file, because graph and evidence sources point at them.

Validate with `node scripts/check-session.mjs courses/<topic-slug>/sessions/<session-id>.json`.

## lessons/ (Lesson)

One lesson page per milestone week: why it matters, objectives, steps with diagrams and worked examples, key points, a quiz, and a hands-on lab that is the week's milestone. Built after that week's Tutor session has been captured and merged, so its nodes exist in `graph.json`. Before that, `--preview` builds a page without export.

- `lessons/week-NN.json` is the spec the Lesson agent writes, following the `build-lesson` skill (`.agents/skills/build-lesson/`). It is committed.
- `node scripts/lesson-ground.mjs courses/<topic-slug> <week>` prints `READY` only when `curriculum.md` has the week's milestone and `library.md` serves that week; otherwise `BLOCKED` with the reason. `build-lesson.mjs` applies the same gate.
- `node scripts/inspect-lesson.mjs <week-NN.html> <out-dir>` screenshots a built page and reports console errors, sideways scrolling, and figure text that collides or runs past its box.
- `lessons/week-NN.html` is rendered from it by `node scripts/build-lesson.mjs courses/<topic-slug> <week> [--preview]`. It is a single offline file styled by the design system (`tokens.css` and the shared `components.css` inlined, no network loads, fonts fall back to Georgia and system-ui) and is gitignored. Rebuild it rather than editing it.

```json
{
  "version": 1, "course": "<slug>", "week": 0, "title": "...", "why": "...",
  "objectives": ["2 to 5 items"],
  "steps": [{ "node": "<id>", "heading": "...", "predict": "...", "paragraphs": ["1 to 4, <= 220 words in all"],
              "figure": "<svg role=\"img\" aria-label=\"...\">...</svg>", "caption": "...",
              "example": { "title": "...", "code": "...", "explain": "..." } }],
  "summary": ["3 to 7 items"],
  "quiz": [{ "id": "q1", "nodes": ["<id>"], "cue": "familiar", "prompt": "...", "answer": "...", "why": "..." }],
  "lab": { "title": "...", "steps": ["2 to 8 items"], "done": "..." }
}
```

- Text fields may use `backticks` for inline code. `example` may be `null`.
- Every `node` is a node in `graph.json`. Every step's node is tested by at least one quiz item. At least 3 items. Item ids are unique slugs.
- A figure is one inline `<svg>` with `role="img"` and an `aria-label`, colored only with `var(--*)` tokens. Scripts, event attributes, URLs and embedding elements are rejected.
- In the page, steps are read straight through; each opens with a "think first" question that does not hide anything. Each quiz item asks for `answer`, `thinking` and `confidence` before the answer enters the DOM. The learner then grades it: got it, partly, missed it.
- **Export evidence** downloads `week-NN.evidence.jsonl`: one line per graded item and node, `source: { "kind": "external", "ref": "lesson:week-NN#<item-id>" }`, `hints: 0`, `combined` = the item's node count. Record it with:

```bash
node scripts/append-evidence.mjs courses/<topic-slug> week-NN.evidence.jsonl
```

`append-evidence.mjs` accepts only `external` and `output` lines, checks them against the graph, and skips lines already present, so importing the same export twice changes nothing.

- **Export time** (on every page, previews included) downloads `week-NN.time.jsonl`: one `time.jsonl` line with ref `lesson:week-NN` and the page's running totals. The page keeps those totals in `localStorage` per course and week, so closing it and coming back adds to them, and a later export replaces the earlier one. Time on the lab outside the page is not on it; log that by hand (see `time.jsonl` below). Record it with:

```bash
node scripts/log-time.mjs courses/<topic-slug> --import week-NN.time.jsonl
```

Validate with `node scripts/check-lesson.mjs courses/<topic-slug>/lessons/week-NN.json courses/<topic-slug>/graph.json`. `check-box.mjs` runs it on every lesson.

## scenarios/ (lab tickets)

Break-it-then-fix-it tickets for a course with a hands-on lab, each aimed at nodes the learner missed. Written by following the `build-lab-scenario` skill (`.agents/skills/build-lab-scenario/`). Committed.

- `node scripts/scenario-ground.mjs courses/<topic-slug>` prints `READY` with the nodes whose latest answer was a fail or partial and no scenario covers yet, fails first.
- `node scripts/check-scenario.mjs courses/<topic-slug> <file>` checks the shape: keys, nodes in `graph.json`, a `source` URL listed in `library.md` or `objectives.md`, check patterns, and no CLI that would cost the runner the VM. `check-box.mjs` runs it on every scenario.
- `node labs/fortinet/scenario.mjs validate|run|check courses/<topic-slug> <file> --vm <vm>` applies it to the lab. `validate` prints `VALID` only when the checks pass after `base`, fail after `fault`, and pass after `fix`.
- The learner works a ticket in a Practice session, so its result reaches `evidence.jsonl` through the Registrar like any other answer.

The schema is `Scenario` in `templates/shared/src/learner/scenario.ts`.

## time.jsonl (clock time)

How long the learner actually spent. One JSON line per entry, append-only. It is how the course compares real hours against the curriculum's plan.

```json
{ "ref": "ses_abc", "mode": "tutor", "date": "2026-12-03", "start": "2026-12-03T15:00:00.000Z",
  "activeMinutes": 22.5, "wallMinutes": 31, "nodes": ["hash-ring"], "note": null }
```

| Field | Values |
|---|---|
| `ref` | a session id, `lesson:week-NN`, or `manual:<ISO timestamp>` |
| `mode` | `tutor`, `practice`, `probe`, `editor`, `roommate` (sessions); `lesson`; `lab`, `reading`, `video`, `mock-exam` (manual); `other` |
| `date` | `YYYY-MM-DD`, local to the machine that logged it |
| `start` | an ISO timestamp, or `null` for a manual entry |
| `wallMinutes` | first to last moment: a session's first and last message, or the time a lesson page was open and visible |
| `activeMinutes` | the same span with each idle gap capped at 10 minutes (`IDLE_CAP_MINUTES`), so a break does not count. Never more than `wallMinutes` |
| `nodes` | node ids the time went to, when known (a session's tags, a lesson's steps, `--nodes` on a manual entry) |
| `note` | free text or `null` |

When two lines share a `ref`, the later one wins. Re-logging a session or re-exporting a lesson replaces the earlier figure; logging the same line twice is skipped.

Where entries come from:

- **Sessions.** `capture-session.mjs` logs every captured session. The mode comes from the session's tags (`[practice ...]` → practice, `[predict|explain|check ...]` → tutor, and so on; hints alone decide nothing). Active time counts the gaps between messages, so a long think on one question is capped at 10 minutes too.
- **Lesson pages.** The page's **Export time** button (see `lessons/`).
- **Everything outside ALTER**, by hand: a FortiGate lab, a video course, reading, a mock exam.

```bash
node scripts/log-time.mjs courses/<topic-slug> --session <id>          # backfill a session captured earlier
node scripts/log-time.mjs courses/<topic-slug> --import week-NN.time.jsonl
node scripts/log-time.mjs courses/<topic-slug> --manual --mode lab --minutes 45 [--date YYYY-MM-DD] [--nodes a,b] [--note "IPsec lab"]
node scripts/time-report.mjs courses/<topic-slug>
```

Validate with `node scripts/check-time.mjs courses/<topic-slug>/time.jsonl`. Every error names its line number. `check-box.mjs` runs it when the file exists.

## The learned map (all courses)

`node scripts/learned.mjs [repo-root] [--out <dir>]` reads every `courses/*/graph.json` and, when present, the gitignored `evidence.jsonl` next to it, and writes one map of what the learner has learned:

- `learned.json`: every course's nodes as `<course>:<node>`, each with its status and its own evidence, the links (cross-course ones flagged), status counts, and link endpoints no course has recorded.
- `learned.html`: a self-contained page in the design system. A summary of how many ideas are learned, one map with a column per course (premises below their conclusions, cross-course links dashed in gold, each status shown by shape and word as well as color), the evidence behind any idea you select, and a list per course from most learned down.

The output defaults to `<repo-root>/.alter/learned/`, which is gitignored: the map is built from your evidence. Courses without a `graph.json` are listed and skipped.

## Practice

Practice reviews nodes that are already in the graph. It does not choose difficulty itself. Before each prompt it runs:

```bash
node scripts/next-prompt.mjs courses/<topic-slug> --outcomes success,fail,partial --constraints timed,no-reference
```

The script prints one `[practice nodes=... cue=... combined=...]` tag, with nodes named by handle, or `NOTHING DUE`. Each prompt in a session starts from the next due node, so the session moves across ideas.

A node that is `transferred` or better gets higher-order prompts first:

- `[author nodes=<handle>]` until it has an effective author success.
- Then `[critique nodes=<handle>]` until it has an effective critique success. A critique prompt prints a second line, `FLAW yes` or `FLAW no`, which the agent follows and never shows. Every third critique has no flaw. `--nodes` tags a problem the learner brought. The results still reach `evidence.jsonl` only through the Registrar, after the session is captured.

## Recording a session (Registrar)

After a captured Tutor, practice or Editor session, the Registrar records it in `graph.json` and `evidence.jsonl`. It never edits either file. Two scripts do the writing:

```bash
node scripts/draft-proposal.mjs courses/<topic-slug> <session-id>
node scripts/merge-session.mjs courses/<topic-slug> <session-id>
```

| File | Written by | What it holds |
|---|---|---|
| `sessions/<id>.proposal.draft.json` | `draft-proposal.mjs` | One node per id the session's tags name, and one evidence entry per answer and node. Everything the tags and answer lines state is filled in. Handles are already replaced by the node ids they stand for. The Registrar's blanks are `null`, and ideas not in the graph keep their `new:<n>` placeholder until the Registrar names them. |
| `sessions/<id>.proposal.json` | Registrar | The draft with the blanks filled: node kinds and statements, links, and each answer's `outcome`. |
| `graph.json`, `evidence.jsonl` | `merge-session.mjs` | The course graph and evidence with this session's proposal applied. |

- `draft-proposal.mjs` prints `UP-TO-DATE` and writes nothing when `graph.json`'s `extracted` already holds the log's SHA-256.
- An answer to `[author]` or `[critique]` gets that `task`, `cue: "new"`, `combined: 1` and no constraint. Every other answer gets `task: "recall"`.
- An answer after `[hint n/4]` gets `hints: n` and the cue, combined count, constraint and task of the prompt the ladder follows. An answer to a predict or probe gets `cue: "familiar"`, `combined: 1` and no constraint, since nothing has been taught yet.
- `merge-session.mjs` checks the proposal against the log and the graph: every message id exists, evidence cites learner messages, pre-filled fields are unchanged, and every link endpoint is a node or `<course>:<id>`. Evidence from a log without tags must read `cue: "familiar"`, `combined: 1`, `constraint: null`, `confidence: null` and `hints: 0`.
- The merge removes everything the session contributed before (its sources on nodes and links, nodes and links left with none, and evidence whose ref starts with `<session-id>#`), then adds the proposal. Running it twice changes nothing. Output is sorted, so the same inputs give the same bytes.
- It writes nothing unless the merged graph and evidence pass the checkers' parsers, then runs `check-box` on the course.
