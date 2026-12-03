# Scaffold the ccna-study workspace

Status: resolved
Type: task

## What to build

A new app at `templates/ccna-study/`, copied from `templates/socratic-quiz/`: same `package.json` shape (name `@alter/ccna-study`), `vite.config.ts` alias to `../shared/src/index.ts`, `index.html` with `data-mode="dark" data-density="balanced"` and the title "ALTER — CCNA study". Add `"ccna-study"` to the `workspaces` list in `templates/package.json`. Add `lucide-react` as a dependency if no template already provides icons.

Vite has to read files outside the app root (`../../courses/ccna-200-301-v2/*.md`), so set `server.fs.allow` to include the repo root. The app runs locally on Logan's PC and progress lives in localStorage, which browsers keep separately for each origin. Pin the port so progress doesn't get split: `server: { port: 5173, strictPort: true }` and `preview: { port: 5173, strictPort: true }`.

A shell `App` with four routes or tabs (Dashboard, Topic, Flashcards, Mastery check). Plain state-based routing is fine; don't add a router dependency for four views.

## Acceptance criteria

- [x] `npm install` then `npm run build --workspace ccna-study` succeed from `templates/`.
- [x] `npm run dev --workspace ccna-study` shows the shell with the four tabs, styled from shared tokens.
- [x] `npm run dev` and `npm run preview` both serve on port 5173 and fail loudly if it's taken.
- [x] A raw import of `../../../courses/ccna-200-301-v2/curriculum.md?raw` works in dev and in the built output.

## Blocked by

None.

## Comments

- 2026-12-03 (agent): Resolved. Verified from `templates/`: `npm install`, `npm test` (26 passing), `npm run build` (all workspaces) and `npx tsc --noEmit` in `ccna-study/` pass. Dev and preview both serve on 5173; a second `npm run dev` exits with "Port 5173 is already in use". The raw import of `curriculum.md` renders in dev and in the built preview (shell shows "curriculum.md · 388 lines"), and the curriculum text is present in the built JS. `lucide-react` added (no template had icons). The raw imports live in `src/box.ts` so later issues have one place to read the box from.
