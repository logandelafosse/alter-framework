import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { newCard, schedule, type Flashcard, type StorageLike } from '@alter/shared';
import { parseCompletedWeeks, parseCourse } from './course';
import {
  coverage,
  createCcnaStore,
  currentWeek,
  domainProgress,
  exportProgressMd,
  loadStudyState,
  mergeCards,
  streak,
  topicCardMastery,
  type CardContent,
  type StudyState,
} from './progress';

const box = (file: string) =>
  readFileSync(new URL(`../../../courses/ccna-200-301-v2/${file}`, import.meta.url), 'utf8');

const curriculumMd = box('curriculum.md');
const progressMd = box('progress.md');
const course = parseCourse(curriculumMd);

const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);

function mem(): StorageLike & { keys(): string[] } {
  const m = new Map<string, string>();
  return {
    getItem: (k) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k, v) => {
      m.set(k, v);
    },
    removeItem: (k) => {
      m.delete(k);
    },
    keys: () => [...m.keys()],
  };
}

function state(partial: Partial<StudyState> = {}): StudyState {
  return {
    started: '2026-12-07',
    milestoneLines: [],
    cards: [],
    mastery: {},
    checklists: {},
    milestones: [],
    activity: [],
    ...partial,
  };
}

describe('currentWeek', () => {
  it('clamps dates before week 0 to 0', () => {
    expect(currentWeek(utc('2026-12-06'), '2026-12-07')).toBe(0);
  });

  it('starts week 0 on 2026-12-07 and week 1 on 2026-12-14', () => {
    expect(currentWeek(utc('2026-12-07'), '2026-12-07')).toBe(0);
    expect(currentWeek(utc('2026-12-13'), '2026-12-07')).toBe(0);
    expect(currentWeek(utc('2026-12-14'), '2026-12-07')).toBe(1);
  });

  it('clamps dates after 2027-06-06 to week 25', () => {
    expect(currentWeek(utc('2027-06-06'), '2026-12-07')).toBe(25);
    expect(currentWeek(utc('2027-06-07'), '2026-12-07')).toBe(25);
    expect(currentWeek(utc('2028-01-01'), '2026-12-07')).toBe(25);
  });
});

describe('streak', () => {
  const now = utc('2026-12-10');

  it('counts consecutive days ending today', () => {
    expect(streak(['2026-12-08', '2026-12-09', '2026-12-10'], now)).toBe(3);
  });

  it('counts a streak that ended yesterday', () => {
    expect(streak(['2026-12-08', '2026-12-09'], now)).toBe(2);
  });

  it('breaks on a gap and ignores older runs', () => {
    expect(streak(['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-10'], now)).toBe(1);
  });

  it('is 0 when neither today nor yesterday was active', () => {
    expect(streak(['2026-12-08'], now)).toBe(0);
    expect(streak([], now)).toBe(0);
  });
});

describe('mergeCards', () => {
  const now = utc('2026-12-07');
  const content: CardContent[] = [
    { id: '1.1-1', topic: '1.1', front: 'front a', back: 'back a' },
    { id: '1.1-2', topic: '1.1', front: 'front b', back: 'back b' },
  ];

  it('initializes missing cards with newCard and keeps saved scheduling', () => {
    const saved = schedule(newCard('1.1-1', 'old front', 'old back', now), 3, now);
    const merged = mergeCards([saved], content, now);
    const kept = merged.find((c) => c.id === '1.1-1') as Flashcard;
    const added = merged.find((c) => c.id === '1.1-2') as Flashcard;

    expect(kept.reps).toBe(saved.reps);
    expect(kept.ease).toBe(saved.ease);
    expect(kept.interval).toBe(saved.interval);
    expect(kept.due).toBe(saved.due);
    expect(kept.front).toBe('front a');
    expect(kept.back).toBe('back a');
    expect(added.reps).toBe(0);
    expect(added.due).toBe('2026-12-07');
    expect(merged.map((c) => c.id)).toEqual(['1.1-1', '1.1-2']);
  });
});

