import type { Cue, Graph, Kind, Proposal, Result, Session } from './types.ts';
import { parseEvidenceLine } from './evidence.ts';
import { HANDLE, nodeResolver } from './handle.ts';
import { readSession, asksForAnswer, type TutorTag } from './protocol.ts';
import { SLUG, SLUG_PATTERN, at, checkKeys, isCalendarDate, isNonEmptyString, isOneOf, isRecord } from './shape.ts';

// The Registrar's proposal for one session (architecture.md, "Data shapes").
// draftProposal pre-fills everything the session protocol states. The Registrar fills the blanks
// (outcomes, new nodes, links), parseProposal checks the shape and validateProposal checks it
// against the session and the graph. merge.ts applies it.

// A session log and the SHA-256 of its file's bytes.
export type SessionLog = { session: Session; sha256: string };

type ProposalEvidence = Proposal['evidence'][number];

// A proposal with the Registrar's blanks still in it: an outcome, kind or statement is null, and an
// idea the graph does not have yet keeps its "new:<slug>" id.
export type Draft = {
  session: string;
  sha256: string;
  at: string;
  nodes: { id: string; kind: Kind | null; statement: string | null; messages: string[] }[];
  links: Proposal['links'];
  evidence: (Omit<ProposalEvidence, 'outcome'> & { outcome: null })[];
};

const SHA256 = /^[0-9a-f]{64}$/;
const COURSE_ENDPOINT = new RegExp(`^${SLUG_PATTERN}:${SLUG_PATTERN}$`);
const EVIDENCE_KEYS = ['message', 'node', 'outcome', 'date', 'cue', 'combined', 'constraint', 'confidence', 'hints', 'task'];
// A proposal written before tasks existed has no "task" on its evidence; it reads as "recall".
const withTask = (e: unknown) => (isRecord(e) && !('task' in e) ? { ...e, task: 'recall' } : e);

function checkSlug(x: unknown, path: string, errors: string[]): void {
  if (typeof x !== 'string' || !SLUG.test(x)) errors.push(`${path}: expected a node id slug, got ${JSON.stringify(x)}`);
}

function checkMessages(x: unknown, path: string, errors: string[]): void {
  if (!Array.isArray(x) || x.length === 0 || !x.every(isNonEmptyString)) {
    errors.push(`${path}: expected a non-empty array of message ids`);
  }
}

function checkEndpoint(x: unknown, path: string, errors: string[]): void {
  if (typeof x !== 'string' || !(SLUG.test(x) || COURSE_ENDPOINT.test(x))) {
    errors.push(`${path}: expected "<node-id>" or "<course-slug>:<node-id>", got ${JSON.stringify(x)}`);
  }
}

export function parseProposal(input: unknown): Result<Proposal> {
  const errors: string[] = [];
  if (!checkKeys(input, ['session', 'sha256', 'at', 'nodes', 'links', 'evidence'], '', errors)) return { ok: false, errors };

  if (!isNonEmptyString(input.session)) errors.push('session: expected a non-empty string');
  if (typeof input.sha256 !== 'string' || !SHA256.test(input.sha256)) errors.push('sha256: expected 64 lowercase hex characters');
  if (!isCalendarDate(input.at)) errors.push(`at: expected YYYY-MM-DD, got ${JSON.stringify(input.at)}`);

  if (!Array.isArray(input.nodes)) errors.push('nodes: expected an array');
  else
    input.nodes.forEach((n, i) => {
      const p = at('nodes', i);
      if (!checkKeys(n, ['id', 'kind', 'statement', 'messages'], p, errors)) return;
      checkSlug(n.id, at(p, 'id'), errors);
      if (!isOneOf(n.kind, ['proposition', 'skill'])) errors.push(`${at(p, 'kind')}: expected "proposition" or "skill", got ${JSON.stringify(n.kind)}`);
      if (!isNonEmptyString(n.statement)) errors.push(`${at(p, 'statement')}: expected a one-sentence statement`);
      checkMessages(n.messages, at(p, 'messages'), errors);
    });

  if (!Array.isArray(input.links)) errors.push('links: expected an array');
  else
    input.links.forEach((l, i) => {
      const p = at('links', i);
      if (!checkKeys(l, ['from', 'to', 'messages'], p, errors)) return;
      if (!Array.isArray(l.from) || l.from.length === 0) errors.push(`${at(p, 'from')}: expected a non-empty array of premises`);
      else l.from.forEach((f, j) => checkEndpoint(f, at(at(p, 'from'), j), errors));
      checkEndpoint(l.to, at(p, 'to'), errors);
      checkMessages(l.messages, at(p, 'messages'), errors);
    });

  const evidence = Array.isArray(input.evidence) ? input.evidence.map(withTask) : null;
  if (evidence === null) errors.push('evidence: expected an array');
  else
    evidence.forEach((e, i) => {
      const p = at('evidence', i);
      if (!checkKeys(e, EVIDENCE_KEYS, p, errors)) return;
      if (!isNonEmptyString(e.message)) errors.push(`${at(p, 'message')}: expected a message id`);
      checkSlug(e.node, at(p, 'node'), errors);
      // The evidence rules live in one place: the evidence.jsonl parser, given a stand-in source.
      const { message: _message, ...line } = e;
      const r = parseEvidenceLine({ ...line, source: { kind: 'session', ref: 'proposal#message' } });
      if (!r.ok) errors.push(...r.errors.map((err) => `${p}.${err}`));
    });

  return errors.length ? { ok: false, errors } : { ok: true, value: { ...input, evidence } as Proposal };
}

