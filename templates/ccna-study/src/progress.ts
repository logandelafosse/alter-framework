// Learner state, derived progress, and progress.md export.
// Pure aside from the store adapter. No React or DOM imports.

import {
  createStore,
  localStorageBackend,
  masteryLevel,
  newCard,
  type Flashcard,
  type StorageLike,
  type Store,
} from '@alter/shared';
import { DOMAINS, parseCompletedWeeks, type Course } from './course';

export const CCNA_NAMESPACE = 'alter:ccna';
const LAST_WEEK = 25;
const STATE_KEY = 'state';

export interface CardContent {
  id: string;
  topic: string;
  front: string;
  back: string;
}

export interface MasteryRecord {
  passed: boolean;
  date: string;
  note: string;
}

export interface MilestoneLine {
  week: number;
  text: string;
}

export interface StudyState {
  started: string;
  milestoneLines: MilestoneLine[];
  cards: Flashcard[];
  mastery: Record<string, MasteryRecord>;
  checklists: Record<string, string[]>;
  milestones: number[];
  activity: string[];
}

export interface Coverage {
  milestonesDone: number;
  milestonesTotal: number;
  topicsPassed: number;
  topicsTotal: number;
}

export interface DomainProgress {
  id: string;
  title: string;
  weight: number;
  passed: number;
  total: number;
}

export type CardLevel = 'new' | 'learning' | 'review' | 'mastered';

export interface TopicCardMastery {
  level: CardLevel;
  mastered: number;
  total: number;
}

const LEVEL_RANK: Record<CardLevel, number> = { new: 0, learning: 1, review: 2, mastered: 3 };

export function createCcnaStore(backend: StorageLike = localStorageBackend()): Store {
  return createStore(CCNA_NAMESPACE, backend);
}

export function isoDate(now: Date): string {
  return now.toISOString().slice(0, 10);
}

