import { describe, it, expect } from 'vitest';
import { schedule, isDue, newCard, addDays, masteryLevel } from './srs';

const now = new Date('2026-08-19T12:00:00Z');

describe('schedule (SM-2)', () => {
  it('a new card graded Good gets a 1-day interval and unchanged ease', () => {
    const r = schedule(newCard('a', 'front', 'back', now), 3, now);
    expect(r.reps).toBe(1);
    expect(r.interval).toBe(1);
    expect(r.ease).toBeCloseTo(2.5, 5);
    expect(r.due).toBe('2026-08-20');
  });

  it('second Good review gives a 6-day interval', () => {
    const c = { ...newCard('a', 'f', 'b', now), reps: 1, ease: 2.5, interval: 1 };
    const r = schedule(c, 3, now);
    expect(r.reps).toBe(2);
    expect(r.interval).toBe(6);
  });

  it('third Good review multiplies the interval by ease', () => {
    const c = { ...newCard('a', 'f', 'b', now), reps: 2, ease: 2.5, interval: 6 };
    const r = schedule(c, 3, now);
    expect(r.interval).toBe(15); // round(6 * 2.5)
    expect(r.reps).toBe(3);
  });

  it('Easy grows ease and advances the interval', () => {
    const c = { ...newCard('a', 'f', 'b', now), reps: 2, ease: 2.5, interval: 6 };
    const r = schedule(c, 4, now);
    expect(r.ease).toBeGreaterThan(2.5);
    expect(r.interval).toBeGreaterThan(6);
  });

  it('Again resets reps, shortens interval, and lowers ease', () => {
    const c = { ...newCard('a', 'f', 'b', now), reps: 3, ease: 2.5, interval: 15 };
    const r = schedule(c, 1, now);
    expect(r.reps).toBe(0);
    expect(r.interval).toBe(1);
    expect(r.ease).toBeCloseTo(2.3, 5);
  });

  it('ease never drops below the floor', () => {
    let c = newCard('a', 'f', 'b', now);
    for (let i = 0; i < 20; i++) c = schedule(c, 1, now);
    expect(c.ease).toBeGreaterThanOrEqual(1.3);
  });

  it('isDue compares the due date', () => {
    const c = newCard('a', 'f', 'b', now);
    expect(isDue(c, now)).toBe(true);
    const later = schedule(c, 3, now);
    expect(isDue(later, now)).toBe(false);
    expect(isDue(later, new Date('2026-08-20T12:00:00Z'))).toBe(true);
  });

  it('masteryLevel progresses with repetitions', () => {
    const fresh = newCard('a', 'f', 'b', now);
    expect(masteryLevel(fresh)).toBe('new');
    let c = schedule(fresh, 3, now);
    expect(masteryLevel(c)).toBe('learning');
    c = schedule(c, 3, now);
    c = schedule(c, 3, now);
    expect(['review', 'mastered']).toContain(masteryLevel(c));
  });

  it('addDays crosses month boundaries correctly', () => {
    expect(addDays('2026-08-30', 3)).toBe('2026-09-02');
  });
});