// ---- Reading the session protocol ----

type Prefill = Omit<Draft['evidence'][number], 'message' | 'outcome'>;

const dateOf = (iso: string) => iso.slice(0, 10);

type Reading = Pick<Prefill, 'cue' | 'combined' | 'constraint' | 'task'>;
const WEAKEST: Reading = { cue: 'familiar', combined: 1, constraint: null, task: 'recall' };

// How a prompt tag reads its answers, or null for a tag that is not a prompt a hint ladder can follow.
function promptReading(tag: TutorTag): Reading | null {
  switch (tag.kind) {
    case 'check':
    case 'practice':
      return { cue: tag.cue, combined: tag.combined, constraint: tag.constraint, task: 'recall' };
    case 'author':
    case 'critique':
      return { cue: 'new', combined: 1, constraint: null, task: tag.kind };
    default:
      return null;
  }
}

// What the protocol states about each answer, keyed by the learner message, one entry per node.
// A predict or probe states no cue, so its answer gets the weakest reading: familiar, alone, no
// constraint. An author or critique prompt is a new cue, alone, unconstrained, and sets the task.
// An answer after [hint n/4] takes hints n and the cue, combined, constraint and task of the
// prompt the ladder follows.
function prefills(session: Session, graph: Graph): Map<string, Prefill[]> {
  const refId = nodeResolver(graph);
  const byMessage = new Map<string, Prefill[]>();
  let prompt: Reading | null = null;
  for (const { tag, reply, answer } of readSession(session).exchanges) {
    const own = promptReading(tag);
    if (own) prompt = own;
    if (!reply || !asksForAnswer(tag)) continue;

    const hints = tag.kind === 'hint' ? tag.step : 0;
    const from = tag.kind === 'hint' ? prompt : own;
    const { cue, combined, constraint, task } = from ?? WEAKEST;

    byMessage.set(
      reply.id,
      tag.nodes.map((n) => ({ node: refId(n), date: dateOf(reply.at), cue, combined, constraint, confidence: answer?.confidence ?? null, hints, task })),
    );
  }
  return byMessage;
}

export function draftProposal(log: SessionLog, graph: Graph, extractedOn: string): Draft {
  const { session } = log;
  const known = new Map(graph.nodes.map((n) => [n.id, n]));
  const refId = nodeResolver(graph);

  const nodes = new Map<string, Draft['nodes'][number]>();
  for (const { turn, tag } of readSession(session).exchanges) {
    for (const ref of tag.nodes) {
      const id = refId(ref);
      let node = nodes.get(id);
      if (!node) {
        const existing = known.get(id);
        node = { id, kind: existing?.kind ?? null, statement: existing?.statement ?? null, messages: [] };
        nodes.set(id, node);
      }
      node.messages.push(turn.id);
    }
  }

  const evidence: Draft['evidence'] = [];
  for (const [message, entries] of prefills(session, graph)) {
    for (const e of entries) evidence.push({ message, outcome: null, ...e });
  }

  return { session: session.id, sha256: log.sha256, at: extractedOn, nodes: [...nodes.values()], links: [], evidence };
}

// ---- Checking a proposal against its session and graph ----

const samePrefill = (d: Prefill, e: ProposalEvidence) =>
  (d.node.startsWith('new:') || d.node === e.node) &&
  d.date === e.date &&
  d.cue === e.cue &&
  d.combined === e.combined &&
  d.constraint === e.constraint &&
  d.confidence === e.confidence &&
  d.hints === e.hints &&
  d.task === e.task;

