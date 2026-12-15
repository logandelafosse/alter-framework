import { describe, expect, it } from 'vitest';
import { handle } from './handle.ts';
import { parseTutorTag } from './protocol.ts';
import {
  controlsAfter,
  dueNodes,
  nextPrompt,
  practiceTag,
  type Controls,
  type PromptSpec,
} from './practice.ts';
import type { Evidence, Graph, Outcome } from './types.ts';

const graph: Graph = {
  version: 1,
  nodes: [
    { id: 'hash-ring', kind: 'proposition', statement: 'A hash ring assigns each node an arc.', sources: [] },
    { id: 'node-owns-arc', kind: 'proposition', statement: 'A node owns the arc before its point.', sources: [] },
    { id: 'key-movement', kind: 'skill', statement: 'Can say which keys move when a node joins.', sources: [] },
  ],
  links: [],
  extracted: {},
};

function evidence(partial: Partial<Evidence> & Pick<Evidence, 'node' | 'date' | 'outcome'>): Evidence {
  return {
    source: { kind: 'session', ref: 'ses_a#msg_1' },
    cue: 'familiar',
    combined: 1,
    constraint: null,
    confidence: 70,
    hints: 0,
    task: 'recall',
    ...partial,
  };
}

function spec(recent: Outcome[], today = '2026-12-10', extra: Partial<Parameters<typeof nextPrompt>[0]> = {}): PromptSpec {
  const prompt = nextPrompt({ graph, evidence: [], today, recent, ...extra });
  if (!prompt) throw new Error('expected a prompt');
  return prompt;
}

function rank(c: Pick<Controls, 'combined' | 'cue' | 'constraint'>): number {
  return c.combined * 4 + (c.cue === 'new' ? 2 : 0) + (c.constraint ? 1 : 0);
}

describe('dueNodes', () => {
  it('treats a node with no evidence as due, ahead of a recently seen one', () => {
    const rows = dueNodes(
      graph,
      [evidence({ node: 'hash-ring', date: '2026-12-10', outcome: 'success' })],
      '2026-12-10',
    );
    expect(rows.map((r) => r.id)).toEqual(['key-movement', 'node-owns-arc']);
  });

  it('waits out the status interval', () => {
    const rows = dueNodes(
      graph,
      [evidence({ node: 'hash-ring', date: '2026-12-09', outcome: 'success' })],
      '2026-12-10',
    );
    expect(rows.map((r) => r.id)).not.toContain('hash-ring');
    expect(
      dueNodes(graph, [evidence({ node: 'hash-ring', date: '2026-12-07', outcome: 'success' })], '2026-12-10').map((r) => r.id),
    ).toContain('hash-ring');
  });

  describe('confident errors', () => {
    const history = (failure: Partial<Evidence>): Evidence[] => [
      evidence({ node: 'hash-ring', date: '2026-12-01', outcome: 'success', cue: 'new' }),
      evidence({ node: 'key-movement', date: '2026-12-02', outcome: 'success' }),
      evidence({ node: 'node-owns-arc', date: '2026-12-10', outcome: 'success' }),
      evidence({ node: 'hash-ring', date: '2026-12-09', outcome: 'fail', ...failure }),
    ];

    it('brings a high-confidence failure back the next day, ahead of an overdue node', () => {
      const rows = dueNodes(graph, history({ confidence: 80 }), '2026-12-10');
      expect(rows.map((r) => [r.id, r.surprised])).toEqual([
        ['hash-ring', true],
        ['key-movement', false],
      ]);
    });

    it('leaves a low-confidence failure on its status interval', () => {
      const rows = dueNodes(graph, history({ confidence: 40 }), '2026-12-10');
      expect(rows.map((r) => r.id)).toEqual(['key-movement']);
    });

    it('never counts a missing confidence as a surprise', () => {
      const rows = dueNodes(graph, history({ confidence: null }), '2026-12-10');
      expect(rows.map((r) => r.id)).toEqual(['key-movement']);
    });

    it('treats a confident partial, or a success only after the full answer, as a surprise', () => {
      for (const failure of [{ outcome: 'partial' as const }, { outcome: 'success' as const, hints: 4 }]) {
        const rows = dueNodes(graph, history({ confidence: 90, ...failure }), '2026-12-10');
        expect(rows[0]).toMatchObject({ id: 'hash-ring', surprised: true });
      }
    });

    it('waits at least a day after the surprise', () => {
      const rows = dueNodes(graph, history({ confidence: 80, date: '2026-12-10' }), '2026-12-10');
      expect(rows.map((r) => r.id)).toEqual(['key-movement']);
    });

    it('clears the surprise after a later effective success', () => {
      const evidenceList = [
        ...history({ confidence: 80, date: '2026-12-08' }),
        evidence({ node: 'hash-ring', date: '2026-12-09', outcome: 'success' }),
      ];
      const rows = dueNodes(graph, evidenceList, '2026-12-10');
      expect(rows.map((r) => r.id)).toEqual(['key-movement']);
    });
  });
});

