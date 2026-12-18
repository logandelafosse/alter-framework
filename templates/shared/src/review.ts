import { newCard, schedule, isDue, masteryLevel, type Grade, type Flashcard } from './srs';

export interface PromptInput {
  prompt: string;
  answer?: string;
}

export interface ReviewItem {
  id: string;
  prompt: string;
  answer?: string;
  source: string;
  course: string;
  reps: number;
  ease: number;
  interval: number;
  due: string;
  timesWrong: number;
}

function toCard(item: ReviewItem): Flashcard {
  return {
    id: item.id,
    front: item.prompt,
    back: item.answer ?? '',
    reps: item.reps,
    ease: item.ease,
    interval: item.interval,
    due: item.due,
  };
}

export function newReviewItem(
  course: string,
  source: string,
  prompt: string,
  answer?: string,
  now: Date = new Date(),
): ReviewItem {
  const id = `review-${now.getTime()}-${Math.random().toString(36).slice(2, 8)}`;
  const card = newCard(id, prompt, answer ?? '', now);
  return {
    id: card.id,
    prompt,
    answer,
    source,
    course,
    reps: card.reps,
    ease: card.ease,
    interval: card.interval,
    due: card.due,
    timesWrong: 0,
  };
}

export function applyGrade(item: ReviewItem, grade: Grade, now: Date = new Date()): ReviewItem {
  const card = schedule(toCard(item), grade, now);
  return {
    ...item,
    reps: card.reps,
    ease: card.ease,
    interval: card.interval,
    due: card.due,
    timesWrong: item.timesWrong + (grade === 1 ? 1 : 0),
  };
}

export function dueItems(items: ReviewItem[], now: Date = new Date()): ReviewItem[] {
  return items.filter((i) => isDue(toCard(i), now));
}

export function masterySummary(
  items: ReviewItem[],
): Record<'new' | 'learning' | 'review' | 'mastered', number> {
  const summary = { new: 0, learning: 0, review: 0, mastered: 0 } as Record<
    'new' | 'learning' | 'review' | 'mastered',
    number
  >;
  for (const item of items) {
    summary[masteryLevel(toCard(item))] += 1;
  }
  return summary;
}

export function parseActiveRecallPrompts(markdown: string): PromptInput[] {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((l) => /^##\s+Active-recall prompts\s*$/.test(l.trim()));
  if (start === -1) return [];

  const section: string[] = [];
  for (let i = start + 1; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) break;
    section.push(lines[i]);
  }

  const prompts: PromptInput[] = [];
  for (const line of section) {
    const m = line.match(/^([ \t]*)[-*+]\s+(.*)$/);
    if (!m) continue;
    const indent = m[1].length;
    const text = m[2].trim();
    if (indent === 0) {
      prompts.push({ prompt: text });
    } else {
      const last = prompts[prompts.length - 1];
      if (last) last.answer = last.answer ? `${last.answer}; ${text}` : text;
    }
  }
  return prompts;
}

export function normalizePrompt(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, ' ');
}
