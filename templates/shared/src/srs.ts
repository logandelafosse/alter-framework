export type Grade = 1 | 2 | 3 | 4; // again, hard, good, easy

export interface Flashcard {
  id: string;
  front: string;
  back: string;
  reps: number;
  ease: number;
  interval: number; // days
  due: string; // YYYY-MM-DD
}

export const GRADE_LABELS: Record<Grade, string> = {
  1: 'Again',
  2: 'Hard',
  3: 'Good',
  4: 'Easy',
};

// SM-2 quality mapping: again -> 0 (fail), hard -> 3, good -> 4, easy -> 5
const QUALITY: Record<Grade, number> = { 1: 0, 2: 3, 3: 4, 4: 5 };
const MIN_EASE = 1.3;
const START_EASE = 2.5;

export function toDate(d: Date): string {
  return d.toISOString().slice(0, 10);
}

export function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function newCard(id: string, front: string, back: string, now: Date = new Date()): Flashcard {
  return { id, front, back, reps: 0, ease: START_EASE, interval: 0, due: toDate(now) };
}

export function schedule(card: Flashcard, grade: Grade, now: Date = new Date()): Flashcard {
  const q = QUALITY[grade];
  let reps = card.reps;
  let ease = card.ease;
  let interval = card.interval;

  if (q < 3) {
    reps = 0;
    interval = 1;
    ease = Math.max(MIN_EASE, ease - 0.2);
  } else {
    ease = Math.max(MIN_EASE, ease + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)));
    if (reps === 0) interval = 1;
    else if (reps === 1) interval = 6;
    else interval = Math.round(interval * ease);
    reps += 1;
  }

  return { ...card, reps, ease, interval, due: addDays(toDate(now), interval) };
}

export function isDue(card: Flashcard, now: Date = new Date()): boolean {
  return card.due <= toDate(now);
}

export function masteryLevel(card: Flashcard): 'new' | 'learning' | 'review' | 'mastered' {
  if (card.reps === 0) return 'new';
  if (card.reps < 3) return 'learning';
  if (card.interval < 21) return 'review';
  return 'mastered';
}