describe('controlsAfter', () => {
  const constraints = ['timed'];

  it('hardens one control after three successes in a row', () => {
    const before = controlsAfter([], constraints, 3);
    const after = controlsAfter(['success', 'success', 'success'], constraints, 3);
    expect(rank(after)).toBeGreaterThan(rank(before));
    expect(after.combined).toBe(2);
    expect(after.cue).toBe('familiar');
    expect(after.constraint).toBeNull();
  });

  it('eases one control after two failures', () => {
    const before = controlsAfter(['success', 'success', 'success'], constraints, 3);
    const after = controlsAfter(['success', 'success', 'success', 'fail', 'fail'], constraints, 3);
    expect(rank(after)).toBeLessThan(rank(before));
    expect(after).toEqual({ combined: 1, cue: 'familiar', constraint: null });
  });

  it('does not treat a partial as a success or a failure', () => {
    expect(controlsAfter(['success', 'partial', 'success', 'success'], constraints, 3)).toEqual({
      combined: 1,
      cue: 'familiar',
      constraint: null,
    });
  });
});

describe('nextPrompt', () => {
  it('names nodes by handle on every prompt, in a tag the protocol parser accepts', () => {
    const prompt = spec([]);
    expect(prompt.nodes.length).toBeGreaterThan(0);
    expect(prompt.combined).toBe(prompt.nodes.length);
    const tag = practiceTag(prompt);
    expect(tag).toContain(`nodes=${prompt.nodes.map(handle).join(',')}`);
    for (const id of prompt.nodes) expect(tag).not.toContain(id);
    const parsed = parseTutorTag(tag);
    expect(parsed.ok).toBe(true);
    if (parsed.ok && parsed.value && parsed.value.kind === 'practice') {
      expect(parsed.value.nodes.map((n) => n.id)).toEqual(prompt.nodes.map(handle));
    }
  });

  describe('starting difficulty', () => {
    const automatic = [
      evidence({ node: 'hash-ring', date: '2026-10-30', outcome: 'success', cue: 'new', constraint: 'timed' }),
      evidence({ node: 'hash-ring', date: '2026-11-01', outcome: 'success', cue: 'new', constraint: 'timed' }),
      // Authored and critiqued already, so the node gets recall prompts rather than higher-order ones.
      evidence({ node: 'hash-ring', date: '2026-10-30', outcome: 'success', cue: 'new', task: 'author' }),
      evidence({ node: 'hash-ring', date: '2026-10-30', outcome: 'success', cue: 'new', task: 'critique' }),
      evidence({ node: 'key-movement', date: '2026-12-01', outcome: 'success' }),
      evidence({ node: 'node-owns-arc', date: '2026-12-10', outcome: 'success' }),
    ];

    it('starts an automatic node at a new cue with two nodes combined', () => {
      const prompt = nextPrompt({ graph, evidence: automatic, today: '2026-12-10', recent: [] });
      expect(prompt).toEqual({ kind: 'practice', nodes: ['hash-ring', 'key-movement'], cue: 'new', combined: 2, constraint: null, flaw: null });
    });

    it('adds the first course constraint for an automatic node', () => {
      const prompt = nextPrompt({ graph, evidence: automatic, today: '2026-12-10', recent: [], constraints: ['timed'] });
      expect(prompt?.constraint).toBe('timed');
    });

    it('starts a taught node at the easiest prompt', () => {
      expect(spec([])).toMatchObject({ cue: 'familiar', combined: 1, constraint: null });
    });

    it('still eases below the start after two failures', () => {
      const prompt = nextPrompt({ graph, evidence: automatic, today: '2026-12-10', recent: ['fail', 'fail'] });
      expect(prompt).toMatchObject({ cue: 'familiar', combined: 2 });
    });

    it('starts an external problem set from its weakest node', () => {
      const prompt = nextPrompt({
        graph,
        evidence: automatic,
        today: '2026-12-10',
        recent: [],
        externalNodes: ['hash-ring', 'key-movement'],
      });
      expect(prompt).toMatchObject({ cue: 'familiar', combined: 1 });
    });
  });

  it('picks the most overdue nodes and stops when nothing is due', () => {
    const seen = graph.nodes.map((n) => evidence({ node: n.id, date: '2026-12-10', outcome: 'success' }));
    expect(nextPrompt({ graph, evidence: seen, today: '2026-12-10', recent: [] })).toBeNull();
  });

  it('tags an external problem set with the same controls, without requiring those nodes to be due', () => {
    const seen = graph.nodes.map((n) => evidence({ node: n.id, date: '2026-12-10', outcome: 'success' }));
    const prompt = nextPrompt({
      graph,
      evidence: seen,
      today: '2026-12-10',
      recent: ['success', 'success', 'success'],
      externalNodes: ['key-movement', 'hash-ring'],
    });
    expect(prompt?.nodes).toEqual(['key-movement', 'hash-ring']);
    expect(prompt?.combined).toBe(2);
  });
});