describe('coverage and domain progress', () => {
  it('counts ticked milestones and passed topics against 26 and 29', () => {
    const s = state({
      milestones: [0, 1, 99],
      mastery: {
        '1.1': { passed: true, date: '2026-12-14', note: 'lab' },
        '1.2': { passed: false, date: '2026-12-14', note: 'not yet' },
        '3.3': { passed: true, date: '2026-12-14', note: 'ospf' },
      },
    });
    expect(coverage(course, s)).toEqual({
      milestonesDone: 2,
      milestonesTotal: 26,
      topicsPassed: 2,
      topicsTotal: 29,
    });
  });

  it('reports each domain as passed/total beside its exam weight', () => {
    const rows = domainProgress(course, {
      '1.1': { passed: true, date: '2026-12-14', note: '' },
      '2.1': { passed: true, date: '2026-12-14', note: '' },
    });
    expect(rows.map((d) => d.id)).toEqual(['1.0', '2.0', '3.0', '4.0', '5.0']);
    expect(rows[0]).toMatchObject({ weight: 25, passed: 1, total: 7 });
    expect(rows[1]).toMatchObject({ weight: 25, passed: 1, total: 5 });
    expect(rows[2]).toMatchObject({ passed: 0, total: 4 });
  });
});

describe('topicCardMastery', () => {
  const now = utc('2026-12-07');

  it('uses the worst card level and the mastered fraction', () => {
    const fresh = newCard('1.1-1', 'q', 'a', now);
    const mastered = { ...schedule(newCard('1.1-2', 'q', 'a', now), 4, now), reps: 4, interval: 21 };
    const result = topicCardMastery([fresh, mastered, newCard('1.2-1', 'q', 'a', now)], '1.1');
    expect(result).toEqual({ level: 'new', mastered: 1, total: 2 });
  });
});

describe('exportProgressMd', () => {
  it('round-trips completed weeks and only changes checkboxes, streak and coverage', () => {
    const loaded = loadStudyState(createCcnaStore(mem()), [], progressMd, utc('2026-12-20'));
    const s = state({
      ...loaded,
      milestones: [0, 13],
      activity: ['2026-12-18', '2026-12-19', '2026-12-20'],
      mastery: {
        '1.3': { passed: true, date: '2026-12-20', note: '20/20' },
      },
    });
    const exported = exportProgressMd(course, s, utc('2026-12-20'));

    expect(parseCompletedWeeks(exported)).toEqual(new Set([0, 13]));
    expect(exported).toMatch(/^---\ntopic: ccna-200-301-v2\nstarted: 2027-03-08\n---/);
    expect(exported).toContain('- Last active: 2026-12-20');
    expect(exported).toContain('- Consecutive active days: 3');
    expect(exported).toContain('- Milestones: 2/26');
    expect(exported).toContain('- Blueprint topics with mastery check passed: 1/29');

    const originalLines = progressMd.split('\n').filter((l) => l.startsWith('- ['));
    const exportedLines = exported.split('\n').filter((l) => l.startsWith('- ['));
    expect(exportedLines).toHaveLength(originalLines.length);
    for (let i = 0; i < originalLines.length; i++) {
      expect(exportedLines[i].replace(/^\- \[[ xX]\] /, '')).toBe(originalLines[i].replace(/^\- \[[ xX]\] /, ''));
    }
    expect(exportedLines[0].startsWith('- [x] Week 0 ')).toBe(true);
    expect(exportedLines[1].startsWith('- [ ] Week 1 ')).toBe(true);
    expect(exportedLines[13].startsWith('- [x] Week 13 ')).toBe(true);
  });
});

describe('loadStudyState', () => {
  it('persists only under alter:ccna and keeps scheduling across a reload', () => {
    const backend = mem();
    const store = createCcnaStore(backend);
    const now = utc('2026-12-07');
    const content: CardContent[] = [{ id: '3.3-1', topic: '3.3', front: 'AD of OSPF?', back: '110' }];
    const first = loadStudyState(store, content, progressMd, now);
    first.cards = [schedule(first.cards[0], 3, now)];
    first.milestones = [0];
    store.set('state', first);

    const again = loadStudyState(store, content, progressMd, utc('2026-12-08'));
    expect(again.cards[0].due).toBe('2026-12-08');
    expect(again.cards[0].reps).toBe(1);
    expect(again.milestones).toEqual([0]);
    expect(again.started).toBe('2027-03-08');
    expect(backend.keys().every((k) => k.startsWith('alter:ccna:'))).toBe(true);
    expect(backend.keys()).toContain('alter:ccna:state');
  });
});
