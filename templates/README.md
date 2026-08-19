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

## Shared package

`@alter/shared` exports the design tokens (`styles/tokens.css`), base UI components (`Button`, `Card`, `Chip`, `StateNote`, `GradeBar`, `MasteryDot`, `ProgressRing`), a pure SM-2 scheduler (`srs.ts`), and a localStorage adapter (`storage.ts`).

## Commands (run from `templates/`)

```bash
npm install        # once
npm test           # scheduler + storage unit tests
npm run build      # build all apps (dist/ per app)
npm run dev --workspace spaced-repetition   # dev server for one app
```

The scheduler and storage are pure, framework-free, and unit-tested. Style only from `var(--*)` tokens — no raw hex values.
