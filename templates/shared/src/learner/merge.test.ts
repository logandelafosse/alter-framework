import { describe, it, expect } from 'vitest';
import { mergeProposal, serializeEvidence, serializeGraph } from './merge.ts';
import type { Evidence, Graph, Proposal } from './types.ts';

const EMPTY: Graph = { version: 1, nodes: [], links: [], extracted: {} };
const SHA_A = 'a'.repeat(64);
const SHA_B = 'b'.repeat(64);

const answer = (message: string, node: string, outcome: Evidence['outcome']): Proposal['evidence'][number] => ({
  message,
  node,
  outcome,
  date: '2026-12-03',
  cue: 'familiar',
  combined: 1,
  constraint: null,
  confidence: 60,
  hints: 0,
  task: 'recall',
});

// Session A teaches the ring and the arc, and links them to key movement.
const proposalA = (): Proposal => ({
  session: 'ses_a',
  sha256: SHA_A,
  at: '2026-12-03',
  nodes: [
    { id: 'node-owns-arc', kind: 'proposition', statement: 'Each node owns the arc before it.', messages: ['a3'] },
    { id: 'hash-ring', kind: 'proposition', statement: 'Keys and nodes hash onto one ring.', messages: ['a1'] },
    { id: 'key-movement', kind: 'proposition', statement: 'A join moves only one arc of keys.', messages: ['a5'] },
  ],
  links: [{ from: ['node-owns-arc', 'hash-ring'], to: 'key-movement', messages: ['a5'] }],
  evidence: [answer('a4', 'node-owns-arc', 'success'), answer('a2', 'hash-ring', 'fail')],
});

// Session B restates the ring and teaches modulo hashing.
const proposalB = (): Proposal => ({
  session: 'ses_b',
  sha256: SHA_B,
  at: '2026-12-04',
  nodes: [
    { id: 'hash-ring', kind: 'proposition', statement: 'B says it differently.', messages: ['b1'] },
    { id: 'modulo-hashing', kind: 'proposition', statement: 'Modulo hashing moves most keys.', messages: ['b3'] },
  ],
  links: [],
  evidence: [{ ...answer('b2', 'hash-ring', 'success'), date: '2026-12-04' }],
});

const external: Evidence = {
  node: 'hash-ring',
  date: '2026-12-01',
  source: { kind: 'external', ref: 'causer run 7' },
  outcome: 'success',
  cue: 'new',
  combined: 1,
  constraint: null,
  confidence: null,
  hints: 0,
  task: 'recall',
};

const apply = (graph: Graph, evidence: Evidence[], p: Proposal) => mergeProposal(graph, evidence, p);

