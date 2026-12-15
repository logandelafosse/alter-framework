import type { Evidence, Outcome, Session, Status } from './types.ts';
import { asksForAnswer, readSession, type TutorTag } from './protocol.ts';
import type { BloomLevel, MilestoneMeta } from './curriculum.ts';
import { daysBetween } from './practice.ts';
import { HINT_LADDER, isEffectiveSuccess, status } from './status.ts';

const RANK: Record<Status, number> = { taught: 0, recalled: 1, transferred: 2, automatic: 3 };
const OUTCOME_SCORE: Record<Outcome, number> = { fail: 0, partial: 0.5, success: 1 };

export interface RetrievalReport {
  produced: number;
  reading: number;
  ratio: number;
  mostlyReading: boolean;
}

export interface CalibrationReport {
  readings: number;
  meanConfidence: number | null;
  meanOutcome: number | null;
  gap: number | null;
}

export interface StatusCounts {
  taught: number;
  recalled: number;
  transferred: number;
  automatic: number;
}

// One need on a Gate: line. "<node> <status>" reads the status ladder. "<node> authored" and
// "<node> critiqued" need an effective success at that higher-order task. "<node> unaided" needs
// recall successes under the unaided constraint with no hints, on two different days.
export type GateWord = Status | 'authored' | 'critiqued' | 'unaided';

// The reserved constraint for a skill the learner will not delegate. Practice gives no hints under it.
export const UNAIDED = 'unaided';
const UNAIDED_DAYS = 2;
export type GateNeed = { node: string; need: GateWord };

export interface GateBlock {
  node: string;
  need: GateWord;
  have: string; // the node's status, "none" for a task with no effective success, or "<n> days" for unaided
}

const TASK_OF = { authored: 'author', critiqued: 'critique' } as const;
const GATE_WORDS: readonly GateWord[] = ['taught', 'recalled', 'transferred', 'automatic', 'authored', 'critiqued', 'unaided'];

// What a milestone's Gate: must include to test its level. Lower levels are tested by status alone.
const LEVEL_NEEDS: Partial<Record<BloomLevel, 'authored' | 'critiqued'>> = {
  analyze: 'authored',
  evaluate: 'critiqued',
  create: 'critiqued',
};

function isProduction(tag: TutorTag): boolean {
  if (tag.kind === 'hint') return tag.step < 4;
  if (tag.kind === 'explain') return false;
  return asksForAnswer(tag) || tag.kind === 'locate' || tag.kind === 'map' || tag.kind === 'revise';
}

/** Learner turns that produced or retrieved something, against turns spent reading. */
export function retrievalRatio(session: Session): RetrievalReport {
  const reading = readSession(session);
  let produced = 0;
  let readingTurns = reading.untagged.length;
  for (const exchange of reading.exchanges) {
    if (isProduction(exchange.tag) && exchange.reply) produced += 1;
    else readingTurns += 1;
  }
  const total = produced + readingTurns;
  const ratio = total === 0 ? 0 : produced / total;
  return { produced, reading: readingTurns, ratio, mostlyReading: readingTurns > produced };
}

export function calibration(evidence: readonly Evidence[]): CalibrationReport {
  const readings = evidence.filter((e) => e.confidence !== null);
  if (readings.length === 0) return { readings: 0, meanConfidence: null, meanOutcome: null, gap: null };
  const meanConfidence = readings.reduce((sum, e) => sum + (e.confidence ?? 0), 0) / readings.length;
  const meanOutcome = readings.reduce((sum, e) => sum + OUTCOME_SCORE[e.outcome], 0) / readings.length;
  return {
    readings: readings.length,
    meanConfidence,
    meanOutcome,
    gap: meanConfidence / 100 - meanOutcome,
  };
}

export function statusCounts(nodeIds: readonly string[], evidence: readonly Evidence[]): StatusCounts {
  const counts: StatusCounts = { taught: 0, recalled: 0, transferred: 0, automatic: 0 };
  for (const id of nodeIds) counts[status(id, evidence)] += 1;
  return counts;
}

