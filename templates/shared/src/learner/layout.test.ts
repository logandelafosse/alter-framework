import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseGraph } from './graph.ts';
import { depthLayout } from './layout.ts';

const fixture = (name: string) =>
  JSON.parse(readFileSync(fileURLToPath(new URL(`../../../../scripts/fixtures/box/${name}/graph.json`, import.meta.url)), 'utf8'));

describe('depthLayout', () => {
  it('places every conclusion above all of its local premises', () => {
    const graph = parseGraph(fixture('valid'));
    if (!graph.ok) throw new Error(graph.errors.join('\n'));
    const placed = depthLayout(graph.value.nodes, graph.value.links);
    const byId = new Map(placed.map((node) => [node.id, node]));
    const local = new Set(graph.value.nodes.map((node) => node.id));

    for (const link of graph.value.links) {
      const conclusion = byId.get(link.to);
      expect(conclusion, link.to).toBeDefined();
      for (const from of link.from) {
        if (!local.has(from)) continue;
        const premise = byId.get(from);
        expect(premise, from).toBeDefined();
        expect(conclusion!.y).toBeLessThan(premise!.y);
      }
    }
  });

  it('does not let a cross-course premise change the conclusion depth', () => {
    const placed = depthLayout(
      [{ id: 'a' }, { id: 'b' }],
      [{ from: ['other:missing'], to: 'b' }],
    );
    expect(placed.find((node) => node.id === 'b')?.y).toBe(0);
    expect(placed.find((node) => node.id === 'a')?.y).toBe(0);
  });

  it('stops on a cycle instead of recursing forever', () => {
    const placed = depthLayout([{ id: 'a' }, { id: 'b' }], [{ from: ['a'], to: 'b' }, { from: ['b'], to: 'a' }]);
    expect(placed.map((node) => node.id).sort()).toEqual(['a', 'b']);
  });
});
