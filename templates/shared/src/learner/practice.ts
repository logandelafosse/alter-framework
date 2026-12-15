import type { Cue, Evidence, Graph, Outcome, Status, Task } from './types.ts';
import { handle } from './handle.ts';
import { isEffectiveSuccess, status } from './status.ts';

// Practice spacing from architecture.md. A node is due when the days since its last
// evidence are at least this interval. A node with no evidence is due.
export const PRACTICE_INTERVAL = {
  taught: 1,
  recalled: 3,
  transferred: 7,
  automatic: 21,
} as const;

// A miss at or above this confidence is a surprise (the hypercorrection effect): it comes back after
// one day, ahead of every other due node, whatever the node's status interval.
export const HIGH_CONFIDENCE = 70;
const SURPRISE_INTERVAL = 1;

const MAX_COMBINED = 3;
const BAND_WINDOW = 10;
const BAND_MIN = 8;
const TARGET_LOW = 0.7;
const TARGET_HIGH = 0.85;

export interface DueNode {
  id: string;
  status: ReturnType<typeof status>;
  lastSeen: string | null;
  daysSince: number | null;
  overdue: number;
  surprised: boolean;
}

export interface Controls {
  combined: number;
  cue: Cue;
  constraint: string | null;
}

// A recall prompt, or a higher-order one: write a question that tests the idea (author), or judge
// a worked answer that uses it (critique).
export type PromptKind = 'practice' | 'author' | 'critique';

export interface PromptSpec {
  kind: PromptKind;
  nodes: string[];
  cue: Cue;
  combined: number;
  constraint: string | null;
  // For a critique: whether the worked answer the agent shows has a planted flaw. Never in the tag.
  flaw: boolean | null;
}

// Every third critique prompt shows a worked answer with no flaw, so "there is always a flaw" is never the cue.
const NO_FLAW_EVERY = 3;

export function isoDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.floor((b - a) / 86_400_000);
}

/** The node's last graded evidence, if it was a confident miss with no effective success after it. */
function surpriseDate(mine: readonly Evidence[]): string | null {
  const last = mine.reduce<Evidence | null>((latest, e) => (latest === null || e.date >= latest.date ? e : latest), null);
  if (last === null || isEffectiveSuccess(last)) return null;
  if (last.confidence === null || last.confidence < HIGH_CONFIDENCE) return null;
  return last.date;
}

/** Due nodes: surprised first, then most overdue. Never-seen nodes sort ahead of seen ones. */
export function dueNodes(graph: Graph, evidence: readonly Evidence[], today: string): DueNode[] {
  const due: DueNode[] = [];
  for (const node of graph.nodes) {
    const mine = evidence.filter((e) => e.node === node.id);
    const lastSeen = mine.map((e) => e.date).sort().at(-1) ?? null;
    const nodeStatus = status(node.id, evidence);
    const daysSince = lastSeen === null ? null : daysBetween(lastSeen, today);
    const surprise = surpriseDate(mine.filter((e) => e.task === 'recall'));
    const surprised = surprise !== null && daysBetween(surprise, today) >= SURPRISE_INTERVAL;
    const overdue = daysSince === null ? Number.POSITIVE_INFINITY : daysSince - PRACTICE_INTERVAL[nodeStatus];
    if (overdue < 0 && !surprised) continue;
    due.push({ id: node.id, status: nodeStatus, lastSeen, daysSince, overdue, surprised });
  }
  due.sort(
    (a, b) =>
      Number(b.surprised) - Number(a.surprised) ||
      b.overdue - a.overdue ||
      (a.lastSeen ?? '').localeCompare(b.lastSeen ?? '') ||
      a.id.localeCompare(b.id),
  );
  return due;
}

function harder(current: Controls, constraints: readonly string[], maxCombined: number): Controls {
  if (current.combined < maxCombined) return { ...current, combined: current.combined + 1 };
  if (current.cue === 'familiar') return { ...current, cue: 'new' };
  if (current.constraint === null && constraints.length > 0) return { ...current, constraint: constraints[0] };
  return current;
}

function easier(current: Controls): Controls {
  if (current.constraint !== null) return { ...current, constraint: null };
  if (current.cue === 'new') return { ...current, cue: 'familiar' };
  if (current.combined > 1) return { ...current, combined: current.combined - 1 };
  return current;
}

const STATUS_RANK: Record<Status, number> = { taught: 0, recalled: 1, transferred: 2, automatic: 3 };
const EASIEST: Controls = { combined: 1, cue: 'familiar', constraint: null };

/** Where a session starts for a node at this status, so a learner never climbs back to what they already showed. */
export function startControls(nodeStatus: Status, constraints: readonly string[], maxCombined: number): Controls {
  const cap = Math.max(1, Math.min(MAX_COMBINED, maxCombined));
  switch (nodeStatus) {
    case 'taught':
    case 'recalled':
      return EASIEST;
    case 'transferred':
      return { combined: 1, cue: 'new', constraint: null };
    case 'automatic':
      return { combined: Math.min(2, cap), cue: 'new', constraint: constraints[0] ?? null };
  }
}

