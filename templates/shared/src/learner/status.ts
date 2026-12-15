import type { Evidence, Status } from './types.ts';

// Nudge, point to the spot, partial explanation, full answer.
// Evidence with hints === HINT_LADDER means the answer was given: it counts as a fail.
export const HINT_LADDER = 4;

export function isEffectiveSuccess(e: Evidence): boolean {
  return e.outcome === 'success' && e.hints < HINT_LADDER;
}

// The highest level whose condition holds, counting only effective recall successes. Author and
// critique evidence measures higher-order work; milestone gates read it separately.
export function status(nodeId: string, evidence: readonly Evidence[]): Status {
  const successes = evidence.filter((e) => e.node === nodeId && e.task === 'recall' && isEffectiveSuccess(e));
  const constrainedDays = new Set(
    successes.filter((e) => e.constraint !== null || e.combined >= 2).map((e) => e.date),
  );
  if (constrainedDays.size >= 2) return 'automatic';
  if (successes.some((e) => e.cue === 'new')) return 'transferred';
  if (successes.length > 0) return 'recalled';
  return 'taught';
}
