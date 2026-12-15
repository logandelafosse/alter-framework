import { describe, expect, it } from 'vitest';
import { calibration, levelProblem, milestoneGate, parseGate, reliance, retrievalRatio, statusCounts } from './report.ts';
import type { Evidence, Session } from './types.ts';

function session(lines: [role: 'user' | 'assistant', text: string][]): Session {
  return {
    id: 'ses_report',
    source: 'opencode',
    started: '2026-12-03T09:00:00.000Z',
    messages: lines.map(([role, text], i) => ({
      id: `msg_${i}`,
      role,
      text,
      at: `2026-12-03T09:00:0${i}.000Z`,
    })),
  };
}

function evidence(partial: Partial<Evidence> & Pick<Evidence, 'node' | 'outcome'>): Evidence {
  return {
    date: '2026-12-03',
    source: { kind: 'session', ref: 'ses_report#msg_1' },
    cue: 'familiar',
    combined: 1,
    constraint: null,
    confidence: null,
    hints: 0,
    task: 'recall',
    ...partial,
  };
}

describe('retrievalRatio', () => {
  it('counts a predict answer as retrieval and an explain reply as reading', () => {
    const report = retrievalRatio(
      session([
        ['assistant', '[predict nodes=hash-ring]\nWhat moves?'],
        ['user', 'answer: the arc\nthinking: guess\nconfidence: 40'],
        ['assistant', '[explain nodes=hash-ring]\nOnly that arc moves.'],
        ['user', 'go'],
      ]),
    );
    expect(report.produced).toBe(1);
    expect(report.reading).toBe(1);
    expect(report.ratio).toBe(0.5);
    expect(report.mostlyReading).toBe(false);
  });

  it('flags a session that is mostly reading', () => {
    const report = retrievalRatio(
      session([
        ['assistant', '[explain nodes=hash-ring]\nOnly that arc moves.'],
        ['user', 'go'],
        ['assistant', 'A recap with no tag.'],
      ]),
    );
    expect(report.mostlyReading).toBe(true);
    expect(report.produced).toBe(0);
  });
});

describe('calibration', () => {
  it('reports the gap between confidence and outcome', () => {
    const report = calibration([
      evidence({ node: 'hash-ring', outcome: 'fail', confidence: 80 }),
      evidence({ node: 'hash-ring', outcome: 'success', confidence: 80 }),
    ]);
    expect(report.readings).toBe(2);
    expect(report.meanConfidence).toBe(80);
    expect(report.meanOutcome).toBe(0.5);
    expect(report.gap).toBeCloseTo(0.3);
  });

  it('is empty when no answer carried a confidence', () => {
    expect(calibration([evidence({ node: 'hash-ring', outcome: 'success' })])).toEqual({
      readings: 0,
      meanConfidence: null,
      meanOutcome: null,
      gap: null,
    });
  });
});

describe('milestoneGate', () => {
  it('refuses a milestone with no nodes named', () => {
    expect(milestoneGate(parseGate('- [ ] Week 1 — Recite the steps'), []).ok).toBe(false);
  });

  it('refuses a named status when there is no successful evidence', () => {
    const needs = parseGate('- [ ] Week 1 — Recite the steps. Gate: hash-ring recalled');
    const gate = milestoneGate(needs, []);
    expect(gate.ok).toBe(false);
    expect(gate.blocked).toEqual([{ node: 'hash-ring', need: 'recalled', have: 'taught' }]);
  });

  it('allows the check when the evidence reaches the named status', () => {
    const needs = parseGate('Gate: hash-ring recalled, place-a-key transferred');
    const gate = milestoneGate(needs, [
      evidence({ node: 'hash-ring', outcome: 'success' }),
      evidence({ node: 'place-a-key', outcome: 'success', cue: 'new' }),
    ]);
    expect(gate.ok).toBe(true);
  });
});

describe('statusCounts', () => {
  it('counts each node by the status its evidence gives', () => {
    expect(statusCounts(['hash-ring', 'place-a-key'], [evidence({ node: 'hash-ring', outcome: 'success' })])).toEqual({
      taught: 1,
      recalled: 1,
      transferred: 0,
      automatic: 0,
    });
  });
});

