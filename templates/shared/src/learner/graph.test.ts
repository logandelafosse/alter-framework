import { describe, it, expect } from 'vitest';
import { parseGraph, validateGraph } from './graph.ts';
import type { Graph, GraphNode, Link } from './types.ts';

const src = [{ session: 'ses_1', message: 'msg_1' }];
const node = (id: string, over: Partial<GraphNode> = {}): GraphNode => ({
  id,
  kind: 'proposition',
  statement: `${id} holds.`,
  sources: src,
  ...over,
});
const link = (from: string[], to: string, over: Partial<Link> = {}): Link => ({
  from,
  to,
  sources: src,
  ...over,
});
const graph = (nodes: GraphNode[], links: Link[] = []): Graph => ({
  version: 1,
  nodes,
  links,
  extracted: { ses_1: { at: '2026-12-03', sha256: 'a'.repeat(64) } },
});

const noCourses = () => undefined;

function errorsOf(input: unknown): string[] {
  const r = parseGraph(input);
  if (r.ok) throw new Error('expected parseGraph to fail');
  return r.errors;
}

describe('parseGraph', () => {
  it('accepts a well-formed graph and returns it unchanged', () => {
    const g = graph([node('a'), node('b', { kind: 'skill' })], [link(['a'], 'b')]);
    expect(parseGraph(JSON.parse(JSON.stringify(g)))).toEqual({ ok: true, value: g });
  });

  it('rejects a non-object', () => {
    expect(parseGraph([]).ok).toBe(false);
    expect(parseGraph(null).ok).toBe(false);
  });

  it('rejects a version other than 1', () => {
    expect(errorsOf({ ...graph([]), version: 2 }).join()).toContain('version');
  });

  it('rejects a kind outside the enum', () => {
    const g = graph([node('a', { kind: 'fact' as never })]);
    expect(errorsOf(g).join()).toContain('nodes[0].kind');
  });

  it('rejects a node with no sources field', () => {
    const { sources: _, ...bare } = node('a');
    expect(errorsOf(graph([bare as GraphNode])).join()).toContain('nodes[0].sources');
  });

  it('rejects a node id that is not a lowercase slug', () => {
    expect(errorsOf(graph([node('Big Idea')])).join()).toContain('nodes[0].id');
    expect(errorsOf(graph([node('other:a')])).join()).toContain('nodes[0].id');
  });

  it('rejects a malformed link endpoint', () => {
    const g = graph([node('a')], [link(['a'], 'a:b:c')]);
    expect(errorsOf(g).join()).toContain('links[0].to');
  });

  it('rejects a link with no premises', () => {
    expect(errorsOf(graph([node('a')], [link([], 'a')])).join()).toContain('links[0].from');
  });

  it('rejects unknown keys, so a typo cannot pass silently', () => {
    const g = { ...graph([]), nodez: [] };
    expect(errorsOf(g).join()).toContain('nodez');
  });

  it('rejects a malformed extracted entry', () => {
    const g = { ...graph([]), extracted: { ses_1: { at: '2026-12-03', sha256: 'nope' } } };
    expect(errorsOf(g).join()).toContain('extracted.ses_1.sha256');
  });
});

describe('validateGraph', () => {
  it('accepts a connected graph with sources everywhere', () => {
    const g = graph([node('a'), node('b'), node('c')], [link(['a', 'b'], 'c')]);
    expect(validateGraph(g, noCourses)).toEqual([]);
  });

  it('reports a link to a missing node', () => {
    const errors = validateGraph(graph([node('a')], [link(['a'], 'ghost')]), noCourses);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('ghost');
  });

  it('resolves a cross-course endpoint against that course', () => {
    const resolve = (course: string) => (course === 'networks' ? new Set(['subnet-mask']) : undefined);
    const ok = graph([node('a')], [link(['networks:subnet-mask'], 'a')]);
    expect(validateGraph(ok, resolve)).toEqual([]);

    const missingNode = graph([node('a')], [link(['networks:vlan'], 'a')]);
    expect(validateGraph(missingNode, resolve)[0]).toContain('networks:vlan');

    const missingCourse = graph([node('a')], [link(['physics:force'], 'a')]);
    expect(validateGraph(missingCourse, resolve)[0]).toContain('physics');
  });

  it('reports a node without sources', () => {
    const errors = validateGraph(graph([node('a', { sources: [] })]), noCourses);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('a');
  });

  it('reports a link without sources', () => {
    const g = graph([node('a'), node('b')], [link(['a'], 'b', { sources: [] })]);
    expect(validateGraph(g, noCourses)).toHaveLength(1);
  });

  it('reports duplicate node ids', () => {
    const errors = validateGraph(graph([node('a'), node('a')]), noCourses);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain('a');
  });

  it('reports a cycle with its path', () => {
    const g = graph(
      [node('a'), node('b'), node('c')],
      [link(['a'], 'b'), link(['b'], 'c'), link(['c'], 'a')],
    );
    const errors = validateGraph(g, noCourses);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/cycle/);
    for (const id of ['a', 'b', 'c']) expect(errors[0]).toContain(id);
  });

  it('reports a link that is its own premise as a cycle', () => {
    const errors = validateGraph(graph([node('a')], [link(['a'], 'a')]), noCourses);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toMatch(/cycle/);
  });

  it('accepts a diamond, which shares premises without a cycle', () => {
    const g = graph(
      [node('a'), node('b'), node('c'), node('d')],
      [link(['a'], 'b'), link(['a'], 'c'), link(['b', 'c'], 'd')],
    );
    expect(validateGraph(g, noCourses)).toEqual([]);
  });
});