function addDays(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function daysBetween(from: string, to: string): number {
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  return Math.floor((b - a) / 86_400_000);
}

/** The week of the plan that contains `now`, counting from week 0's start date (progress.md's `started:`). Dates outside the plan clamp to 0 and 25. */
export function currentWeek(now: Date, week0: string): number {
  const week = Math.floor(daysBetween(week0, isoDate(now)) / 7);
  if (week < 0) return 0;
  if (week > LAST_WEEK) return LAST_WEEK;
  return week;
}

/** Consecutive active days ending today, or yesterday if today has no activity. */
export function streak(activity: string[], now: Date): number {
  const days = new Set(activity);
  let cursor = isoDate(now);
  if (!days.has(cursor)) {
    cursor = addDays(cursor, -1);
    if (!days.has(cursor)) return 0;
  }
  let count = 0;
  while (days.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

export function lastActive(activity: string[]): string | null {
  if (activity.length === 0) return null;
  return [...activity].sort().at(-1) ?? null;
}

export function recordActivity(activity: string[], now: Date): string[] {
  const day = isoDate(now);
  if (activity.includes(day)) return activity;
  return [...activity, day].sort();
}

export function topicIdFromCardId(id: string): string {
  const m = id.match(/^(\d+\.\d+)-\d+$/);
  if (!m) throw new Error(`card id "${id}" is not <topic>-<n>`);
  return m[1];
}

/** Add cards that exist only in content. Keep scheduling for cards that already exist. */
export function mergeCards(saved: Flashcard[] | null, content: CardContent[], now: Date): Flashcard[] {
  const byId = new Map((saved ?? []).map((card) => [card.id, card]));
  return content.map((card) => {
    const existing = byId.get(card.id);
    if (!existing) return newCard(card.id, card.front, card.back, now);
    return { ...existing, front: card.front, back: card.back };
  });
}

export function coverage(course: Course, state: StudyState): Coverage {
  const weeks = new Set(course.milestones.map((m) => m.week));
  const passed = course.topics.filter((t) => state.mastery[t.id]?.passed).length;
  return {
    milestonesDone: state.milestones.filter((week) => weeks.has(week)).length,
    milestonesTotal: course.milestones.length,
    topicsPassed: passed,
    topicsTotal: course.topics.length,
  };
}

export function domainProgress(course: Course, mastery: StudyState['mastery']): DomainProgress[] {
  return DOMAINS.map((domain) => {
    const topics = course.topics.filter((t) => t.domain === domain.id);
    return {
      id: domain.id,
      title: domain.title,
      weight: domain.weight,
      passed: topics.filter((t) => mastery[t.id]?.passed).length,
      total: topics.length,
    };
  });
}

/** Worst card level in the topic, plus how many of its cards are mastered. */
export function topicCardMastery(cards: Flashcard[], topicId: string): TopicCardMastery {
  const mine = cards.filter((card) => topicIdFromCardId(card.id) === topicId);
  if (mine.length === 0) return { level: 'new', mastered: 0, total: 0 };
  let level: CardLevel = 'mastered';
  let mastered = 0;
  for (const card of mine) {
    const cardLevel = masteryLevel(card);
    if (LEVEL_RANK[cardLevel] < LEVEL_RANK[level]) level = cardLevel;
    if (cardLevel === 'mastered') mastered += 1;
  }
  return { level, mastered, total: mine.length };
}

export function parseStarted(progressMd: string): string {
  const m = progressMd.match(/^started:\s*(\S+)\s*$/m);
  if (!m) throw new Error('progress.md: missing started date');
  return m[1];
}

export function parseMilestoneLines(progressMd: string): MilestoneLine[] {
  const lines: MilestoneLine[] = [];
  for (const line of progressMd.split(/\r?\n/)) {
    const m = line.match(/^- \[[ xX]\] (Week (\d+)\b.*)$/);
    if (!m) continue;
    lines.push({ week: Number(m[2]), text: m[1] });
  }
  if (lines.length === 0) throw new Error('progress.md: no milestone lines');
  return lines;
}

export function emptyState(started: string): StudyState {
  return {
    started,
    milestoneLines: [],
    cards: [],
    mastery: {},
    checklists: {},
    milestones: [],
    activity: [],
  };
}

export function loadStudyState(
  store: Store,
  content: CardContent[],
  progressMd: string,
  now: Date = new Date(),
): StudyState {
  const saved = store.get<StudyState>(STATE_KEY);
  const started = saved?.started || parseStarted(progressMd);
  const milestoneLines = saved?.milestoneLines?.length ? saved.milestoneLines : parseMilestoneLines(progressMd);
  return {
    started,
    milestoneLines,
    cards: mergeCards(saved?.cards ?? null, content, now),
    mastery: saved?.mastery ?? {},
    checklists: saved?.checklists ?? {},
    milestones: saved?.milestones ?? [...parseCompletedWeeks(progressMd)],
    activity: saved?.activity ?? [],
  };
}

export function saveStudyState(store: Store, state: StudyState): void {
  store.set(STATE_KEY, state);
}

function milestoneText(course: Course, state: StudyState): MilestoneLine[] {
  if (state.milestoneLines.length > 0) return state.milestoneLines;
  return course.milestones.map((m) => ({
    week: m.week,
    text: `Week ${m.week} (${m.start}) — ${m.focus}`,
  }));
}

/** Text matching docs/box.md and the current progress.md wording. */
export function exportProgressMd(course: Course, state: StudyState, now: Date): string {
  const done = new Set(state.milestones);
  const cov = coverage(course, state);
  const milestones = milestoneText(course, state)
    .map((line) => `- [${done.has(line.week) ? 'x' : ' '}] ${line.text}`)
    .join('\n');
  const active = lastActive(state.activity);

  return `---
topic: ${course.topic}
started: ${state.started}
---

## Milestones

${milestones}

## Streak

- Last active: ${active ?? '—'}
- Consecutive active days: ${streak(state.activity, now)}

## Coverage

- Milestones: ${cov.milestonesDone}/${cov.milestonesTotal}
- Blueprint topics with mastery check passed: ${cov.topicsPassed}/${cov.topicsTotal}
`;
}
