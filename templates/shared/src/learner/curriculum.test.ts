import { describe, expect, it } from 'vitest';
import { checkCurriculum, milestoneLines, parseMilestoneLine } from './curriculum.ts';

const curriculum = (milestones: string) =>
  `---\ntopic: x\ndestination: y\nbaseline: z\ntime_budget: 6 hours/week\n---\n\n## Sequence\n\n1. a\n\n## Cut list\n\n- b\n\n## Unaided\n\nNone.\n\n## Milestones\n\n${milestones}\n`;

describe('parseMilestoneLine', () => {
  it('reads the level and an output with what it exercises', () => {
    const line =
      '- Week 2 — Subnet a /24. Level: apply. Output: outputs/week-2-plan.md (exercises: choosing a prefix length). Done when: five subnets.';
    expect(parseMilestoneLine(line)).toEqual({
      ok: true,
      value: { level: 'apply', output: { path: 'outputs/week-2-plan.md', exercises: 'choosing a prefix length' } },
    });
  });

  it('allows a milestone with no output', () => {
    expect(parseMilestoneLine('- Week 1 — Vocabulary. Level: remember.')).toEqual({
      ok: true,
      value: { level: 'remember', output: null },
    });
  });

  it('requires a level and lists the six allowed words', () => {
    const missing = parseMilestoneLine('- Week 1 — Vocabulary.');
    expect(missing.ok).toBe(false);
    if (!missing.ok) expect(missing.errors[0]).toContain('missing Level:');

    const wrong = parseMilestoneLine('- Week 1 — Vocabulary. Level: comprehend.');
    expect(wrong.ok).toBe(false);
    if (!wrong.ok) expect(wrong.errors[0]).toContain('remember, understand, apply, analyze, evaluate, create');
  });

  it('keeps Level and Output ahead of "Done when:", which lessons read to the end of the line', () => {
    const r = parseMilestoneLine('- Week 1 — X. Done when: y. Level: apply.');
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errors).toEqual(['Level: must come before "Done when:"']);
  });

  it('rejects an output outside outputs/, or one that names no skill', () => {
    for (const [line, reason] of [
      ['- W. Level: create. Output: notes/plan.md (exercises: design).', 'not a path under outputs/'],
      ['- W. Level: create. Output: outputs/../x.md (exercises: design).', 'not a path under outputs/'],
      ['- W. Level: create. Output: outputs/plan.md (exercises: ).', 'names no skill'],
      ['- W. Level: create. Output: outputs/plan.md.', 'expected "Output: outputs/<file> (exercises: <skill>)"'],
    ]) {
      const r = parseMilestoneLine(line);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.errors.join('\n')).toContain(reason);
    }
  });
});

describe('milestoneLines', () => {
  it('reads bulleted and numbered items under ## Milestones only', () => {
    const md = curriculum('Intro text.\n\n- Week 1 — a. Level: remember.\n2. Week 2 — b. Level: apply.') + '\n## Notes\n\n- not a milestone\n';
    expect(milestoneLines(md)).toEqual(['- Week 1 — a. Level: remember.', '2. Week 2 — b. Level: apply.']);
  });
});

describe('checkCurriculum', () => {
  it('accepts a curriculum whose every milestone has a level', () => {
    expect(checkCurriculum(curriculum('- Week 1 — a. Level: remember.\n- Week 2 — b. Level: apply.'))).toEqual([]);
  });

  it('names the milestone line that has no level', () => {
    const errors = checkCurriculum(curriculum('- Week 1 — a. Level: remember.\n- Week 2 — b.'));
    expect(errors).toEqual(['milestone "- Week 2 — b.": missing Level: (one of remember, understand, apply, analyze, evaluate, create)']);
  });

  it('still reports missing frontmatter keys and sections', () => {
    expect(checkCurriculum('## Sequence\n')).toEqual([
      'missing frontmatter (file must start with a --- block)',
      'missing section: ## Cut list',
      'missing section: ## Unaided',
      'missing section: ## Milestones',
    ]);
  });

  it('rejects a Milestones section with no milestone lines', () => {
    expect(checkCurriculum(curriculum('TBD'))).toEqual(['## Milestones: no milestone lines']);
  });
});

describe('checkCurriculum: ## Unaided', () => {
  const withUnaided = (body: string) => curriculum('- Week 1 — a. Level: remember.').replace('## Unaided\n\nNone.', `## Unaided\n\n${body}`);

  it('requires the section', () => {
    expect(checkCurriculum(curriculum('- Week 1 — a. Level: remember.').replace('## Unaided\n\nNone.\n\n', ''))).toEqual(['missing section: ## Unaided']);
  });

  it('accepts None. or skills with a reason each', () => {
    expect(checkCurriculum(withUnaided('None.'))).toEqual([]);
    expect(checkCurriculum(withUnaided('- Subnetting: the exam allows no calculator\n- Reading a plan: it is the job'))).toEqual([]);
  });

  it('rejects an empty section and a skill with no reason', () => {
    expect(checkCurriculum(withUnaided(''))).toEqual(['## Unaided: list the skills the learner will not delegate, or write "None."']);
    expect(checkCurriculum(withUnaided('- Subnetting'))).toEqual(['## Unaided: "- Subnetting" is not "- <skill>: <why it must stay yours>"']);
  });
});