export function validateProposal(proposal: Proposal, log: SessionLog, graph: Graph): string[] {
  const { session } = log;
  const errors: string[] = [];
  if (proposal.session !== session.id) errors.push(`session: expected "${session.id}", got "${proposal.session}"`);
  if (proposal.sha256 !== log.sha256) {
    errors.push(`sha256: does not match sessions/${session.id}.json (${log.sha256}); run draft-proposal again and start from the new draft`);
  }

  const messages = new Map(session.messages.map((m) => [m.id, m]));
  const checkIds = (ids: string[], path: string) => {
    for (const id of ids) if (!messages.has(id)) errors.push(`${path}: no message "${id}" in session ${session.id}`);
  };

  // Merging first removes this session's earlier contributions, so only nodes another session
  // also supports are certain to stay.
  const ids = new Set(graph.nodes.filter((n) => n.sources.some((s) => s.session !== session.id)).map((n) => n.id));
  const proposed = new Set<string>();
  const statements = new Map<string, number>();
  proposal.nodes.forEach((n, i) => {
    if (proposed.has(n.id)) errors.push(`nodes[${i}]: duplicate node id "${n.id}"`);
    if (/^\d+$/.test(n.id)) errors.push(`nodes[${i}].id: "${n.id}" is the session's placeholder number; name the idea with a descriptive slug`);
    else if (HANDLE.test(n.id)) {
      errors.push(`nodes[${i}].id: "${n.id}" is a handle; use the node id it stands for, or a descriptive slug for a new idea`);
    }
    proposed.add(n.id);
    checkIds(n.messages, `nodes[${i}].messages`);
    // A node is an idea stated as a claim. A Tutor question copied in is not one.
    if (n.statement.trim().endsWith('?')) errors.push(`nodes[${i}].statement: a statement is a claim, not a question`);
    const key = n.statement.trim().toLowerCase().replace(/\s+/g, ' ');
    const first = statements.get(key);
    if (first !== undefined) {
      errors.push(`nodes[${i}].statement: same statement as nodes[${first}] ("${proposal.nodes[first].id}"); one idea is one node`);
    } else statements.set(key, i);
  });
  for (const id of proposed) ids.add(id);

  const links = new Set<string>();
  proposal.links.forEach((l, i) => {
    const p = `links[${i}]`;
    const key = JSON.stringify([[...l.from].sort(), l.to]);
    if (links.has(key)) errors.push(`${p}: duplicate link ${l.from.join(', ')} -> ${l.to}`);
    links.add(key);
    if (l.from.includes(l.to)) errors.push(`${p}: "${l.to}" is both a premise and the conclusion`);
    for (const end of [...l.from, l.to]) {
      if (!end.includes(':') && !ids.has(end)) errors.push(`${p}: no node "${end}" in the proposal or the graph`);
    }
    checkIds(l.messages, `${p}.messages`);
  });

  const tagged = prefills(session, graph);
  const seen = new Set<string>();
  proposal.evidence.forEach((e, i) => {
    const p = `evidence[${i}]`;
    const key = `${e.message}#${e.node}`;
    if (seen.has(key)) errors.push(`${p}: duplicate evidence for "${e.node}" from ${e.message}`);
    seen.add(key);
    if (!ids.has(e.node)) errors.push(`${p}.node: no node "${e.node}" in the proposal or the graph`);

    const m = messages.get(e.message);
    if (!m) {
      errors.push(`${p}.message: no message "${e.message}" in session ${session.id}`);
      return;
    }
    if (m.role !== 'user') {
      errors.push(`${p}.message: "${e.message}" is an assistant turn; evidence cites the learner's answer`);
      return;
    }
    const drafts = tagged.get(e.message);
    if (drafts) {
      if (!drafts.some((d) => samePrefill(d, e))) {
        errors.push(`${p}: ${e.message} is a tagged answer; keep the node, date, cue, combined, constraint, confidence and hints that draft-proposal filled in, and set only the outcome`);
      }
    } else {
      const date = dateOf(m.at);
      if (e.date !== date || e.cue !== 'familiar' || e.combined !== 1 || e.constraint !== null || e.confidence !== null || e.hints !== 0) {
        errors.push(`${p}: ${e.message} is not a tagged answer, so it takes date ${date}, cue familiar, combined 1, constraint null, confidence null and hints 0`);
      }
    }
  });

  // Every drafted entry whose reply has an answer: line stays, so a fail or a hint ladder
  // cannot quietly disappear. Only a reply that did not answer (a question back) may be deleted.
  const kept = new Map<string, number>();
  for (const e of proposal.evidence) kept.set(e.message, (kept.get(e.message) ?? 0) + 1);
  for (const { tag, reply, answer } of readSession(session).exchanges) {
    if (!reply || !asksForAnswer(tag) || answer?.answer == null) continue;
    const drafted = tag.nodes.length;
    if ((kept.get(reply.id) ?? 0) < drafted) {
      errors.push(`evidence: ${reply.id} has an answer: line, so its ${drafted} drafted ${drafted === 1 ? 'entry stays' : 'entries stay'}; set the outcome instead of deleting it`);
    }
  }

  return errors;
}
