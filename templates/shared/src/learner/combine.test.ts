import { describe, expect, it } from 'vitest';
import { qualify, combineGraphs, type CourseInput } from './combine.ts';
import type { Evidence, GraphNode, Outcome } from './types.ts';

function node(id: string): GraphNode {
  return {
    id,
    kind: 'proposition',
    statement: id + ' statement',
    sources: [{ session: 's', message: 'm' }],
  };
}

function ev(nodeId: string, outcome: Outcome, date: string, cue: Evidence['cue'] = 'familiar'): Evidence {
  return {
    node: nodeId,
    date,
    source: { kind: 'session', ref: 's#m' },
    outcome,
    cue,
    combined: 1,
    constraint: null,
    confidence: 50,
    hints: 0,
    task: 'recall',
  };
}

describe('qualify', () => {
  it('qualifies local ids and leaves "other:node" unchanged', () => {
    expect(qualify('a', 'x')).toBe('a:x');
    expect(qualify('a', 'b:y')).toBe('b:y');
  });
});

describe('combineGraphs', () => {
  it('qualifies node ids and statuses come from each course\'s own evidence', () => {
    const courseA: CourseInput = {
      slug: 'a',
      graph: {
        version: 1,
        nodes: [node('x')],
        links: [],
        extracted: {},
      },
      evidence: [ev('x', 'success', '2026-12-01')],
    };
    const courseB: CourseInput = {
      slug: 'b',
      graph: {
        version: 1,
        nodes: [node('x')],
        links: [],
        extracted: {},
      },
      evidence: [],
    };

    const result = combineGraphs([courseA, courseB]);

    const nodeA = result.nodes.find((n) => n.course === 'a' && n.node === 'x');
    const nodeB = result.nodes.find((n) => n.course === 'b' && n.node === 'x');

    expect(nodeA?.status).toBe('recalled');
    expect(nodeB?.status).toBe('taught');
  });

  it('evidence on a node is only that course\'s, sorted by date', () => {
    const courseA: CourseInput = {
      slug: 'a',
      graph: {
        version: 1,
        nodes: [node('x')],
        links: [],
        extracted: {},
      },
      evidence: [
        ev('x', 'success', '2026-12-02'),
        ev('x', 'success', '2026-12-01'),
      ],
    };

    const result = combineGraphs([courseA]);
    const nodeA = result.nodes.find((n) => n.course === 'a' && n.node === 'x');

    expect(nodeA?.evidence[0].date).toBe('2026-12-01');
    expect(nodeA?.evidence[1].date).toBe('2026-12-02');
  });

  it('gives each node only its own evidence, not the rest of its course', () => {
    const result = combineGraphs([
      {
        slug: 'a',
        graph: { version: 1, nodes: [node('x'), node('y')], links: [], extracted: {} },
        evidence: [ev('x', 'success', '2026-12-01'), ev('y', 'fail', '2026-12-02'), ev('y', 'success', '2026-12-03')],
      },
    ]);
    const byId = new Map(result.nodes.map((n) => [n.id, n]));
    expect(byId.get('a:x')?.evidence.map((e) => e.node)).toEqual(['x']);
    expect(byId.get('a:y')?.evidence.map((e) => e.outcome)).toEqual(['fail', 'success']);
  });

  it('a link from course "a" with from ["b:y"] to "x" becomes from ["b:y"] to "a:x" with crossCourse true', () => {
    const courseA: CourseInput = {
      slug: 'a',
      graph: {
        version: 1,
        nodes: [node('x')],
        links: [{ from: ['b:y'], to: 'x', sources: [] }],
        extracted: {},
      },
      evidence: [],
    };
    const courseB: CourseInput = {
      slug: 'b',
      graph: {
        version: 1,
        nodes: [node('y')],
        links: [],
        extracted: {},
      },
      evidence: [],
    };

    const result = combineGraphs([courseA, courseB]);
    const link = result.links[0];

    expect(link.from).toEqual(['b:y']);
    expect(link.to).toBe('a:x');
    expect(link.crossCourse).toBe(true);
  });

  it('a local link has crossCourse false', () => {
    const courseA: CourseInput = {
      slug: 'a',
      graph: {
        version: 1,
        nodes: [node('x')],
        links: [{ from: ['x'], to: 'y', sources: [] }],
        extracted: {},
      },
      evidence: [],
    };

    const result = combineGraphs([courseA]);
    const link = result.links[0];

    expect(link.from).toEqual(['a:x']);
    expect(link.to).toBe('a:y');
    expect(link.crossCourse).toBe(false);
  });

  it('a link endpoint no course provides lands in missing, and the link is kept', () => {
    const courseA: CourseInput = {
      slug: 'a',
      graph: {
        version: 1,
        nodes: [node('x')],
        links: [{ from: ['x'], to: 'z', sources: [] }],
        extracted: {},
      },
      evidence: [],
    };

    const result = combineGraphs([courseA]);
    expect(result.missing).toContain('a:z');
    expect(result.links[0].to).toBe('a:z');
  });

  it('counts has all four statuses', () => {
    const courseA: CourseInput = {
      slug: 'a',
      graph: {
        version: 1,
        nodes: [node('x')],
        links: [],
        extracted: {},
      },
      evidence: [],
    };

    const result = combineGraphs([courseA]);
    expect(result.counts).toHaveProperty('taught');
    expect(result.counts).toHaveProperty('recalled');
    expect(result.counts).toHaveProperty('transferred');
    expect(result.counts).toHaveProperty('automatic');
  });

  it('duplicate slug throws with duplicate course "a"', () => {
    const courseA: CourseInput = {
      slug: 'a',
      graph: { version: 1, nodes: [], links: [], extracted: {} },
      evidence: [],
    };
    const courseB: CourseInput = {
      slug: 'a',
      graph: { version: 1, nodes: [], links: [], extracted: {} },
      evidence: [],
    };

    expect(() => combineGraphs([courseA, courseB])).toThrow('duplicate course "a"');
  });
});
