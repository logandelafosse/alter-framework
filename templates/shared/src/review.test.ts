import { describe, it, expect } from 'vitest';
import { parseActiveRecallPrompts, normalizePrompt, newReviewItem, applyGrade, dueItems, masterySummary } from './review';
import type { ReviewItem } from './review';

const now = new Date('2026-08-19T12:00:00Z');

const NOTES = `---
date: 2026-08-19
topic: systems-design-and-architecture
---

## Confusions

- I keep confusing latency and throughput.

## Active-recall prompts

- What are the five steps of the system design interview framework?
  - Requirements, estimation, data model, high-level design, deep dives.
- What is the difference between latency and throughput?
- Why does recall strengthen memory more than re-reading?
`;

describe('parseActiveRecallPrompts', () => {
  it('extracts prompts from the Active-recall prompts section, ignoring other sections', () => {
    const prompts = parseActiveRecallPrompts(NOTES);
    expect(prompts.map((p) => p.prompt)).toEqual([
      'What are the five steps of the system design interview framework?',
      'What is the difference between latency and throughput?',
      'Why does recall strengthen memory more than re-reading?',
    ]);
  });

  it('attaches an indented bullet as the answer of the preceding prompt', () => {
    const prompts = parseActiveRecallPrompts(NOTES);
    expect(prompts[0].answer).toBe(
      'Requirements, estimation, data model, high-level design, deep dives.',
    );
    expect(prompts[1].answer).toBeUndefined();
    expect(prompts[2].answer).toBeUndefined();
  });

  it('returns an empty list when the section is missing', () => {
    expect(parseActiveRecallPrompts('## Confusions\n\n- nothing here')).toEqual([]);
  });
});

describe('normalizePrompt', () => {
  it('collapses case and whitespace to a stable key', () => {
    expect(normalizePrompt('  What is   the CAP  theorem? ')).toBe('what is the cap theorem?');
  });

  it('treats case/whitespace variants as equal', () => {
    expect(normalizePrompt('What is X?')).toBe(normalizePrompt('  what is x? '));
  });
});

describe('newReviewItem', () => {
  it('creates a new item with SM-2 defaults and zero wrong answers', () => {
    const item = newReviewItem('systems-design-and-architecture', 'Week 1', 'What is a load balancer?', 'It distributes traffic.', now);
    expect(item.course).toBe('systems-design-and-architecture');
    expect(item.source).toBe('Week 1');
    expect(item.prompt).toBe('What is a load balancer?');
    expect(item.answer).toBe('It distributes traffic.');
    expect(item.reps).toBe(0);
    expect(item.interval).toBe(0);
    expect(item.ease).toBeCloseTo(2.5, 5);
    expect(item.due).toBe('2026-08-19');
    expect(item.timesWrong).toBe(0);
  });
});

describe('applyGrade', () => {
  const item = () => newReviewItem('c', 's', 'q', 'a', now);

  it('Good on a new item gives a 1-day interval and does not count a wrong answer', () => {
    const r = applyGrade(item(), 3, now);
    expect(r.reps).toBe(1);
    expect(r.interval).toBe(1);
    expect(r.due).toBe('2026-08-20');
    expect(r.timesWrong).toBe(0);
  });

  it('Again resets reps, shortens interval, and increments timesWrong', () => {
    const r = applyGrade(item(), 1, now);
    expect(r.reps).toBe(0);
    expect(r.interval).toBe(1);
    expect(r.due).toBe('2026-08-20');
    expect(r.timesWrong).toBe(1);
  });

  it('preserves course, source, prompt, and answer through grading', () => {
    const r = applyGrade(item(), 3, now);
    expect(r.course).toBe('c');
    expect(r.source).toBe('s');
    expect(r.prompt).toBe('q');
    expect(r.answer).toBe('a');
  });
});

function mk(overrides: Partial<ReviewItem>): ReviewItem {
  return { ...newReviewItem('c', 's', 'q', 'a', now), ...overrides };
}

describe('dueItems', () => {
  it('returns only items whose due date is today or earlier', () => {
    const items = [
      mk({ due: '2026-08-18' }),
      mk({ due: '2026-08-19' }),
      mk({ due: '2026-08-20' }),
      mk({ due: '2026-08-25' }),
    ];
    const due = dueItems(items, now);
    expect(due.map((i) => i.due)).toEqual(['2026-08-18', '2026-08-19']);
  });
});

describe('masterySummary', () => {
  it('counts items by mastery level across the four buckets', () => {
    const items = [
      mk({ reps: 0, interval: 0 }), // new
      mk({ reps: 1, interval: 1 }), // learning
      mk({ reps: 2, interval: 6 }), // learning
      mk({ reps: 3, interval: 15 }), // review
      mk({ reps: 4, interval: 37 }), // mastered
    ];
    expect(masterySummary(items)).toEqual({ new: 1, learning: 2, review: 1, mastered: 1 });
  });

  it('returns zero counts for an empty list', () => {
    expect(masterySummary([])).toEqual({ new: 0, learning: 0, review: 0, mastered: 0 });
  });
});