describe('mergeProposal', () => {
  it('adds a proposal to an empty graph, sorted, with every source and evidence ref pointing at its session', () => {
    const { graph, evidence } = apply(EMPTY, [], proposalA());
    expect(graph).toEqual({
      version: 1,
      nodes: [
        { id: 'hash-ring', kind: 'proposition', statement: 'Keys and nodes hash onto one ring.', sources: [{ session: 'ses_a', message: 'a1' }] },
        { id: 'key-movement', kind: 'proposition', statement: 'A join moves only one arc of keys.', sources: [{ session: 'ses_a', message: 'a5' }] },
        { id: 'node-owns-arc', kind: 'proposition', statement: 'Each node owns the arc before it.', sources: [{ session: 'ses_a', message: 'a3' }] },
      ],
      links: [{ from: ['hash-ring', 'node-owns-arc'], to: 'key-movement', sources: [{ session: 'ses_a', message: 'a5' }] }],
      extracted: { ses_a: { at: '2026-12-03', sha256: SHA_A } },
    });
    expect(evidence.map((e) => [e.source.ref, e.node, e.outcome])).toEqual([
      ['ses_a#a2', 'hash-ring', 'fail'],
      ['ses_a#a4', 'node-owns-arc', 'success'],
    ]);
    expect(evidence[0]).toEqual({
      node: 'hash-ring',
      date: '2026-12-03',
      source: { kind: 'session', ref: 'ses_a#a2' },
      outcome: 'fail',
      cue: 'familiar',
      combined: 1,
      constraint: null,
      confidence: 60,
      hints: 0,
      task: 'recall',
    });
  });

  it('gives the same graph and evidence when a proposal is applied twice', () => {
    const once = apply(EMPTY, [external], proposalA());
    const twice = apply(once.graph, once.evidence, proposalA());
    expect(twice).toEqual(once);
    expect(serializeGraph(twice.graph)).toBe(serializeGraph(once.graph));
    expect(serializeEvidence(twice.evidence)).toBe(serializeEvidence(once.evidence));
  });

  it('replaces only that session\'s contributions when its proposal changes', () => {
    const a = apply(EMPTY, [external], proposalA());
    const ab = apply(a.graph, a.evidence, proposalB());

    // Session A is re-extracted: it drops the arc and its link, and its ring answer now succeeds.
    const changed: Proposal = {
      ...proposalA(),
      sha256: SHA_B,
      nodes: proposalA().nodes.filter((n) => n.id !== 'node-owns-arc'),
      links: [],
      evidence: [answer('a2', 'hash-ring', 'success')],
    };
    const { graph, evidence } = apply(ab.graph, ab.evidence, changed);

    expect(graph.nodes.map((n) => n.id)).toEqual(['hash-ring', 'key-movement', 'modulo-hashing']);
    expect(graph.links).toEqual([]);
    expect(graph.extracted).toEqual({ ses_a: { at: '2026-12-03', sha256: SHA_B }, ses_b: { at: '2026-12-04', sha256: SHA_B } });
    expect(evidence.map((e) => [e.source.ref, e.outcome])).toEqual([
      ['causer run 7', 'success'],
      ['ses_a#a2', 'success'],
      ['ses_b#b2', 'success'],
    ]);
    // Session B's contributions are exactly as they were.
    const fromB = (g: Graph) => g.nodes.flatMap((n) => n.sources.filter((s) => s.session === 'ses_b').map((s) => [n.id, s]));
    expect(fromB(graph)).toEqual(fromB(ab.graph));
  });

  it('keeps a node another session shares, with that session\'s sources and its first statement', () => {
    const a = apply(EMPTY, [], proposalA());
    const ab = apply(a.graph, a.evidence, proposalB());
    const ring = ab.graph.nodes.find((n) => n.id === 'hash-ring');
    expect(ring).toEqual({
      id: 'hash-ring',
      kind: 'proposition',
      statement: 'Keys and nodes hash onto one ring.',
      sources: [
        { session: 'ses_a', message: 'a1' },
        { session: 'ses_b', message: 'b1' },
      ],
    });

    // Re-extracting A without the ring leaves it standing on B's source.
    const withoutRing: Proposal = { ...proposalA(), nodes: proposalA().nodes.filter((n) => n.id !== 'hash-ring'), links: [], evidence: [] };
    const again = apply(ab.graph, ab.evidence, withoutRing);
    expect(again.graph.nodes.find((n) => n.id === 'hash-ring')?.sources).toEqual([{ session: 'ses_b', message: 'b1' }]);
  });

  it('joins the sources of one link proposed by two sessions, whatever the order of its premises', () => {
    const a = apply(EMPTY, [], proposalA());
    const b: Proposal = { ...proposalB(), links: [{ from: ['hash-ring', 'node-owns-arc'], to: 'key-movement', messages: ['b4'] }] };
    const { graph } = apply(a.graph, a.evidence, b);
    expect(graph.links).toEqual([
      {
        from: ['hash-ring', 'node-owns-arc'],
        to: 'key-movement',
        sources: [
          { session: 'ses_a', message: 'a5' },
          { session: 'ses_b', message: 'b4' },
        ],
      },
    ]);
  });

  it('sorts nodes, links, sources, evidence and extracted whatever the input order', () => {
    // The first session to add a node sets its statement, so B states the shared ring as A does here.
    const sameRing: Proposal = {
      ...proposalB(),
      nodes: proposalB().nodes.map((n) => (n.id === 'hash-ring' ? { ...n, statement: 'Keys and nodes hash onto one ring.' } : n)),
    };
    const b = apply(EMPTY, [external], sameRing);
    const ba = apply(b.graph, b.evidence, proposalA());
    const a = apply(EMPTY, [], proposalA());
    const ab = apply(a.graph, [external, ...a.evidence], sameRing);
    expect(serializeGraph(ba.graph)).toBe(serializeGraph(ab.graph));
    expect(serializeEvidence(ba.evidence)).toBe(serializeEvidence(ab.evidence));
    expect(Object.keys(ba.graph.extracted)).toEqual(['ses_a', 'ses_b']);
  });

  it('does not touch the graph or evidence it was given', () => {
    const a = apply(EMPTY, [external], proposalA());
    const before = JSON.stringify(a);
    apply(a.graph, a.evidence, { ...proposalA(), nodes: [], links: [], evidence: [] });
    expect(JSON.stringify(a)).toBe(before);
  });
});

describe('serializeGraph and serializeEvidence', () => {
  it('write keys in a fixed order with a trailing newline, one evidence object per line', () => {
    const { graph, evidence } = apply(EMPTY, [], proposalB());
    const text = serializeGraph(graph);
    expect(text.endsWith('}\n')).toBe(true);
    expect(Object.keys(JSON.parse(text))).toEqual(['version', 'nodes', 'links', 'extracted']);
    expect(serializeEvidence(evidence)).toBe(
      '{"node":"hash-ring","date":"2026-12-04","source":{"kind":"session","ref":"ses_b#b2"},"outcome":"success","cue":"familiar","combined":1,"constraint":null,"confidence":60,"hints":0,"task":"recall"}\n',
    );
    expect(serializeEvidence([])).toBe('');
  });
});
