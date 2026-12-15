# Learning effort: architecture

Every issue follows this file. Change it only with the lead's agreement.

## Where code lives

- **Pure logic:** `templates/shared/src/learner/*.ts`. It is framework-free, uses no CSS and no DOM, and every module has a `*.test.ts` next to it (vitest, written test-first).
  - Use only erasable TypeScript: no `enum`, no `namespace`, no parameter properties. Node 22.18+ then runs these files directly through type stripping.
  - Imports between learner modules use explicit `.ts` extensions, for example `import { parseGraph } from './graph.ts'`.
  - `templates/shared/tsconfig.json` gets `"allowImportingTsExtensions": true`.
  - There is **no barrel file**. Each consumer imports the module it needs, so parallel issues never edit one shared index.
  - `templates/shared/package.json` exports `"./learner/*": "./src/learner/*"`, so apps import `@alter/shared/learner/status.ts`.
- **CLIs:** `scripts/*.mjs`. These are thin wrappers that read files, call the learner modules through a relative path (`../templates/shared/src/learner/<m>.ts`), print results and set the exit code. They use the existing exit convention: 0 valid, 1 invalid, 2 usage or IO error.
  - A CLI never holds logic that a test can't reach.
- **Agents:** `.agents/agents/*.md`. An agent never computes a number or edits `graph.json` or `evidence.jsonl` by hand. It runs a script.

## Data shapes (`learner/types.ts`)

```ts
type Kind = 'proposition' | 'skill';
type SourceRef = { session: string; message: string };
type GraphNode = { id: string; kind: Kind; statement: string; sources: SourceRef[] };
// A link endpoint in another course is "<course-slug>:<node-id>".
type Link = { from: string[]; to: string; sources: SourceRef[] };
type Graph = {
  version: 1;
  nodes: GraphNode[];
  links: Link[];
  extracted: Record<string, { at: string; sha256: string }>; // session id → when, log hash
};

type Outcome = 'success' | 'partial' | 'fail';
type Cue = 'familiar' | 'new';
type Task = 'recall' | 'author' | 'critique'; // a line with no task reads as recall
type EvidenceSource = { kind: 'session' | 'output' | 'external'; ref: string }; // session ref: "<session-id>#<message-id>"
type Evidence = {
  node: string; date: string /* YYYY-MM-DD */; source: EvidenceSource;
  outcome: Outcome; cue: Cue; combined: number /* ≥1 */; constraint: string | null;
  confidence: number | null /* 0–100 */; hints: number /* 0–HINT_LADDER */; task: Task;
};

type Status = 'taught' | 'recalled' | 'transferred' | 'automatic';

type Role = 'user' | 'assistant';
type Session = {
  id: string; source: 'opencode' | 'claude-code'; started: string /* ISO */;
  messages: { id: string; role: Role; text: string; at: string }[];
};

// What the Registrar writes for one session. merge.ts applies it.
type Proposal = {
  session: string; sha256: string; at: string;
  nodes: { id: string; kind: Kind; statement: string; messages: string[] }[];
  links: { from: string[]; to: string; messages: string[] }[];
  evidence: (Omit<Evidence, 'source'> & { message: string })[];
};
```

Every parser takes `unknown` and returns `{ ok: true, value } | { ok: false, errors: string[] }`. The boundary is the only place that checks shape. Code inside trusts the types.

Clock time (`learner/clock.ts`):

```ts
type TimeMode = 'tutor' | 'practice' | 'probe' | 'editor' | 'roommate' | 'lesson'
  | 'lab' | 'reading' | 'video' | 'mock-exam' | 'other';
type TimeEntry = {
  ref: string; mode: TimeMode; date: string /* YYYY-MM-DD */; start: string | null /* ISO */;
  activeMinutes: number; wallMinutes: number; nodes: string[]; note: string | null;
};
```

## Rules shared by modules

- `HINT_LADDER = 4`: nudge, point to the spot, partial explanation, full answer. `hints === HINT_LADDER` means the answer was given, so that evidence counts as `fail` whatever its outcome says.
- **Status** is the highest level whose condition holds, counting only effective `recall` successes (outcome `success` and `hints < HINT_LADDER`). Author and critique evidence never changes it; milestone gates read it as `authored` and `critiqued`:
  - `recalled`: at least one effective success
  - `transferred`: an effective success with `cue: 'new'`
  - `automatic`: effective successes with `constraint !== null || combined >= 2` on at least two distinct dates
