# The Box — ALTER shared state model

Each learning goal lives in its own folder under `courses/<topic-slug>/`, where `<topic-slug>` is a lowercase-hyphen slug (e.g. `systems-design`, `cajun-french`). The five roles read and write these files; the files — not conversation memory — carry state between roles.

```
courses/<topic-slug>/
  curriculum.md   # Advisor → Librarian, Tutor
  library.md      # Librarian → Tutor
  notes/          # Tutor → session log (one file per session)
  outputs/        # learner → Editor (drafts)
  insights.md     # Roommate → record
  progress.md     # Orchestrator ↔ all
  graph.json      # Registrar → all (what was taught, how ideas connect)
  evidence.jsonl  # Registrar, outside tools → all (what the learner showed); gitignored
  sessions/       # session capture → Registrar (verbatim logs); gitignored
```

`sessions/` and `evidence.jsonl` hold raw conversations and personal performance data. The repo is public, so `.gitignore` keeps both out of git. `graph.json` is committed.

Validate every file a course folder has with `node scripts/check-box.mjs courses/<topic-slug>`. It runs each checker below on the files that exist.

## curriculum.md (Advisor)

Must start with a YAML frontmatter block, then three sections, in order.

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

## Milestones

<!-- weekly checkpoints, each with a verifiable outcome -->
```

- `destination` must be checkable — a neutral observer could say whether it's done.
- The `Cut list` is as important as the `Sequence`.
- `Milestones` are weekly, concrete, and finishable.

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

One file per session. Frontmatter with `date` and `topic`, then a `## Confusions` section and an `## Active-recall prompts` section.

## insights.md (Roommate)

A dated list of `analogy` / `source-domain` / `application` triples.

## progress.md (Orchestrator)

```markdown
---
topic: <slug>
started: <YYYY-MM-DD>
---

## Milestones

- [ ] Week 1 — <verifiable outcome>
- [ ] Week 2 — <verifiable outcome>

## Streak

<!-- last active date + consecutive active days -->

## Coverage

<!-- fraction of milestones completed -->
```

The orchestrator checks off milestones as the learner completes them and updates the streak and coverage on each session.

## graph.json (Registrar)

The ideas taught in this course and the reasoning steps between them. The Registrar proposes changes from a session log, and `scripts/merge-session.mjs` writes them (issue 03, not built yet). No role edits the file by hand.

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
  "confidence": 70, "hints": 1 }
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

The fourth hint is the full answer. A line with `hints: 4` counts as a fail whatever its `outcome` says.

A node's status is computed from its evidence by `status()` in `templates/shared/src/learner/status.ts` and is never stored. Only an effective success counts: `outcome: "success"` with fewer than 4 hints. The status is the highest level whose condition holds.

| Status | Condition |
|---|---|
| `taught` | no effective success |
| `recalled` | at least one effective success |
| `transferred` | an effective success with `cue: "new"` |
| `automatic` | effective successes with a `constraint` or `combined` of 2 or more, on at least two different dates |

Validate with `node scripts/check-evidence.mjs courses/<topic-slug>/evidence.jsonl courses/<topic-slug>/graph.json`. Every error names its line number.

## sessions/ (session capture)

One verbatim session log per file, `sessions/<session-id>.json`, normalized from `opencode export <id>` or a Claude Code transcript (issue 02, not built yet). The Registrar writes its proposal for a session next to it as `sessions/<session-id>.proposal.json`. The session checker skips proposals.

```json
{
  "id": "ses_abc",
  "source": "opencode",
  "started": "2026-12-03T09:00:00.000Z",
  "messages": [
    { "id": "msg_123", "role": "assistant", "text": "[predict nodes=hash-ring]\n...", "at": "2026-12-03T09:00:01.000Z" }
  ]
}
```

- `source` is `opencode` or `claude-code`.
- `started` and each message's `at` are ISO timestamps.
- `role` is `user` or `assistant`.
- Message ids are unique in the file, because graph and evidence sources point at them.

Validate with `node scripts/check-session.mjs courses/<topic-slug>/sessions/<session-id>.json`.
