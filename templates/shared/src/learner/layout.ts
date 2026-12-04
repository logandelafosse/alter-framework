// Depth layout for the graph viewer. y is screen space: a smaller y is higher on the page.
// Every local conclusion sits above all of its local premises. Cross-course endpoints that are
// not in `nodes` are not placed and do not pull a conclusion down.

export interface LayoutNode {
  id: string;
  depth: number;
  x: number;
  y: number;
}

export function depthLayout(
  nodes: readonly { id: string }[],
  links: readonly { from: readonly string[]; to: string }[],
): LayoutNode[] {
  const ids = nodes.map((node) => node.id);
  const local = new Set(ids);
  const premises = new Map<string, string[]>(ids.map((id) => [id, []]));
  for (const link of links) {
    if (!local.has(link.to)) continue;
    for (const from of link.from) {
      if (local.has(from)) premises.get(link.to)?.push(from);
    }
  }

  const depth = new Map<string, number>();
  const state = new Map<string, 'visiting' | 'done'>();
  const walk = (id: string): number => {
    const known = depth.get(id);
    if (known !== undefined) return known;
    if (state.get(id) === 'visiting') return 0;
    state.set(id, 'visiting');
    const below = premises.get(id) ?? [];
    const d = below.length === 0 ? 0 : 1 + Math.max(...below.map(walk));
    state.set(id, 'done');
    depth.set(id, d);
    return d;
  };
  for (const id of ids) walk(id);

  const rows = new Map<number, string[]>();
  for (const id of ids) {
    const d = depth.get(id) ?? 0;
    const row = rows.get(d) ?? [];
    row.push(id);
    rows.set(d, row);
  }

  return ids.map((id) => {
    const d = depth.get(id) ?? 0;
    const row = rows.get(d) ?? [id];
    return { id, depth: d, x: row.indexOf(id), y: d === 0 ? 0 : -d };
  });
}
