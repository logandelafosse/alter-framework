import { handleProblems } from './handle.ts';
import type { Graph, Link, Result } from './types.ts';
import { SLUG, SLUG_PATTERN, at, checkKeys, isNonEmptyString, isOneOf, isRecord } from './shape.ts';

// A node id is a slug. A link endpoint is a node id, or "<course-slug>:<node-id>" for another course.
const ENDPOINT = new RegExp(`^(?:${SLUG_PATTERN}:)?${SLUG_PATTERN}$`);
const SHA256 = /^[0-9a-f]{64}$/;

// Returns the node ids of another course's graph, or undefined when it has no readable graph.
export type CourseResolver = (course: string) => ReadonlySet<string> | undefined;

function checkSources(x: unknown, path: string, errors: string[]): void {
  if (!Array.isArray(x)) {
    errors.push(`${path}: expected an array`);
    return;
  }
  x.forEach((s, i) => {
    const p = at(path, i);
    if (!checkKeys(s, ['session', 'message'], p, errors)) return;
    if (!isNonEmptyString(s.session)) errors.push(`${at(p, 'session')}: expected a non-empty string`);
    if (!isNonEmptyString(s.message)) errors.push(`${at(p, 'message')}: expected a non-empty string`);
  });
}

function checkEndpoint(x: unknown, path: string, errors: string[]): void {
  if (typeof x !== 'string' || !ENDPOINT.test(x)) {
    errors.push(`${path}: expected "<node-id>" or "<course-slug>:<node-id>", got ${JSON.stringify(x)}`);
  }
}

export function parseGraph(input: unknown): Result<Graph> {
  const errors: string[] = [];
  if (!checkKeys(input, ['version', 'nodes', 'links', 'extracted'], '', errors)) return { ok: false, errors };

  if (input.version !== 1) errors.push(`version: expected 1, got ${JSON.stringify(input.version)}`);

  if (!Array.isArray(input.nodes)) errors.push('nodes: expected an array');
  else
    input.nodes.forEach((n, i) => {
      const p = at('nodes', i);
      if (!checkKeys(n, ['id', 'kind', 'statement', 'sources'], p, errors)) return;
      if (typeof n.id !== 'string' || !SLUG.test(n.id)) {
        errors.push(`${at(p, 'id')}: expected a lowercase-hyphen slug, got ${JSON.stringify(n.id)}`);
      }
      if (!isOneOf(n.kind, ['proposition', 'skill'])) errors.push(`${at(p, 'kind')}: expected "proposition" or "skill"`);
      if (!isNonEmptyString(n.statement)) errors.push(`${at(p, 'statement')}: expected a non-empty string`);
      if ('sources' in n) checkSources(n.sources, at(p, 'sources'), errors);
    });

  if (!Array.isArray(input.links)) errors.push('links: expected an array');
  else
    input.links.forEach((l, i) => {
      const p = at('links', i);
      if (!checkKeys(l, ['from', 'to', 'sources'], p, errors)) return;
      if (!Array.isArray(l.from) || l.from.length === 0) {
        errors.push(`${at(p, 'from')}: expected a non-empty array of premises`);
      } else l.from.forEach((f, j) => checkEndpoint(f, at(at(p, 'from'), j), errors));
      if ('to' in l) checkEndpoint(l.to, at(p, 'to'), errors);
      if ('sources' in l) checkSources(l.sources, at(p, 'sources'), errors);
    });

  if (!isRecord(input.extracted)) errors.push('extracted: expected an object');
  else
    for (const [session, entry] of Object.entries(input.extracted)) {
      const p = at('extracted', session);
      if (!checkKeys(entry, ['at', 'sha256'], p, errors)) continue;
      if (!isNonEmptyString(entry.at)) errors.push(`${at(p, 'at')}: expected a non-empty string`);
      if (typeof entry.sha256 !== 'string' || !SHA256.test(entry.sha256)) {
        errors.push(`${at(p, 'sha256')}: expected 64 lowercase hex characters`);
      }
    }

  return errors.length ? { ok: false, errors } : { ok: true, value: input as Graph };
}

function describeLink(l: Link, i: number): string {
  return `link ${i} (${l.from.join(', ')} -> ${l.to})`;
}

function endpointProblem(end: string, ids: ReadonlySet<string>, resolve: CourseResolver): string | null {
  const colon = end.indexOf(':');
  if (colon === -1) return ids.has(end) ? null : `no node "${end}" in this graph`;
  const course = end.slice(0, colon);
  const other = resolve(course);
  if (!other) return `no readable graph for course "${course}" (in "${end}")`;
  return other.has(end.slice(colon + 1)) ? null : `no node "${end}" in course "${course}"`;
}

// Links run from each premise to the conclusion; a back edge in a depth-first walk closes a cycle.
function findCycles(links: readonly Link[]): string[] {
  const next = new Map<string, string[]>();
  for (const l of links) for (const f of l.from) next.set(f, [...(next.get(f) ?? []), l.to]);

  const state = new Map<string, 'open' | 'done'>();
  const stack: string[] = [];
  const errors: string[] = [];
  const visit = (v: string): void => {
    state.set(v, 'open');
    stack.push(v);
    for (const w of next.get(v) ?? []) {
      const s = state.get(w);
      if (s === 'open') errors.push(`cycle: ${[...stack.slice(stack.indexOf(w)), w].join(' -> ')}`);
      else if (s === undefined) visit(w);
    }
    stack.pop();
    state.set(v, 'done');
  };
  for (const v of next.keys()) if (!state.has(v)) visit(v);
  return errors;
}

export function validateGraph(graph: Graph, resolve: CourseResolver): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const n of graph.nodes) {
    if (ids.has(n.id)) errors.push(`duplicate node id "${n.id}"`);
    ids.add(n.id);
    if (n.sources.length === 0) errors.push(`node "${n.id}" has no sources`);
  }
  graph.links.forEach((l, i) => {
    if (l.sources.length === 0) errors.push(`${describeLink(l, i)} has no sources`);
    for (const end of [...l.from, l.to]) {
      const problem = endpointProblem(end, ids, resolve);
      if (problem) errors.push(`${describeLink(l, i)}: ${problem}`);
    }
  });
  errors.push(...handleProblems(graph));
  errors.push(...findCycles(graph.links));
  return errors;
}
