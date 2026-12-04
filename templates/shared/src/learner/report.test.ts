import { describe, expect, it } from 'vitest';
import { calibration, milestoneGate, parseGate, retrievalRatio, statusCounts } from './report.ts';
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
