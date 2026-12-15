import type { Graph, Result, Session } from './types.ts';
import { HANDLE, nodeResolver } from './handle.ts';
import { readSession, type TutorTag } from './protocol.ts';
import { SLUG, checkKeys, isCalendarDate, isIsoTimestamp, isNonEmptyString, isOneOf } from './shape.ts';

// Clock time: how long the learner actually spent, per session, lesson page or
// outside activity. One line per entry in courses/<slug>/time.jsonl (gitignored).
//
// Two numbers per entry:
// - wallMinutes: first to last moment of the activity (a session's first and last
//   message, or the time a lesson page was open and visible).
// - activeMinutes: the same span with every idle gap capped at IDLE_CAP_MINUTES, so
//   walking away from the desk does not count. A learner who thinks for 25 minutes on
//   one question is undercounted; that is the price of not counting a lunch break.
//
// The log is append-only. When two lines share a ref, the later one wins, so
// re-logging a session or re-exporting a lesson replaces the earlier figure.

export const IDLE_CAP_MINUTES = 10;

export const SESSION_MODES = ['tutor', 'practice', 'probe', 'editor', 'roommate'] as const;
export const MANUAL_MODES = ['lab', 'reading', 'video', 'mock-exam'] as const;
export const TIME_MODES = [...SESSION_MODES, 'lesson', ...MANUAL_MODES, 'other'] as const;
export type TimeMode = (typeof TIME_MODES)[number];

export type TimeEntry = {
  ref: string; // session id, "lesson:week-NN", or "manual:<ISO timestamp>"
  mode: TimeMode;
  date: string; // YYYY-MM-DD, local
  start: string | null; // ISO, null for a manual entry with no start time
  activeMinutes: number;
  wallMinutes: number;
  nodes: string[]; // node ids the time went to, when known
  note: string | null;
};

const KEYS = ['ref', 'mode', 'date', 'start', 'activeMinutes', 'wallMinutes', 'nodes', 'note'];

/** Minutes rounded to one decimal. */
export function roundMinutes(ms: number): number {
  return Math.round(ms / 6000) / 10;
}

/** The local calendar date of an ISO timestamp, in the time zone the script runs in. */
export function localDate(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function modeOfTag(tag: TutorTag): (typeof SESSION_MODES)[number] | null {
  switch (tag.kind) {
    case 'predict':
    case 'explain':
    case 'check':
      return 'tutor';
    case 'practice':
      return 'practice';
    case 'probe':
      return 'probe';
    case 'locate':
    case 'revise':
      return 'editor';
    case 'map':
      return 'roommate';
    default:
      return null; // hints occur in both Tutor and Practice sessions
  }
}

/** The role that ran a session, read from its tag lines. Untagged sessions are "other". */
export function sessionMode(session: Session): TimeMode {
  const counts = new Map<TimeMode, number>();
  for (const { tag } of readSession(session).exchanges) {
    const mode = modeOfTag(tag);
    if (mode) counts.set(mode, (counts.get(mode) ?? 0) + 1);
  }
  let best: TimeMode = 'other';
  let most = 0;
  for (const mode of SESSION_MODES) {
    const n = counts.get(mode) ?? 0;
    if (n > most) [best, most] = [mode, n];
  }
  return best;
}

/**
 * Node ids named in a session's tags, in first-seen order. A handle is resolved through the graph
 * and left out when the graph does not have it. New ideas (new:<x>) are left out.
 */
export function sessionNodes(session: Session, graph: Pick<Graph, 'nodes'> = { nodes: [] }): string[] {
  const resolve = nodeResolver(graph);
  const seen = new Set<string>();
  for (const { tag } of readSession(session).exchanges) {
    for (const ref of tag.nodes) {
      const id = resolve(ref);
      if (!ref.isNew && !HANDLE.test(id)) seen.add(id);
    }
  }
  return [...seen];
}

/** Clock time for a captured session, from its message timestamps. */
export function sessionTime(
  session: Session,
  capMinutes: number = IDLE_CAP_MINUTES,
  graph: Pick<Graph, 'nodes'> = { nodes: [] },
): TimeEntry {
  const times = session.messages.map((m) => Date.parse(m.at)).sort((a, b) => a - b);
  const cap = capMinutes * 60000;
  let active = 0;
  for (let i = 1; i < times.length; i++) active += Math.min(times[i] - times[i - 1], cap);
  const wall = times.length > 1 ? times[times.length - 1] - times[0] : 0;
  const start = times.length ? new Date(times[0]).toISOString() : session.started;
  return {
    ref: session.id,
    mode: sessionMode(session),
    date: localDate(start),
    start,
    activeMinutes: roundMinutes(active),
    wallMinutes: roundMinutes(wall),
    nodes: sessionNodes(session, graph),
    note: null,
  };
}

/** A manual entry for time spent outside ALTER: a lab, reading, a video course, a mock exam. */
export function manualTime(
  mode: (typeof MANUAL_MODES)[number],
  minutes: number,
  date: string,
  loggedAt: string,
  nodes: string[] = [],
  note: string | null = null,
): TimeEntry {
  const m = Math.round(minutes * 10) / 10;
  return { ref: `manual:${loggedAt}`, mode, date, start: null, activeMinutes: m, wallMinutes: m, nodes, note };
}

// ---- Lesson page → time line ----
// Inlined into the lesson page with Function.prototype.toString, like evidenceLine,
// so the browser and the tests share one definition. Keep it self-contained.

export function lessonTimeLine(week: number, start: string, activeMs: number, wallMs: number, date: string, nodes: string[]) {
  const min = function (ms: number) { return Math.round(ms / 6000) / 10; };
  const active = min(activeMs);
  return {
    ref: 'lesson:week-' + String(week).padStart(2, '0'),
    mode: 'lesson',
    date: date,
    start: start,
    activeMinutes: active,
    wallMinutes: Math.max(active, min(wallMs)),
    nodes: nodes,
    note: null,
  };
}

// ---- The time.jsonl file ----

function isMinutes(x: unknown): x is number {
  return typeof x === 'number' && Number.isFinite(x) && x >= 0 && x <= 24 * 60;
}

export function parseTimeEntry(input: unknown, path = ''): Result<TimeEntry> {
  const errors: string[] = [];
  const p = (k: string) => (path ? `${path}: ${k}` : k);
  const shape: string[] = [];
  const isObject = checkKeys(input, KEYS, '', shape);
  errors.push(...shape.map(p));
  if (!isObject) return { ok: false, errors };
  if (!isNonEmptyString(input.ref)) errors.push(`${p('ref')}: expected a non-empty string`);
  if (!isOneOf(input.mode, TIME_MODES)) errors.push(`${p('mode')}: expected one of ${TIME_MODES.join(', ')}`);
  if (!isCalendarDate(input.date)) errors.push(`${p('date')}: expected YYYY-MM-DD`);
  if (input.start !== null && !isIsoTimestamp(input.start)) errors.push(`${p('start')}: expected an ISO timestamp or null`);
  if (!isMinutes(input.activeMinutes)) errors.push(`${p('activeMinutes')}: expected minutes from 0 to 1440`);
  if (!isMinutes(input.wallMinutes)) errors.push(`${p('wallMinutes')}: expected minutes from 0 to 1440`);
  if (isMinutes(input.activeMinutes) && isMinutes(input.wallMinutes) && input.activeMinutes > input.wallMinutes) {
    errors.push(`${p('activeMinutes')}: more than wallMinutes`);
  }
  if (!Array.isArray(input.nodes) || !input.nodes.every((n) => typeof n === 'string' && SLUG.test(n))) {
    errors.push(`${p('nodes')}: expected an array of node ids`);
  }
  if (input.note !== null && typeof input.note !== 'string') errors.push(`${p('note')}: expected a string or null`);
  return errors.length ? { ok: false, errors } : { ok: true, value: input as TimeEntry };
}

/** Parses time.jsonl. Errors name the line number in the file. */
export function parseTimeFile(text: string): Result<TimeEntry[]> {
  const errors: string[] = [];
  const entries: TimeEntry[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    if (raw.trim() === '') return;
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      errors.push(`line ${i + 1}: invalid JSON`);
      return;
    }
    const parsed = parseTimeEntry(json, `line ${i + 1}`);
    if (parsed.ok) entries.push(parsed.value);
    else errors.push(...parsed.errors);
  });
  return errors.length ? { ok: false, errors } : { ok: true, value: entries };
}

