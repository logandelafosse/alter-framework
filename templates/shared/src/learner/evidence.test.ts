import { describe, it, expect } from 'vitest';
import { parseEvidenceLine, parseEvidenceFile } from './evidence.ts';
import type { Evidence, Graph } from './types.ts';

const line: Evidence = {
  node: 'hash-ring',
  date: '2026-12-03',
  source: { kind: 'session', ref: 'ses_abc#msg_140' },
  outcome: 'success',
  cue: 'new',
  combined: 2,
  constraint: null,
  confidence: 70,
  hints: 1,
  task: 'recall',
};

const graph: Graph = {
  version: 1,
  nodes: [{ id: 'hash-ring', kind: 'proposition', statement: 'Keys sit on a ring.', sources: [{ session: 's', message: 'm' }] }],
  links: [],
  extracted: {},
};

function errorsOf(input: unknown): string[] {
  const r = parseEvidenceLine(input);
  if (r.ok) throw new Error('expected parseEvidenceLine to fail');
  return r.errors;
}

describe('parseEvidenceLine', () => {
  it('accepts the spec example', () => {
    expect(parseEvidenceLine({ ...line })).toEqual({ ok: true, value: line });
  });

  it('accepts a constraint and a null confidence', () => {
    expect(parseEvidenceLine({ ...line, constraint: 'timed', confidence: null }).ok).toBe(true);
  });

  it('accepts an external source with a free-form ref', () => {
    expect(parseEvidenceLine({ ...line, source: { kind: 'external', ref: 'causer' } }).ok).toBe(true);
  });

  it('rejects an outcome outside the enum', () => {
    expect(errorsOf({ ...line, outcome: 'pass' }).join()).toContain('outcome');
  });

  it('rejects a cue outside the enum', () => {
    expect(errorsOf({ ...line, cue: 'odd' }).join()).toContain('cue');
  });

  it('rejects a confidence outside 0-100', () => {
    expect(errorsOf({ ...line, confidence: 101 }).join()).toContain('confidence');
    expect(errorsOf({ ...line, confidence: -1 }).join()).toContain('confidence');
    expect(errorsOf({ ...line, confidence: '70' }).join()).toContain('confidence');
  });

  it('accepts the confidence bounds', () => {
    expect(parseEvidenceLine({ ...line, confidence: 0 }).ok).toBe(true);
    expect(parseEvidenceLine({ ...line, confidence: 100 }).ok).toBe(true);
  });

  it('rejects hints outside 0 to the hint ladder', () => {
    expect(parseEvidenceLine({ ...line, hints: 4 }).ok).toBe(true);
    expect(errorsOf({ ...line, hints: 5 }).join()).toContain('hints');
    expect(errorsOf({ ...line, hints: 1.5 }).join()).toContain('hints');
  });

  it('rejects combined below 1', () => {
    expect(errorsOf({ ...line, combined: 0 }).join()).toContain('combined');
  });

  it('rejects a date that is not a real YYYY-MM-DD day', () => {
    expect(errorsOf({ ...line, date: '2026-02-30' }).join()).toContain('date');
    expect(errorsOf({ ...line, date: '2026-12-03T10:00:00Z' }).join()).toContain('date');
  });

  it('rejects a session ref without a message id', () => {
    expect(errorsOf({ ...line, source: { kind: 'session', ref: 'ses_abc' } }).join()).toContain('source.ref');
  });

  it('rejects a missing field and an unknown one', () => {
    const { hints: _, ...noHints } = line;
    expect(errorsOf(noHints).join()).toContain('hints');
    expect(errorsOf({ ...line, confidance: 70 }).join()).toContain('confidance');
  });
});

describe('parseEvidenceFile', () => {
  const text = (...lines: unknown[]) => lines.map((l) => (typeof l === 'string' ? l : JSON.stringify(l))).join('\n');

  it('parses every line and skips blank ones', () => {
    const r = parseEvidenceFile(text(line, '', { ...line, outcome: 'fail' }) + '\n', graph);
    expect(r).toEqual({ ok: true, value: [line, { ...line, outcome: 'fail' }] });
  });

  it('accepts an empty file', () => {
    expect(parseEvidenceFile('', graph)).toEqual({ ok: true, value: [] });
  });

  it('reports errors with their line numbers', () => {
    const r = parseEvidenceFile(text(line, { ...line, outcome: 'pass' }, '{not json'), graph);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toHaveLength(2);
    expect(r.errors[0]).toMatch(/^line 2: .*outcome/);
    expect(r.errors[1]).toMatch(/^line 3: /);
  });

  it('reports a node id the graph does not have', () => {
    const r = parseEvidenceFile(text(line, { ...line, node: 'ghost' }), graph);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.errors).toHaveLength(1);
    expect(r.errors[0]).toMatch(/^line 2: .*ghost/);
  });
});

describe('parseEvidenceLine: task', () => {
  it('reads a line with no task, written before tasks existed, as recall', () => {
    const { task: _task, ...old } = line;
    expect(parseEvidenceLine(old)).toEqual({ ok: true, value: line });
  });

  it('accepts author and critique, and rejects any other task', () => {
    expect(parseEvidenceLine({ ...line, task: 'author' }).ok).toBe(true);
    expect(parseEvidenceLine({ ...line, task: 'critique' }).ok).toBe(true);
    expect(errorsOf({ ...line, task: 'summarize' })).toEqual(['task: expected "recall", "author", "critique", got "summarize"']);
  });
});
