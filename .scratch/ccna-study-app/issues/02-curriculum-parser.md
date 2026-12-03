# Parse curriculum.md and progress.md into a typed course model

Status: resolved
Type: task

## What to build

A pure, framework-free module `templates/ccna-study/src/course.ts`, test-first with vitest (`course.test.ts`), that turns the raw text of the box files into:

```ts
type Tier = 'refresh' | 'learn' | 'leverage';
interface Topic {
  id: string;             // "1.1" ... "5.6"
  title: string;          // full blueprint wording
  verb: string;           // Diagnose, Configure, ...
  tier: Tier;
  hours: number;
  weeks: number[];        // "week 12-13" -> [12, 13]
  domain: string;         // "1.0"
  subtopics: { id: string; title: string }[];
  concepts: string[];
  commands: string[];
  labs: string[];
  mastery: string;
}
interface Milestone { week: number; start: string; focus: string; doneWhen: string; }
interface Course { topic: string; destination: string; baseline: string; timeBudget: string; topics: Topic[]; milestones: Milestone[]; }
```

Formats in `courses/ccna-200-301-v2/curriculum.md` (generated, so they're regular):

- Frontmatter keys: `topic`, `destination`, `baseline`, `time_budget`.
- Each topic in `## Sequence` starts with ``N. **<id> <title>** — <Verb> · <tier> · <hours> h · week <W or W1-W2> · domain <D>``. Its nested bullets are `- Subtopics: <id> <title>; <id> <title>`, `- Key concepts:` (followed by `- [ ] ...` items), ``- Commands: `cmd`; `cmd` `` (client-OS entries aren't in backticks), `- Labs:` (followed by `- [ ] ...`), and `- Mastery check: ...`. Steps 0 (lab setup) and the last two (integration, review) have no topic ID; skip them.
- `## Milestones` lines: `- Week <n> (<YYYY-MM-DD>) — <focus>. Done when: <text>`.

Also parse `progress.md` milestone lines (`- [ ]` / `- [x] Week <n> ...`) into a `Set<number>` of completed weeks.

Domain titles and weights aren't in the file body as structured data; hard-code the five domains (id, title, weight) in `course.ts` from the Cisco blueprint: 1.0 Network Infrastructure and Connectivity 25, 2.0 Switching and Network Access 25, 3.0 IP Routing 20, 4.0 Network Services and Security 20, 5.0 AI, and Network Operations and Management 10.

## Acceptance criteria

- [x] Tests run against the real `courses/ccna-200-301-v2/curriculum.md` and assert: 29 topics with IDs in blueprint order; 30 subtopics in total; 26 milestones (weeks 0-25); topic 3.3 has weeks [12, 13]; topic 1.6's commands include the three client-OS entries.
- [x] A malformed-input test: a missing `## Milestones` section throws an error that names the section.
- [x] No React or DOM imports in `course.ts`.

## Blocked by

- 01-scaffold-ccna-study-workspace

## Comments

- 2026-12-03 (agent): Resolved. `course.test.ts` written first (failed: module missing), then `course.ts`. 18 tests against the real box files: 29 topics in blueprint order, 30 subtopics, 26 milestones (weeks 0-25), 3.3 weeks [12, 13], 1.6's three client-OS command entries, plus malformed-input tests (missing `## Milestones`, missing `## Sequence`, missing frontmatter, a bad topic header naming its ID). `npm test` (44 passing) and `npm run build` pass from `templates/`.
- Decisions: `parseCourse` returns topics in blueprint order (the curriculum lists them in study order; `weeks` keeps that order recoverable). Commands split on `;` outside backticks, so un-backticked entries such as 1.6's stay whole. `DOMAINS` is exported from `course.ts`. Test files are excluded from the app's `tsconfig.json` because they use `node:fs` and the app has no Node types. The shell's top bar now shows the parsed counts ("29 topics · 26 milestones"), confirmed in the dev server.