/** Replay outcomes from the start. Three successes harden one control; two failures ease one. */
export function controlsAfter(
  recent: readonly Outcome[],
  constraints: readonly string[],
  maxCombined: number,
  start: Controls = EASIEST,
): Controls {
  const cap = Math.max(1, Math.min(MAX_COMBINED, maxCombined));
  let current: Controls = { ...start, combined: Math.min(start.combined, cap) };
  let successRun = 0;
  let failRun = 0;
  const graded: Outcome[] = [];

  for (const outcome of recent) {
    if (outcome === 'partial') {
      successRun = 0;
      failRun = 0;
      continue;
    }
    graded.push(outcome);
    if (outcome === 'success') {
      successRun += 1;
      failRun = 0;
      if (successRun === 3) {
        current = harder(current, constraints, cap);
        successRun = 0;
      }
    } else {
      failRun += 1;
      successRun = 0;
      if (failRun === 2) {
        current = easier(current);
        failRun = 0;
      }
    }
  }

  if (graded.length >= BAND_MIN) {
    const window = graded.slice(-BAND_WINDOW);
    const rate = window.filter((o) => o === 'success').length / window.length;
    if (rate < TARGET_LOW) current = easier(current);
    else if (rate > TARGET_HIGH) current = harder(current, constraints, cap);
  }
  return current;
}

/** The tag for a prompt. It names nodes by handle, so the learner cannot read which idea it tests. */
export function practiceTag(spec: PromptSpec): string {
  if (spec.nodes.length === 0) throw new Error('a practice prompt must name its node ids');
  if (spec.combined !== spec.nodes.length) {
    throw new Error(`combined=${spec.combined} does not match ${spec.nodes.length} node ids`);
  }
  const nodes = `nodes=${spec.nodes.map(handle).join(',')}`;
  if (spec.kind !== 'practice') return `[${spec.kind} ${nodes}]`;
  const parts = [nodes, `cue=${spec.cue}`, `combined=${spec.combined}`];
  if (spec.constraint) parts.push(`constraint=${spec.constraint}`);
  return `[practice ${parts.join(' ')}]`;
}

const hasEffective = (evidence: readonly Evidence[], node: string, task: Task) =>
  evidence.some((e) => e.node === node && e.task === task && isEffectiveSuccess(e));

/** The higher-order task a node is ready for: transferred or better, and not yet authored, then not yet critiqued. */
function higherOrder(node: string, nodeStatus: Status, evidence: readonly Evidence[]): 'author' | 'critique' | null {
  if (STATUS_RANK[nodeStatus] < STATUS_RANK.transferred) return null;
  if (!hasEffective(evidence, node, 'author')) return 'author';
  if (!hasEffective(evidence, node, 'critique')) return 'critique';
  return null;
}

export function nextPrompt(args: {
  graph: Graph;
  evidence: readonly Evidence[];
  today: string;
  recent: readonly Outcome[];
  constraints?: readonly string[];
  externalNodes?: readonly string[];
}): PromptSpec | null {
  const constraints = args.constraints ?? [];
  const asked = args.recent.length;

  if (args.externalNodes?.length) {
    const pool = [...args.externalNodes];
    const weakest = pool
      .map((id) => status(id, args.evidence))
      .reduce((low, s) => (STATUS_RANK[s] < STATUS_RANK[low] ? s : low));
    return recallPrompt(pool, weakest, args.recent, constraints);
  }

  const due = dueNodes(args.graph, args.evidence, args.today);
  if (due.length === 0) return null;
  // Within a session the evidence is not merged yet, so the prompts asked so far turn the pool:
  // each prompt starts from the next due node instead of the same one.
  const offset = asked % due.length;
  const turned = [...due.slice(offset), ...due.slice(0, offset)];
  const head = turned[0];

  const task = higherOrder(head.id, head.status, args.evidence);
  if (task) {
    const critiques = args.evidence.filter((e) => e.task === 'critique' && e.hints === 0).length;
    const flaw = task === 'critique' ? (critiques + asked) % NO_FLAW_EVERY !== NO_FLAW_EVERY - 1 : null;
    return { kind: task, nodes: [head.id], cue: 'new', combined: 1, constraint: null, flaw };
  }
  return recallPrompt(turned.map((node) => node.id), head.status, args.recent, constraints);
}

function recallPrompt(pool: readonly string[], startStatus: Status, recent: readonly Outcome[], constraints: readonly string[]): PromptSpec {
  const cap = Math.min(MAX_COMBINED, pool.length);
  const controls = controlsAfter(recent, constraints, cap, startControls(startStatus, constraints, cap));
  const nodes = pool.slice(0, Math.min(controls.combined, pool.length));
  return { kind: 'practice', nodes, cue: controls.cue, combined: nodes.length, constraint: controls.constraint, flaw: null };
}
