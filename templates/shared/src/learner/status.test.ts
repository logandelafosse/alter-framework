import { describe, it, expect } from 'vitest';
import { status, HINT_LADDER } from './status.ts';
import type { Evidence } from './types.ts';

function ev(over: Partial<Evidence> = {}): Evidence {
  return {
    node: 'a',
    date: '2026-12-01',
    source: { kind: 'session', ref: 'ses_1#msg_1' },
    outcome: 'success',
    cue: 'familiar',
    combined: 1,
    constraint: null,
    confidence: 70,
    hints: 0,
    task: 'recall',
    ...over,
  };
}

describe('status', () => {
  it('is taught with no evidence', () => {
    expect(status('a', [])).toBe('taught');
  });

  it('is taught when only partials and fails exist', () => {
    expect(status('a', [ev({ outcome: 'fail' }), ev({ outcome: 'partial' })])).toBe('taught');
  });

  it('ignores evidence about other nodes', () => {
    expect(status('a', [ev({ node: 'b' })])).toBe('taught');
  });

  it('is recalled after one success on a familiar cue', () => {
    expect(status('a', [ev()])).toBe('recalled');
  });

  it('counts a success with hints below the full answer', () => {
    expect(status('a', [ev({ hints: HINT_LADDER - 1 })])).toBe('recalled');
  });

  it('counts a success after the final hint as a fail', () => {
    expect(HINT_LADDER).toBe(4);
    expect(status('a', [ev({ hints: HINT_LADDER, cue: 'new' })])).toBe('taught');
  });

  it('is transferred after a success on a new cue', () => {
    expect(status('a', [ev(), ev({ cue: 'new' })])).toBe('transferred');
  });

  it('is not transferred by a new-cue partial', () => {
    expect(status('a', [ev(), ev({ cue: 'new', outcome: 'partial' })])).toBe('recalled');
  });

  it('is automatic after constrained successes on two separate days', () => {
    const evidence = [
      ev({ date: '2026-12-01', constraint: 'timed' }),
      ev({ date: '2026-12-04', combined: 2 }),
    ];
    expect(status('a', evidence)).toBe('automatic');
  });

  it('is not automatic when the constrained successes share one day', () => {
    const evidence = [
      ev({ date: '2026-12-01', constraint: 'timed', cue: 'new' }),
      ev({ date: '2026-12-01', combined: 3 }),
    ];
    expect(status('a', evidence)).toBe('transferred');
  });

  it('is not automatic when one of the two days was unconstrained', () => {
    const evidence = [ev({ date: '2026-12-01', constraint: 'timed' }), ev({ date: '2026-12-04' })];
    expect(status('a', evidence)).toBe('recalled');
  });

  it('does not count a constrained success after the final hint toward automatic', () => {
    const evidence = [
      ev({ date: '2026-12-01', constraint: 'timed' }),
      ev({ date: '2026-12-04', constraint: 'timed', hints: HINT_LADDER }),
    ];
    expect(status('a', evidence)).toBe('recalled');
  });
});

describe('status and higher-order tasks', () => {
  it('ignores author and critique evidence, which gates read separately', () => {
    expect(status('a', [ev({ task: 'author', cue: 'new' }), ev({ task: 'critique', constraint: 'timed' })])).toBe('taught');
  });
});