describe('milestoneGate: authored and critiqued', () => {
  const higher = (task: Evidence['task'], over: Partial<Evidence> = {}) => evidence({ node: 'hash-ring', outcome: 'success', cue: 'new', task, ...over });

  it('reads authored and critiqued needs alongside status needs', () => {
    expect(parseGate('Gate: hash-ring transferred, hash-ring authored, place-a-key critiqued')).toEqual([
      { node: 'hash-ring', need: 'transferred' },
      { node: 'hash-ring', need: 'authored' },
      { node: 'place-a-key', need: 'critiqued' },
    ]);
  });

  it('blocks an authored need until an effective author success exists', () => {
    const needs = parseGate('Gate: hash-ring authored');
    expect(milestoneGate(needs, [higher('author', { hints: 4 })]).blocked).toEqual([{ node: 'hash-ring', need: 'authored', have: 'none' }]);
    expect(milestoneGate(needs, [higher('author')]).ok).toBe(true);
  });

  it('does not let a critique satisfy an authored need', () => {
    expect(milestoneGate(parseGate('Gate: hash-ring authored'), [higher('critique')]).ok).toBe(false);
  });
});

describe('levelProblem', () => {
  const needs = (gate: string) => parseGate(`Gate: ${gate}`);

  it('blocks an analyze milestone whose gate tests only status', () => {
    expect(levelProblem({ level: 'analyze', output: null }, needs('x transferred'))).toBe('gate does not test level analyze: add "<node> authored"');
    expect(levelProblem({ level: 'analyze', output: null }, needs('x transferred, x authored'))).toBeNull();
  });

  it('needs critiqued for evaluate and create, and an output for create', () => {
    expect(levelProblem({ level: 'evaluate', output: null }, needs('x authored'))).toContain('level evaluate');
    expect(levelProblem({ level: 'create', output: null }, needs('x critiqued'))).toBe('level create needs an Output:');
    expect(levelProblem({ level: 'create', output: { path: 'outputs/a.md', exercises: 'b' } }, needs('x critiqued'))).toBeNull();
  });

  it('asks nothing extra of remember, understand or apply', () => {
    for (const level of ['remember', 'understand', 'apply'] as const) expect(levelProblem({ level, output: null }, needs('x recalled'))).toBeNull();
  });
});

describe('milestoneGate: unaided', () => {
  const unaided = (date: string, over: Partial<Evidence> = {}) =>
    evidence({ node: 'hash-ring', outcome: 'success', date, constraint: 'unaided', ...over });
  const needs = parseGate('Gate: hash-ring unaided');

  it('blocks with one qualifying day and allows with two', () => {
    expect(milestoneGate(needs, [unaided('2026-12-01')]).blocked).toEqual([{ node: 'hash-ring', need: 'unaided', have: '1 day' }]);
    expect(milestoneGate(needs, [unaided('2026-12-01'), unaided('2026-12-02')]).ok).toBe(true);
  });

  it('does not count a success that needed a hint, or one under another constraint', () => {
    const gate = milestoneGate(needs, [unaided('2026-12-01'), unaided('2026-12-02', { hints: 1 }), unaided('2026-12-03', { constraint: 'timed' })]);
    expect(gate.blocked).toEqual([{ node: 'hash-ring', need: 'unaided', have: '1 day' }]);
  });
});

describe('reliance', () => {
  const answer = (ref: string, hints: number, date = '2026-12-10', node = 'hash-ring') =>
    evidence({ node, outcome: 'success', date, hints, source: { kind: 'session', ref: `ses_a#${ref}` } });
  const answers = (given: number) =>
    Array.from({ length: 10 }, (_, i) => answer(`m${i}`, i < given ? 4 : i < given + 2 ? 1 : 0));

  it('flags heavy reliance above a quarter of answers given', () => {
    expect(reliance(answers(3), '2026-12-10')).toEqual({ answers: 10, hinted: 5, given: 3, heavy: true });
    expect(reliance(answers(2), '2026-12-10')).toEqual({ answers: 10, hinted: 4, given: 2, heavy: false });
  });

  it('counts an answer about two nodes once', () => {
    expect(reliance([answer('m1', 4), answer('m1', 4, '2026-12-10', 'key-movement')], '2026-12-10').answers).toBe(1);
  });

  it('looks back seven days, today included', () => {
    const r = reliance([answer('m1', 4, '2026-12-04'), answer('m2', 0, '2026-12-03'), answer('m3', 0, '2026-12-11')], '2026-12-10');
    expect(r).toEqual({ answers: 1, hinted: 1, given: 1, heavy: true });
  });

  it('is not heavy with no answers', () => {
    expect(reliance([], '2026-12-10')).toEqual({ answers: 0, hinted: 0, given: 0, heavy: false });
  });
});