export function parseGate(text: string): GateNeed[] {
  const m = text.match(/Gate:\s*(.+)$/);
  if (!m) return [];
  const needs: GateNeed[] = [];
  for (const part of m[1].split(',')) {
    const piece = part.trim().match(/^([a-z0-9]+(?:-[a-z0-9]+)*)\s+([a-z]+)$/);
    if (piece && (GATE_WORDS as readonly string[]).includes(piece[2])) needs.push({ node: piece[1], need: piece[2] as GateWord });
  }
  return needs;
}

function unmet(need: GateNeed, evidence: readonly Evidence[]): GateBlock | null {
  if (need.need === 'unaided') {
    const days = new Set(
      evidence
        .filter((e) => e.node === need.node && e.task === 'recall' && e.constraint === UNAIDED && e.hints === 0 && e.outcome === 'success')
        .map((e) => e.date),
    );
    return days.size >= UNAIDED_DAYS ? null : { node: need.node, need: 'unaided', have: `${days.size} day${days.size === 1 ? '' : 's'}` };
  }
  if (need.need === 'authored' || need.need === 'critiqued') {
    const task = TASK_OF[need.need];
    const done = evidence.some((e) => e.node === need.node && e.task === task && isEffectiveSuccess(e));
    return done ? null : { node: need.node, need: need.need, have: 'none' };
  }
  const have = status(need.node, evidence);
  return RANK[have] < RANK[need.need] ? { node: need.node, need: need.need, have } : null;
}

/** A milestone with no named nodes cannot be checked off. Evidence must meet each need. */
export function milestoneGate(needs: readonly GateNeed[], evidence: readonly Evidence[]): { ok: boolean; blocked: GateBlock[] } {
  if (needs.length === 0) return { ok: false, blocked: [] };
  const blocked = needs.map((need) => unmet(need, evidence)).filter((b): b is GateBlock => b !== null);
  return { ok: blocked.length === 0, blocked };
}

/** Why a Gate: does not test its milestone's level, or null. A create milestone also needs an Output:. */
export function levelProblem(meta: MilestoneMeta, needs: readonly GateNeed[]): string | null {
  const word = LEVEL_NEEDS[meta.level];
  if (word && !needs.some((n) => n.need === word)) return `gate does not test level ${meta.level}: add "<node> ${word}"`;
  if (meta.level === 'create' && meta.output === null) return 'level create needs an Output:';
  return null;
}

export interface RelianceReport {
  answers: number; // distinct answers in the window
  hinted: number; // answers that needed at least one hint
  given: number; // answers that needed the full answer (the last hint)
  heavy: boolean; // given / answers > HEAVY_RELIANCE
}

// More than a quarter of recent answers reached only by being given the answer is heavy reliance.
// A starting value; revisit after two weeks of real evidence.
export const HEAVY_RELIANCE = 0.25;
const RELIANCE_DAYS = 7;

/**
 * How much the learner leaned on hints in the last `days` days, today included. One answer can be
 * evidence about several nodes; it counts once, by its source.
 */
export function reliance(evidence: readonly Evidence[], today: string, days: number = RELIANCE_DAYS): RelianceReport {
  const answers = new Map<string, number>();
  for (const e of evidence) {
    const age = daysBetween(e.date, today);
    if (age < 0 || age >= days) continue;
    const key = `${e.source.kind}:${e.source.ref}`;
    answers.set(key, Math.max(answers.get(key) ?? 0, e.hints));
  }
  const hints = [...answers.values()];
  const given = hints.filter((h) => h >= HINT_LADDER).length;
  return {
    answers: hints.length,
    hinted: hints.filter((h) => h >= 1).length,
    given,
    heavy: hints.length > 0 && given / hints.length > HEAVY_RELIANCE,
  };
}