- **Clock time**: `IDLE_CAP_MINUTES = 10`. Active time is the sum of gaps between messages (or seconds of page activity) with each gap capped at 10 minutes. In `time.jsonl` the latest line for a ref wins.
- **Practice spacing** uses a simple rule, not FSRS, until there is enough evidence for FSRS to mean anything. A node is due when the days since its last evidence are at least the interval for its status: taught 1, recalled 3, transferred 7, automatic 21. A node with no evidence is due.
- **Surprises** (hypercorrection): when a node's last graded evidence is a miss (`fail`, `partial`, or the full answer given) with `confidence >= 70`, and no effective success comes after it, the node is due one day later whatever its interval, and sorts ahead of every other due node.
- **Starting difficulty** (expertise reversal): a practice session starts from the status of the first due node, or the weakest node of a learner's own problem. `taught` and `recalled` start at `combined 1, familiar`; `transferred` at `combined 1, new`; `automatic` at `combined 2, new` with the first course constraint. Outcomes then harden or ease from there.
- **Turning the pool**: within a session the evidence is not merged yet, so the number of prompts already asked (the length of `--outcomes`) rotates the due list. Each prompt starts from the next due node.
- **Higher-order prompts**: when the head node is `transferred` or better, it gets `[author]` until it has an effective author success, then `[critique]` until it has an effective critique success. Every third critique, counted over the course's first-attempt critique evidence plus the prompts asked this session, has no planted flaw.

## Session protocol (Tutor, practice, Editor, probe)

The protocol is structured so that the Registrar and the transcript lint read it deterministically.

- **Each assistant turn** in a teaching, practice or probe session starts with one tag line:
  - `[predict nodes=n3fa2c1,new:1]`
  - `[explain nodes=n3fa2c1]`
  - `[check nodes=n3fa2c1 cue=familiar combined=1]`
  - `[hint 2/4 nodes=n3fa2c1]`
  - `[practice nodes=n3fa2c1,new:1 cue=new combined=2 constraint=timed]`
  - `[probe nodes=n3fa2c1]`
  - `[author nodes=n3fa2c1]` (Practice: write a question that tests the idea)
  - `[critique nodes=n3fa2c1]` (Practice: judge a worked answer; `next-prompt.mjs` prints `FLAW yes|no` on its own line, never in the tag)
  - `[locate]` (Editor)
  - `[revise]` (Editor)
  - `[map]` (Roommate)
  - `nodes=` names a graph node by its **handle**, or `new:<n>` (`new:1`, `new:2`, ... per session) for an idea not yet in the graph. The learner reads every tag, so a tag never names the idea it tests. `handle(id)` (`learner/handle.ts`) is `n` plus six hex digits of an FNV-1a hash of the id. `validateGraph` rejects colliding handles and ids shaped like a handle. `draftProposal` resolves a handle to its id; a raw id or `new:<slug>` from an older log still resolves. `scripts/status.mjs` prints `<handle> <node-id> <status>`, and `next-prompt.mjs` prints handles.
- **Each learner answer** to a predict, check, practice, probe, author or critique turn contains these lines:
  ```
  answer: ...
  thinking: ...
  confidence: 0-100
  ```
- `learner/protocol.ts` parses both. The transcript lint (`learner/lint.ts`) and the Registrar's instructions use only this parser's view of a session.

## Files in the box

| File | Written by | Git |
|---|---|---|
| `graph.json` | `scripts/merge-session.mjs` | committed |
| `evidence.jsonl` | `scripts/merge-session.mjs`, external tools | ignored |
| `sessions/<id>.json` | `scripts/capture-session.mjs` | ignored |
| `sessions/<id>.proposal.json` | Registrar | ignored |
| `time.jsonl` | `scripts/capture-session.mjs`, `scripts/log-time.mjs` | ignored |

Test fixtures live in `scripts/fixtures/` (for the box checkers) and next to the tests (for the learner modules).