describe('nextPrompt within a session', () => {
  const recalled = (node: string, date: string) => evidence({ node, date, outcome: 'success' });

  it('turns to the next due node with each prompt asked', () => {
    const seen = [recalled('hash-ring', '2026-12-01'), recalled('key-movement', '2026-12-02'), recalled('node-owns-arc', '2026-12-10')];
    const heads = [0, 1, 2].map(
      (asked) => nextPrompt({ graph, evidence: seen, today: '2026-12-10', recent: Array<Outcome>(asked).fill('partial') })?.nodes[0],
    );
    expect(heads).toEqual(['hash-ring', 'key-movement', 'hash-ring']);
  });
});

describe('nextPrompt: author and critique', () => {
  // Only hash-ring is due; the other two were seen today.
  const base = [
    evidence({ node: 'hash-ring', date: '2026-12-01', outcome: 'success', cue: 'new' }),
    evidence({ node: 'key-movement', date: '2026-12-10', outcome: 'success' }),
    evidence({ node: 'node-owns-arc', date: '2026-12-10', outcome: 'success' }),
  ];
  const ask = (extra: Evidence[], asked = 0) =>
    nextPrompt({ graph, evidence: [...base, ...extra], today: '2026-12-10', recent: Array<Outcome>(asked).fill('partial') });

  it('asks a transferred node with no authored question to author one, in a tag the parser accepts', () => {
    const prompt = ask([]);
    expect(prompt).toEqual({ kind: 'author', nodes: ['hash-ring'], cue: 'new', combined: 1, constraint: null, flaw: null });
    const tag = practiceTag(prompt!);
    expect(tag).toBe(`[author nodes=${handle('hash-ring')}]`);
    expect(parseTutorTag(tag)).toMatchObject({ ok: true, value: { kind: 'author' } });
  });

  it('asks for a critique once the node is authored, then recall once it is critiqued', () => {
    const authored = evidence({ node: 'hash-ring', date: '2026-12-02', outcome: 'success', cue: 'new', task: 'author' });
    expect(ask([authored])?.kind).toBe('critique');
    const critiqued = evidence({ node: 'hash-ring', date: '2026-12-02', outcome: 'success', cue: 'new', task: 'critique' });
    expect(ask([authored, critiqued])?.kind).toBe('practice');
  });

  it('keeps an author attempt that needed the full answer from counting', () => {
    const given = evidence({ node: 'hash-ring', date: '2026-12-02', outcome: 'success', cue: 'new', task: 'author', hints: 4 });
    expect(ask([given])?.kind).toBe('author');
  });

  it('leaves a taught or recalled node on recall prompts', () => {
    const recalledOnly = [evidence({ node: 'hash-ring', date: '2026-12-01', outcome: 'success' })];
    expect(nextPrompt({ graph, evidence: recalledOnly, today: '2026-12-10', recent: [] })?.kind).toBe('practice');
  });

  it('plants no flaw in every third critique, counting the course and the session', () => {
    const authored = evidence({ node: 'hash-ring', date: '2026-12-02', outcome: 'success', cue: 'new', task: 'author' });
    expect([0, 1, 2, 3].map((asked) => ask([authored], asked)?.flaw)).toEqual([true, true, false, true]);
    const pastCritique = evidence({ node: 'key-movement', date: '2026-12-10', outcome: 'fail', cue: 'new', task: 'critique' });
    expect(ask([authored, pastCritique], 1)?.flaw).toBe(false);
  });

  it('does not treat a confident failed author attempt as a surprise', () => {
    const rows = dueNodes(
      graph,
      [
        evidence({ node: 'hash-ring', date: '2026-12-08', outcome: 'success', cue: 'new' }),
        evidence({ node: 'hash-ring', date: '2026-12-09', outcome: 'fail', cue: 'new', confidence: 90, task: 'author' }),
        evidence({ node: 'key-movement', date: '2026-12-10', outcome: 'success' }),
        evidence({ node: 'node-owns-arc', date: '2026-12-10', outcome: 'success' }),
      ],
      '2026-12-10',
    );
    expect(rows).toEqual([]);
  });
});
