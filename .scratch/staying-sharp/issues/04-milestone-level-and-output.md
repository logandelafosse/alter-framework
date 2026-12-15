# Milestones name a Bloom level and an output's purpose

Status: resolved

## What to build

Every milestone states the level of mastery it needs. A milestone that asks for a draft states what skill the draft exercises.

**Milestone line shape** (`curriculum.md` and `progress.md`):

```markdown
- Week 2 — Subnet a /24 for five departments. Level: apply. Output: outputs/week-2-subnet-plan.md (exercises: choosing a prefix length from host counts).
```

- `Level:` is one of `remember`, `understand`, `apply`, `analyze`, `evaluate`, `create` (Anderson & Krathwohl 2001). Required on every milestone line.
- `Output:` is optional. When present it is a path under `outputs/`, followed by `(exercises: <skill>)`.

**Code.**

- Move the curriculum checker's logic into `learner/curriculum.ts` with `curriculum.test.ts`. `check-curriculum.mjs` becomes a thin wrapper.
- The checker requires `Level:` on every `- ` item under `## Milestones` and validates the `Output:` shape when present.
- `milestone-gate.mjs` checks the file named in `Output:` exists before printing `ALLOWED`.

**Agents and docs.**

- Advisor: pick each milestone's level from the destination. The destination's own level is the last milestone's level. Name an output only when producing it is the practice, and say what it exercises.
- Orchestrator step 6: name the output and its `exercises` line from the current milestone instead of "draft something".
- Editor: read the current milestone's `Output:` line. If the draft does not exercise the named skill, that is the first problem located.
- Pedagogy skill: add **Bloom's taxonomy (revised)**. Name the level, not only the topic. Learners overestimate their level, typically mistaking understanding a worked solution for being able to apply it. *Citation: Bloom (1956); Anderson & Krathwohl (2001).*
- `docs/box.md`: the new milestone shape.

**Migration.** With the Advisor, rewrite the milestones of every committed curriculum to the new shape in this ticket: `courses/ccna-200-301-v2/curriculum.md`, plus `courses/systems-design-and-architecture/curriculum.md` if it has been committed by then.

## Acceptance criteria

- [x] A milestone line without `Level:` fails `check-curriculum.mjs` and names the line.
- [x] `Level: comprehend` fails, listing the six allowed words.
- [x] `milestone-gate.mjs` blocks a line whose `Output:` file is missing.
- [x] Every committed course passes `check-box.mjs`.

## Blocked by

None.

## Comments

- 2026-12-15: `learner/curriculum.ts` holds the checker (`checkCurriculum`, `parseMilestoneLine`, `milestoneLines`, `BLOOM_LEVELS`). `check-curriculum.mjs` is a thin wrapper. `milestone-gate.mjs` blocks a line with no valid `Level:` or a missing `Output:` file (`gate-cli.test.ts`). Main had three committed courses, not two. I added levels to all 49 milestone lines in `ccna-200-301-v2`, `fortinet-sdwan-nse4-nse5` and `postgresql`, in both `curriculum.md` and `progress.md`, by reading each line's `Done when:`. I did this myself rather than through the Advisor agent. Only `postgresql` Week 9 (the incident note) got an `Output:`. Fixtures updated. Advisor, Orchestrator, Editor, pedagogy skill and `docs/box.md` updated.
