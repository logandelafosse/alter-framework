# Parse curriculum.md and progress.md into a typed course model

Status: ready-for-agent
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

- [ ] Tests run against the real `courses/ccna-200-301-v2/curriculum.md` and assert: 29 topics with IDs in blueprint order; 30 subtopics in total; 26 milestones (weeks 0-25); topic 3.3 has weeks [12, 13]; topic 1.6's commands include the three client-OS entries.
- [ ] A malformed-input test: a missing `## Milestones` section throws an error that names the section.
- [ ] No React or DOM imports in `course.ts`.

## Blocked by

- 01-scaffold-ccna-study-workspace
