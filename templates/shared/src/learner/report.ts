import type { Evidence, Outcome, Session, Status } from './types.ts';
import { asksForAnswer, readSession, type TutorTag } from './protocol.ts';
import { status } from './status.ts';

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

export interface GateNeed {
  node: string;
  min: Status;
}

export interface GateBlock {
  node: string;
  need: Status;
  have: Status;
}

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
    const piece = part.trim().match(/^([a-z0-9]+(?:-[a-z0-9]+)*)\s+(taught|recalled|transferred|automatic)$/);
    if (piece) needs.push({ node: piece[1], min: piece[2] as Status });
  }
  return needs;
}

/** A milestone with no named nodes cannot be checked off. Evidence must reach each named status. */
export function milestoneGate(needs: readonly GateNeed[], evidence: readonly Evidence[]): { ok: boolean; blocked: GateBlock[] } {
  if (needs.length === 0) return { ok: false, blocked: [] };
  const blocked: GateBlock[] = [];
  for (const need of needs) {
    const have = status(need.node, evidence);
    if (RANK[have] < RANK[need.min]) blocked.push({ node: need.node, need: need.min, have });
  }
  return { ok: blocked.length === 0, blocked };
}
