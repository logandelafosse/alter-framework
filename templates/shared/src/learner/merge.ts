import type { Evidence, Graph, GraphNode, Link, Proposal, SourceRef } from './types.ts';

// Applies a Registrar proposal for one session to a course's graph and evidence.
// It first removes everything that session contributed before, then adds the proposal, so applying
// the same proposal twice changes nothing and a new proposal replaces only that session's part.
// The output is sorted and every object is rebuilt in a fixed key order, so the same inputs always
// serialize to the same bytes.

const compare = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
const compareSources = (a: SourceRef, b: SourceRef) => compare(a.session, b.session) || compare(a.message, b.message);

function normalizeSources(sources: readonly SourceRef[]): SourceRef[] {
  const unique = new Map(sources.map((s) => [`${s.session}#${s.message}`, { session: s.session, message: s.message }]));
  return [...unique.values()].sort(compareSources);
}

const linkKey = (from: readonly string[], to: string) => JSON.stringify([[...from].sort(compare), to]);

export function mergeProposal(graph: Graph, evidence: readonly Evidence[], proposal: Proposal): { graph: Graph; evidence: Evidence[] } {
  const session = proposal.session;
  const others = (sources: readonly SourceRef[]) => sources.filter((s) => s.session !== session);
  const fromProposal = (messages: readonly string[]) => messages.map((message) => ({ session, message }));

  const nodes = new Map<string, GraphNode>();
  const addNode = (id: string, kind: GraphNode['kind'], statement: string, sources: SourceRef[]) => {
    if (sources.length === 0) return;
    const prev = nodes.get(id);
    // A node another session keeps keeps its kind and statement; the proposal only adds sources.
    nodes.set(id, prev ? { ...prev, sources: [...prev.sources, ...sources] } : { id, kind, statement, sources });
  };
  for (const n of graph.nodes) addNode(n.id, n.kind, n.statement, others(n.sources));
  for (const n of proposal.nodes) addNode(n.id, n.kind, n.statement, fromProposal(n.messages));

  const links = new Map<string, Link>();
  const addLink = (from: readonly string[], to: string, sources: SourceRef[]) => {
    if (sources.length === 0) return;
    const key = linkKey(from, to);
    const prev = links.get(key);
    links.set(key, { from: [...from].sort(compare), to, sources: [...(prev?.sources ?? []), ...sources] });
  };
  for (const l of graph.links) addLink(l.from, l.to, others(l.sources));
  for (const l of proposal.links) addLink(l.from, l.to, fromProposal(l.messages));

  const extracted: Graph['extracted'] = { ...graph.extracted, [session]: { at: proposal.at, sha256: proposal.sha256 } };

  const prefix = `${session}#`;
  const kept = evidence.filter((e) => !(e.source.kind === 'session' && e.source.ref.startsWith(prefix)));
  const added: Evidence[] = proposal.evidence.map(({ message, ...e }) => ({ ...e, source: { kind: 'session', ref: `${session}#${message}` } }));

  return {
    graph: {
      version: 1,
      nodes: [...nodes.values()]
        .sort((a, b) => compare(a.id, b.id))
        .map((n) => ({ id: n.id, kind: n.kind, statement: n.statement, sources: normalizeSources(n.sources) })),
      links: [...links.entries()]
        .sort(([a], [b]) => compare(a, b))
        .map(([, l]) => ({ from: l.from, to: l.to, sources: normalizeSources(l.sources) })),
      extracted: Object.fromEntries(
        Object.keys(extracted)
          .sort(compare)
          .map((id) => [id, { at: extracted[id].at, sha256: extracted[id].sha256 }]),
      ),
    },
    evidence: [...kept, ...added]
      .map((e) => ({
        node: e.node,
        date: e.date,
        source: { kind: e.source.kind, ref: e.source.ref },
        outcome: e.outcome,
        cue: e.cue,
        combined: e.combined,
        constraint: e.constraint,
        confidence: e.confidence,
        hints: e.hints,
        task: e.task,
      }))
      // Stable, so lines that tie on every key keep their order.
      .sort((a, b) => compare(a.date, b.date) || compare(a.source.kind, b.source.kind) || compare(a.source.ref, b.source.ref) || compare(a.node, b.node)),
  };
}

export function serializeGraph(graph: Graph): string {
  return `${JSON.stringify(graph, null, 2)}\n`;
}

export function serializeEvidence(evidence: readonly Evidence[]): string {
  return evidence.map((e) => `${JSON.stringify(e)}\n`).join('');
}
