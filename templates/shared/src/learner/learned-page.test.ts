import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { combineGraphs } from './combine.ts';
import { STATUS_ORDER, layoutMap, nodeLabel, renderLearned } from './learned-page.ts';
import type { Evidence, GraphNode, Status } from './types.ts';

const repo = (p: string) => fileURLToPath(new URL(`../../../../${p}`, import.meta.url));
const styles = {
  tokens: readFileSync(repo('templates/shared/src/styles/tokens.css'), 'utf8'),
  components: readFileSync(repo('templates/shared/src/components.css'), 'utf8'),
};

const node = (id: string, statement = `${id} holds.`): GraphNode => ({ id, kind: 'proposition', statement, sources: [{ session: 's', message: 'm' }] });
const ev = (n: string, outcome: Evidence['outcome'], date = '2026-12-01', cue: Evidence['cue'] = 'familiar'): Evidence => ({
  node: n, date, source: { kind: 'session', ref: 's#m' }, outcome, cue, combined: 1, constraint: null, confidence: 60, hints: 0, task: 'recall',
});

// Course "a": premise p leads to conclusion c. Course "b": q rests on a:c, across courses.
const combined = combineGraphs([
  {
    slug: 'a',
    graph: { version: 1, nodes: [node('p'), node('c', 'Claim <b>with</b> markup & "quotes".')], links: [{ from: ['p'], to: 'c', sources: [] }], extracted: {} },
    evidence: [ev('p', 'success'), ev('c', 'success', '2026-12-02', 'new')],
  },
  {
    slug: 'b',
    graph: { version: 1, nodes: [node('q')], links: [{ from: ['a:c', 'gone:x'], to: 'q', sources: [] }], extracted: {} },
    evidence: [],
  },
]);

describe('layoutMap', () => {
  const layout = layoutMap(combined);
  const at = (id: string) => layout.placed.find((p) => p.id === id)!;

  it('places every node, one column per course in course order', () => {
    expect(layout.placed.map((p) => p.id).sort()).toEqual(['a:c', 'a:p', 'b:q']);
    expect(layout.columns.map((c) => c.course)).toEqual(['a', 'b']);
    expect(at('b:q').left).toBeGreaterThan(at('a:c').left);
  });

  it('puts a conclusion above its premise', () => {
    expect(at('a:c').top).toBeLessThan(at('a:p').top);
  });

  it('wraps a wide depth level instead of growing one row without end', () => {
    const many = combineGraphs([
      { slug: 'w', graph: { version: 1, nodes: ['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((id) => node(id)), links: [], extracted: {} }, evidence: [] },
    ]);
    const l = layoutMap(many);
    expect(new Set(l.placed.map((p) => p.left)).size).toBe(3);
    expect(new Set(l.placed.map((p) => p.top)).size).toBe(3);
    for (const p of l.placed) expect(p.top + 52).toBeLessThanOrEqual(l.height);
  });

  it('fits every node inside the map', () => {
    for (const p of layout.placed) {
      expect(p.left + 200).toBeLessThanOrEqual(layout.width);
      expect(p.top + 52).toBeLessThanOrEqual(layout.height);
    }
  });
});

describe('renderLearned', () => {
  const html = renderLearned(combined, styles, '2026-12-04');
  const body = html.slice(html.indexOf('<body>'), html.indexOf('<script type="application/json"'));

  it('leads with how many ideas are learned', () => {
    expect(body).toContain('2 of 3 ideas learned');
    expect(body).toContain('Across 2 courses');
  });

  it('shows each status with a word and a shape, never color alone', () => {
    for (const s of STATUS_ORDER as Status[]) expect(body).toMatch(new RegExp(`lm-stat__word"><svg[^]*?</svg>${s}</span>`));
    const nodes = body.match(/<button type="button" class="lm-node[\s\S]*?<\/button>/g) ?? [];
    expect(nodes).toHaveLength(3);
    for (const n of nodes) {
      expect(n).toMatch(/<svg class="lm-shape"/);
      expect(n).toMatch(/lm-node__status">(taught|recalled|transferred|automatic)</);
    }
  });

  it('escapes statements and cannot close the data block early', () => {
    expect(body).toContain('Claim &lt;b&gt;with&lt;/b&gt; markup &amp; &quot;quotes&quot;.');
    expect(body).not.toContain('<b>with</b>');
    expect(html).not.toMatch(/<script type="application\/json" id="data">[^]*<b>with/);
  });

  it('draws the cross-course link as its own kind of edge and names what no course recorded', () => {
    expect(body).toContain('lm-edge lm-edge--cross');
    expect(body).toContain('gone:x');
  });

  it('labels nodes readably', () => {
    expect(nodeLabel('ice-open-lattice')).toBe('Ice open lattice');
  });

  it('is self-contained', () => {
    expect(html).not.toMatch(/@import url\(/);
    expect(html).not.toMatch(/(src|href)="https?:/);
    expect(html).toContain('Content-Security-Policy');
  });

  it('says plainly when nothing is recorded yet', () => {
    const empty = renderLearned(combineGraphs([]), styles, '2026-12-04');
    expect(empty).toContain('Nothing recorded yet');
    expect(empty.slice(empty.indexOf('<body>'))).not.toContain('class="lm-map"');
  });
});
