import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseCourse } from './course';
import cards from './content/cards.json';

interface CardContent {
  id: string;
  topic: string;
  front: string;
  back: string;
}

const deck = cards as CardContent[];
const course = parseCourse(
  readFileSync(new URL('../../../courses/ccna-200-301-v2/curriculum.md', import.meta.url), 'utf8'),
);
const topicIds = new Set(course.topics.map((t) => t.id));

describe('cards.json', () => {
  it('gives every topic at least 3 and at most 8 cards', () => {
    for (const t of course.topics) {
      const n = deck.filter((c) => c.topic === t.id).length;
      expect(n, `topic ${t.id}`).toBeGreaterThanOrEqual(3);
      expect(n, `topic ${t.id}`).toBeLessThanOrEqual(8);
    }
  });

  it('only uses real topic IDs', () => {
    for (const c of deck) expect(topicIds.has(c.topic), `card ${c.id}`).toBe(true);
  });

  it('has unique IDs of the form <topic>-<n>', () => {
    expect(new Set(deck.map((c) => c.id)).size).toBe(deck.length);
    for (const c of deck) expect(c.id, `card ${c.id}`).toMatch(new RegExp(`^${c.topic.replace('.', '\\.')}-\\d+$`));
  });

  it('has no empty front or back', () => {
    for (const c of deck) {
      expect(c.front.trim(), `card ${c.id} front`).not.toBe('');
      expect(c.back.trim(), `card ${c.id} back`).not.toBe('');
    }
  });

  it('has balanced backticks so commands render cleanly', () => {
    for (const c of deck) {
      for (const side of [c.front, c.back]) {
        expect((side.match(/`/g) ?? []).length % 2, `card ${c.id}`).toBe(0);
      }
    }
  });
});
