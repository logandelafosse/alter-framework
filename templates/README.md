# ALTER learning apps

An npm-workspaces monorepo of React + Vite study apps sharing one design system (`@alter/shared`).

## Apps

| App | Method |
|---|---|
| `spaced-repetition` | SM-2 flashcards (again / hard / good / easy) |
| `socratic-quiz` | active recall — self-answer before reveal |
| `feynman` | explain in plain language, spot jargon gaps |
| `progress-dashboard` | milestones, streak, coverage |
| `cornell-notes` | cue/recall two-column notes |
| `knowledge-graph` | course graph by status and reasoning depth |

## Shared package

`@alter/shared` exports the design tokens (`styles/tokens.css`), base UI components (`Button`, `Card`, `Chip`, `StateNote`, `GradeBar`, `MasteryDot`, `ProgressRing`), a pure SM-2 scheduler (`srs.ts`), and a localStorage adapter (`storage.ts`).

### Learner modules

`shared/src/learner/` holds the learner model: the graph of taught ideas and the evidence of what the learner can do. The modules are pure TypeScript with no React, CSS or DOM. They use only erasable syntax, so Node 22.18+ runs them directly and the box checkers in `scripts/` import them.

| Module | Exports |
|---|---|
| `types.ts` | `Graph`, `Evidence`, `Session`, `Proposal`, `Status` and the types they use |
| `graph.ts` | `parseGraph`, `validateGraph` |
| `evidence.ts` | `parseEvidenceLine`, `parseEvidenceFile` |
| `session.ts` | `parseSession` |
| `capture.ts` | `fromOpencode`, `fromClaudeCode`, `serializeSession`: raw session logs to a `Session` and its file text |
| `status.ts` | `status`, `HINT_LADDER` |
| `combine.ts` | `combineGraphs`, `qualify`: every course's graph and evidence as one graph with qualified ids |
| `learned-page.ts` | `renderLearned`, `layoutMap`: the learned map page |
| `page.ts` | escaping, script-safe JSON, offline tokens and the mode toggle shared by rendered pages |
| `lesson.ts` | `parseLesson`, `renderLesson`, `evidenceLine`: a week's lesson spec to a self-contained HTML page |
| `shape.ts` | the shape checks the parsers share |

There is no barrel file. Import the module you need with its `.ts` extension:

```ts
import { status } from '@alter/shared/learner/status.ts';
```

`parseGraph`, `parseEvidenceLine` and `parseSession` take `unknown`, and `parseEvidenceFile` takes the text of `evidence.jsonl`. Each returns `{ ok: true, value }` or `{ ok: false, errors }`. The file shapes are in `docs/box.md`.

## Commands (run from `templates/`)

```bash
npm install        # once
npm test           # unit tests, box checkers on their fixtures and on courses/
npm run build      # build all apps (dist/ per app)
npm run dev --workspace spaced-repetition   # dev server for one app
```

`npm test` runs every `*.test.ts` under `templates/`. `shared/src/learner/checkers.test.ts` also runs each `scripts/check-*.mjs` on its fixtures in `scripts/fixtures/`, runs `check-box.mjs` on every course committed in `courses/`, and fails if `.gitignore` stops ignoring `courses/*/sessions/` or `courses/*/evidence.jsonl`. CI runs `npm ci`, `npm test` and `npm run build` on every push and pull request.

The scheduler and storage are pure, framework-free, and unit-tested. Style only from `var(--*)` tokens — no raw hex values.