/** One JSON line, keys in a fixed order. */
export function serializeTimeEntry(e: TimeEntry): string {
  return JSON.stringify(Object.fromEntries(KEYS.map((k) => [k, e[k as keyof TimeEntry]])));
}

/** The latest entry for each ref, in the order each ref was last written. */
export function latestByRef(entries: readonly TimeEntry[]): TimeEntry[] {
  const latest = new Map<string, TimeEntry>();
  for (const e of entries) {
    latest.delete(e.ref);
    latest.set(e.ref, e);
  }
  return [...latest.values()];
}

/** True when appending e would change nothing: the latest line for its ref is identical. */
export function alreadyLogged(entries: readonly TimeEntry[], e: TimeEntry): boolean {
  const last = [...entries].reverse().find((x) => x.ref === e.ref);
  return last !== undefined && serializeTimeEntry(last) === serializeTimeEntry(e);
}

// ---- Totals ----

export type Totals = { activeMinutes: number; wallMinutes: number; entries: number };
export type TimeReport = { total: Totals; byMode: [TimeMode, Totals][]; byWeek: [string, Totals][] };

/** ISO 8601 week of a calendar date, as "2026-W50". Weeks start on Monday. */
export function isoWeek(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day); // the Thursday of this week decides its year
  const year = d.getUTCFullYear();
  const week = Math.ceil(((d.getTime() - Date.UTC(year, 0, 1)) / 86400000 + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

function add(t: Totals | undefined, e: TimeEntry): Totals {
  const base = t ?? { activeMinutes: 0, wallMinutes: 0, entries: 0 };
  return {
    activeMinutes: Math.round((base.activeMinutes + e.activeMinutes) * 10) / 10,
    wallMinutes: Math.round((base.wallMinutes + e.wallMinutes) * 10) / 10,
    entries: base.entries + 1,
  };
}

/** Totals over the latest entry per ref: overall, per mode (in TIME_MODES order), per ISO week (oldest first). */
export function timeReport(entries: readonly TimeEntry[]): TimeReport {
  let total: Totals = { activeMinutes: 0, wallMinutes: 0, entries: 0 };
  const byMode = new Map<TimeMode, Totals>();
  const byWeek = new Map<string, Totals>();
  for (const e of latestByRef(entries)) {
    total = add(total, e);
    byMode.set(e.mode, add(byMode.get(e.mode), e));
    const w = isoWeek(e.date);
    byWeek.set(w, add(byWeek.get(w), e));
  }
  return {
    total,
    byMode: TIME_MODES.filter((m) => byMode.has(m)).map((m) => [m, byMode.get(m)!]),
    byWeek: [...byWeek.entries()].sort(([a], [b]) => a.localeCompare(b)),
  };
}

/** "45m" under an hour, "2h 05m" from an hour up. */
export function formatMinutes(minutes: number): string {
  const m = Math.round(minutes);
  if (m < 60) return `${m}m`;
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`;
}
