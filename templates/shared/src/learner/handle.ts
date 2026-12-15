import type { Graph } from './types.ts';

// The learner reads every tag line, so a tag names a node by an opaque handle, never by its
// readable id. A handle is derived from the id, so the graph needs no extra field.
// FNV-1a rather than SHA-256: graph.ts also runs in the browser, where node:crypto does not.

export const HANDLE = /^n[0-9a-f]{6}$/;

export function handle(id: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return `n${(h >>> 8).toString(16).padStart(6, '0')}`;
}

type Nodes = Pick<Graph, 'nodes'>;

/** Node ids that cannot get a usable handle: ones shaped like a handle, and ones whose handles collide. */
export function handleProblems(graph: Nodes): string[] {
  const errors: string[] = [];
  const owner = new Map<string, string>();
  for (const { id } of graph.nodes) {
    if (HANDLE.test(id)) errors.push(`node id "${id}" looks like a handle; give the idea a descriptive slug`);
    const h = handle(id);
    const other = owner.get(h);
    if (other !== undefined && other !== id) errors.push(`nodes "${other}" and "${id}" share handle ${h}; rename one of them`);
    else owner.set(h, id);
  }
  return errors;
}

/**
 * The graph id a tag token names: a handle of a graph node, or a raw graph id (logs from before
 * handles). A new idea keeps its "new:<x>" form. Any other token comes back unchanged.
 */
export function nodeResolver(graph: Nodes): (ref: { id: string; isNew: boolean }) => string {
  const byHandle = new Map(graph.nodes.map((n) => [handle(n.id), n.id]));
  return (ref) => (ref.isNew ? `new:${ref.id}` : (byHandle.get(ref.id) ?? ref.id));
}

/** Graph ids for tokens that are each a graph id or a handle, or the tokens that are neither. */
export function resolveNodeTokens(tokens: readonly string[], graph: Nodes): { ok: true; ids: string[] } | { ok: false; unknown: string[] } {
  const ids = new Set(graph.nodes.map((n) => n.id));
  const resolve = nodeResolver(graph);
  const resolved = tokens.map((t) => resolve({ id: t, isNew: false }));
  const unknown = tokens.filter((_, i) => !ids.has(resolved[i]));
  return unknown.length ? { ok: false, unknown } : { ok: true, ids: resolved };
}
