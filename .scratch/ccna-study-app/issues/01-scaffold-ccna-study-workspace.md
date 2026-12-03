# Scaffold the ccna-study workspace

Status: ready-for-agent
Type: task

## What to build

A new app at `templates/ccna-study/`, copied from `templates/socratic-quiz/`: same `package.json` shape (name `@alter/ccna-study`), `vite.config.ts` alias to `../shared/src/index.ts`, `index.html` with `data-mode="dark" data-density="balanced"` and the title "ALTER — CCNA study". Add `"ccna-study"` to the `workspaces` list in `templates/package.json`. Add `lucide-react` as a dependency if no template already provides icons.

Vite has to read files outside the app root (`../../courses/ccna-200-301-v2/*.md`), so set `server.fs.allow` to include the repo root. The app runs locally on Logan's PC and progress lives in localStorage, which browsers keep separately for each origin. Pin the port so progress doesn't get split: `server: { port: 5173, strictPort: true }` and `preview: { port: 5173, strictPort: true }`.

A shell `App` with four routes or tabs (Dashboard, Topic, Flashcards, Mastery check). Plain state-based routing is fine; don't add a router dependency for four views.

## Acceptance criteria

- [ ] `npm install` then `npm run build --workspace ccna-study` succeed from `templates/`.
- [ ] `npm run dev --workspace ccna-study` shows the shell with the four tabs, styled from shared tokens.
- [ ] `npm run dev` and `npm run preview` both serve on port 5173 and fail loudly if it's taken.
- [ ] A raw import of `../../../courses/ccna-200-301-v2/curriculum.md?raw` works in dev and in the built output.

## Blocked by

None.
