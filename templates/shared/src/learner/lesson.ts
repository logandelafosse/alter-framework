import type { Cue, Graph, Result } from './types.ts';
import { SLUG, at, checkKeys, isNonEmptyString, isOneOf, isRecord } from './shape.ts';
import { MODE_SCRIPT, PAGE_CSP, escapeHtml, offlineTokens, scriptJson, type PageStyles } from './page.ts';
import { IDLE_CAP_MINUTES, lessonTimeLine } from './clock.ts';

// Re-exported so the lesson CLI and tests keep one import.
export { escapeHtml, offlineTokens, type PageStyles };

// A lesson is one milestone week taught as a page: why it matters, what you will be able
// to do, steps you read (each with a diagram and an optional worked example), the key
// points, a quiz, and a hands-on lab. The Lesson agent writes lessons/week-NN.json and
// scripts/build-lesson.mjs renders week-NN.html. Every step and quiz item names graph
// nodes, so quiz results can become evidence (source.kind "external").
//
// Text fields may use `backticks` for inline code. Nothing else is interpreted.

export type WorkedExample = {
  title: string;
  code: string; // SQL or a psql session, shown verbatim
  explain: string;
};

export type LessonStep = {
  node: string;
  heading: string;
  predict: string; // a "think first" question shown above the step; it does not hide it
  paragraphs: string[]; // the explanation, read in order
  figure: string; // inline <svg>, colors from var(--*) only
  caption: string;
  example: WorkedExample | null;
};

export type QuizItem = {
  id: string;
  nodes: string[];
  cue: Cue;
  prompt: string;
  answer: string;
  why: string;
};

export type Lab = {
  title: string;
  steps: string[]; // things to do, in order
  done: string; // the milestone's "done when", in the learner's terms
};

export type Lesson = {
  version: 1;
  course: string;
  week: number;
  title: string;
  why: string; // why this week matters for the learner's destination
  objectives: string[]; // "by the end you can ..."
  steps: LessonStep[];
  summary: string[]; // the key points
  quiz: QuizItem[];
  lab: Lab;
};

export const STEP_WORD_CAP = 220;
export const MIN_QUIZ_ITEMS = 3;
export const MIN_NEW_CUES = 2;

const LESSON_KEYS = ['version', 'course', 'week', 'title', 'why', 'objectives', 'steps', 'summary', 'quiz', 'lab'];
const STEP_KEYS = ['node', 'heading', 'predict', 'paragraphs', 'figure', 'caption', 'example'];
const QUIZ_KEYS = ['id', 'nodes', 'cue', 'prompt', 'answer', 'why'];

// The figure is pasted into the page as markup, so anything that can run code,
// load from the network, or bypass the design tokens is refused.
const FIGURE_RULES: [RegExp, string][] = [
  [/<script/i, 'contains <script>'],
  [/\son[a-z]+\s*=/i, 'contains an event handler attribute'],
  [/javascript:/i, 'contains a javascript: URL'],
  [/<(foreignObject|iframe|image|use)\b/i, 'contains an element that can embed or load content'],
  [/(href|src)\s*=\s*["']?\s*(https?:|\/\/|data:)/i, 'loads from a URL'],
  [/#[0-9a-f]{3,8}\b/i, 'uses a raw hex color; use var(--*) tokens'],
  [/\b(rgb|rgba|hsl|hsla)\(/i, 'uses a raw color function; use var(--*) tokens'],
];

const words = (s: string) => (s.trim() === '' ? 0 : s.trim().split(/\s+/).length);

function checkText(x: unknown, path: string, errors: string[]): void {
  if (!isNonEmptyString(x)) errors.push(`${path}: expected a non-empty string`);
}

// nodeIds is null for a preview: ids must be slugs, but need not be in a graph yet.
function checkTextList(x: unknown, path: string, min: number, max: number, errors: string[]): void {
  if (!Array.isArray(x) || x.length < min || x.length > max) {
    errors.push(`${path}: expected ${min} to ${max} items`);
    return;
  }
  x.forEach((s, i) => checkText(s, at(path, i), errors));
}

function checkNode(x: unknown, path: string, nodeIds: ReadonlySet<string> | null, errors: string[]): void {
  if (typeof x !== 'string' || !SLUG.test(x)) errors.push(`${path}: expected a node id, got ${JSON.stringify(x)}`);
  else if (nodeIds && !nodeIds.has(x)) errors.push(`${path}: unknown node "${x}"; build the lesson after the Registrar has merged the week's session`);
}

function checkFigure(x: unknown, path: string, errors: string[]): void {
  if (typeof x !== 'string' || !/^\s*<svg\b[\s\S]*<\/svg>\s*$/i.test(x)) {
    errors.push(`${path}: expected one inline <svg>...</svg>`);
    return;
  }
  if (!/\baria-label\s*=\s*"[^"]+"/.test(x) || !/\brole\s*=\s*"img"/.test(x)) {
    errors.push(`${path}: the <svg> needs role="img" and an aria-label`);
  }
  for (const [rule, why] of FIGURE_RULES) if (rule.test(x)) errors.push(`${path}: ${why}`);
}

// Pass graph null only for a preview build, which cannot export evidence.
export function parseLesson(input: unknown, graph: Graph | null): Result<Lesson> {
  const errors: string[] = [];
  if (!checkKeys(input, LESSON_KEYS, '', errors)) return { ok: false, errors };
  const nodeIds = graph ? new Set(graph.nodes.map((n) => n.id)) : null;

  if (input.version !== 1) errors.push(`version: expected 1, got ${JSON.stringify(input.version)}`);
  if (typeof input.course !== 'string' || !SLUG.test(input.course)) errors.push('course: expected the course slug');
  if (!Number.isInteger(input.week) || (input.week as number) < 0) errors.push('week: expected an integer >= 0');
  checkText(input.title, 'title', errors);
  checkText(input.why, 'why', errors);
  checkTextList(input.objectives, 'objectives', 2, 5, errors);
  checkTextList(input.summary, 'summary', 3, 7, errors);

  const stepNodes = new Set<string>();
  if (!Array.isArray(input.steps) || input.steps.length === 0) errors.push('steps: expected a non-empty array');
  else
    input.steps.forEach((s, i) => {
      const p = at('steps', i);
      if (!checkKeys(s, STEP_KEYS, p, errors)) return;
      checkNode(s.node, at(p, 'node'), nodeIds, errors);
      if (typeof s.node === 'string') stepNodes.add(s.node);
      for (const k of ['heading', 'predict', 'caption']) checkText(s[k], at(p, k), errors);
      checkTextList(s.paragraphs, at(p, 'paragraphs'), 1, 4, errors);
      if (Array.isArray(s.paragraphs)) {
        const n = s.paragraphs.reduce((sum: number, x: unknown) => sum + (typeof x === 'string' ? words(x) : 0), 0);
        if (n > STEP_WORD_CAP) errors.push(`${at(p, 'paragraphs')}: ${n} words; a step is ${STEP_WORD_CAP} words or fewer. Split it into two steps`);
      }
      checkFigure(s.figure, at(p, 'figure'), errors);
      if (s.example !== null && checkKeys(s.example, ['title', 'code', 'explain'], at(p, 'example'), errors)) {
        for (const k of ['title', 'code', 'explain']) checkText(s.example[k], at(at(p, 'example'), k), errors);
      }
    });

  if (checkKeys(input.lab, ['title', 'steps', 'done'], 'lab', errors)) {
    checkText(input.lab.title, 'lab.title', errors);
    checkTextList(input.lab.steps, 'lab.steps', 2, 8, errors);
    checkText(input.lab.done, 'lab.done', errors);
  }

  const quizNodes = new Set<string>();
  const ids = new Set<string>();
  if (!Array.isArray(input.quiz) || input.quiz.length < MIN_QUIZ_ITEMS) {
    errors.push(`quiz: expected at least ${MIN_QUIZ_ITEMS} items`);
  }
  if (Array.isArray(input.quiz))
    input.quiz.forEach((q, i) => {
      const p = at('quiz', i);
      if (!checkKeys(q, QUIZ_KEYS, p, errors)) return;
      if (typeof q.id !== 'string' || !SLUG.test(q.id)) errors.push(`${at(p, 'id')}: expected a slug such as "q1"`);
      else if (ids.has(q.id)) errors.push(`${at(p, 'id')}: duplicate id "${q.id}"`);
      else ids.add(q.id);
      if (!Array.isArray(q.nodes) || q.nodes.length === 0) errors.push(`${at(p, 'nodes')}: expected a non-empty array`);
      else
        q.nodes.forEach((n, j) => {
          checkNode(n, at(at(p, 'nodes'), j), nodeIds, errors);
          if (typeof n === 'string') quizNodes.add(n);
        });
      if (!isOneOf(q.cue, ['familiar', 'new'])) errors.push(`${at(p, 'cue')}: expected "familiar" or "new"`);
      for (const k of ['prompt', 'answer', 'why']) checkText(q[k], at(p, k), errors);
    });

  for (const n of stepNodes) if (!quizNodes.has(n)) errors.push(`quiz: no item tests step node "${n}"`);
  if (Array.isArray(input.quiz)) {
    const fresh = input.quiz.filter((q) => isRecord(q) && q.cue === 'new').length;
    if (fresh < MIN_NEW_CUES) {
      errors.push(`quiz: ${fresh} item(s) with cue "new"; at least ${MIN_NEW_CUES} put the idea to work on a case the lesson did not show`);
    }
  }

  return errors.length ? { ok: false, errors } : { ok: true, value: input as Lesson };
}

// ---- Grounding a week ----
// A lesson is built only for a week the curriculum plans and the library serves. These read
// the box files with plain line rules, so the gate is a script, not a judgment.

const weekPattern = (week: number) => new RegExp(`\\bWeek\\s+${week}\\b`);

/** The week's line in curriculum.md's ## Milestones, and its "Done when" text (or the whole line). */
export function milestoneFor(curriculumMd: string, week: number): { line: string; doneWhen: string } | null {
  const lines = curriculumMd.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === '## Milestones');
  if (start === -1) return null;
  for (let i = start + 1; i < lines.length && !/^##\s/.test(lines[i]); i++) {
    const line = lines[i].trim();
    if (!weekPattern(week).test(line)) continue;
    const done = /Done when:\s*(.+)$/.exec(line);
    return { line, doneWhen: done ? done[1].trim() : line };
  }
  return null;
}

/** The week number library.md's frontmatter `milestone:` names, or null. */
export function libraryWeek(libraryMd: string): number | null {
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(libraryMd);
  const m = fm && /^milestone:\s*.*?\bWeek\s+(\d+)\b/m.exec(fm[1]);
  return m ? Number(m[1]) : null;
}

export function groundWeek(
  curriculumMd: string,
  libraryMd: string,
  week: number,
): { ok: true; doneWhen: string } | { ok: false; reason: string } {
  const milestone = milestoneFor(curriculumMd, week);
  if (!milestone) return { ok: false, reason: `curriculum.md has no week ${week} milestone` };
  const served = libraryWeek(libraryMd);
  if (served === null) return { ok: false, reason: 'library.md does not name a week in its milestone: line' };
  if (served !== week) {
    return { ok: false, reason: `library.md serves week ${served}, not week ${week}. The Librarian curates week ${week} first` };
  }
  return { ok: true, doneWhen: milestone.doneWhen };
}

// ---- Quiz results → evidence lines ----
// This function is also inlined into the page with Function.prototype.toString,
// so the browser and the tests share one definition. Keep it self-contained.

export function evidenceLine(
  node: string,
  item: { id: string; nodes: string[]; cue: string },
  result: { outcome: string; confidence: number },
  week: number,
  date: string,
) {
  const ref = 'lesson:week-' + String(week).padStart(2, '0') + '#' + item.id;
  return {
    node: node,
    date: date,
    source: { kind: 'external', ref: ref },
    outcome: result.outcome,
    cue: item.cue,
    combined: item.nodes.length,
    constraint: null,
    confidence: result.confidence,
    hints: 0,
  };
}

// ---- Rendering ----
// The page follows the design system (DESIGN.md, and the socratic-quiz spec in the Claude
// Design handoff): tokens and the shared .alter-* components are inlined so the file works
// offline, serif for what the learner reads, sans for what they act on, gold only on the
// next action, and StateNotes for feedback.

// Escapes text, then turns `backticks` into inline code. Nothing else is markup.
export function inline(s: string): string {
  return escapeHtml(s).replace(/`([^`]+)`/g, '<code class="lp-code">$1</code>');
}

export const weekFile = (week: number) => `week-${String(week).padStart(2, '0')}`;

const PAGE_CSS = `
.lp-topbar { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: var(--s-4); height: var(--header-h); padding: 0 var(--s-5); background: var(--surface); border-bottom: 1px solid var(--line-1); }
.lp-wordmark { font: 800 var(--fs-h4)/1 var(--font-sans); letter-spacing: var(--ls-display); color: var(--fg-1); }
.lp-course { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lp-rail { width: 120px; height: 2px; background: var(--sunken); border-radius: var(--r-full); overflow: hidden; }
.lp-rail > span { display: block; height: 100%; width: 0; background: var(--accent); transition: width var(--dur-base) var(--ease); }
.lp-main { max-width: calc(var(--max-read) + 2 * var(--card-p)); margin: 0 auto; padding: var(--s-8) var(--s-5) var(--s-9); }
.lp-intro { margin: var(--s-2) 0 var(--s-7); }
.lp-intro .alter-title { margin-top: var(--s-2); }
.lp-h2 { font: 600 var(--fs-h2)/var(--lh-snug) var(--font-serif); margin: var(--s-9) 0 var(--s-2); }
.lp-h3 { font: 600 var(--fs-h3)/var(--lh-snug) var(--font-serif); margin: var(--s-2) 0 var(--s-4); }
.lp-section-meta { margin: 0 0 var(--s-6); }
.lp-lead { color: var(--fg-2); margin: var(--s-4) 0 var(--s-3); }
.lp-h4 { font: 700 var(--fs-h4)/var(--lh-snug) var(--font-sans); margin: var(--s-2) 0 var(--s-3); }
.lp-think { margin: 0 0 var(--s-5); background: transparent; }
.lp-para + .lp-para { margin-top: var(--s-4); }
.lp-list { margin: var(--s-3) 0 0; padding-left: var(--s-5); font: 400 var(--read-fs)/var(--lh-reading) var(--font-serif); max-width: var(--max-read); }
.lp-list li + li { margin-top: var(--s-2); }
.lp-steps { margin-bottom: var(--s-5); }
.lp-code { font: 400 0.88em/1 var(--font-mono); background: var(--sunken); border: 1px solid var(--line-1); border-radius: var(--r-xs); padding: 1px var(--s-1); }
.lp-example { margin-top: var(--s-5); padding-top: var(--s-5); border-top: 1px solid var(--line-1); }
.lp-codeblock { margin: 0 0 var(--s-4); font: 400 var(--fs-small)/1.6 var(--font-mono); color: var(--fg-1); background: var(--sunken); border: 1px solid var(--line-1); border-radius: var(--r-md); padding: var(--s-4); white-space: pre-wrap; overflow-wrap: anywhere; }
.lp-item { margin-bottom: var(--s-5); }
.lp-label { display: block; font: 500 var(--fs-small)/1.55 var(--font-sans); color: var(--fg-2); margin: var(--s-4) 0 var(--s-2); }
.lp-prompt { margin-bottom: var(--s-3); }
.lp-confidence { max-width: 10em; }
.alter-input:disabled { color: var(--fg-2); cursor: default; }
.lp-actions { display: flex; align-items: center; gap: var(--s-3); flex-wrap: wrap; margin-top: var(--s-2); }
.lp-key { font: 400 var(--fs-micro)/1 var(--font-mono); color: var(--fg-3); border: 1px solid var(--line-2); border-radius: var(--r-xs); padding: 3px var(--s-1); }
.lp-reveal { margin-top: var(--s-5); animation: alter-fade-up 400ms var(--ease); }
.lp-reveal > * + * { margin-top: var(--s-4); }
.lp-figure { margin: var(--s-5) 0 0; padding: var(--s-4); background: var(--sunken); border: 1px solid var(--line-1); border-radius: var(--r-md); }
.lp-figure svg { display: block; width: 100%; max-height: 320px; height: auto; }
.lp-figure figcaption { margin-top: var(--s-3); }
.alter-note .alter-reading { margin-bottom: var(--s-2); }
.lp-gradebar .alter-gradebar__btn { font-size: var(--fs-body); }
.lp-gradebar .alter-gradebar__btn.on:disabled { opacity: 1; cursor: default; }
.lp-field-note { margin-top: var(--s-2); }
.lp-command { display: block; margin-top: var(--s-2); font: 400 var(--fs-small)/1.5 var(--font-mono); background: var(--sunken); border: 1px solid var(--line-1); border-radius: var(--r-sm); padding: var(--s-3); overflow-x: auto; white-space: pre; }
.lp-export-text { margin: var(--s-4) 0 0; font: 400 var(--fs-small)/1.5 var(--font-mono); color: var(--fg-2); background: var(--sunken); border: 1px solid var(--line-1); border-radius: var(--r-sm); padding: var(--s-3); white-space: pre-wrap; word-break: break-all; }
@media (max-width: 560px) {
  .lp-topbar { gap: var(--s-3); padding: 0 var(--s-4); }
  .lp-progress-text { display: none; }
  .lp-rail { width: 48px; }
  .lp-main { padding: var(--s-6) var(--s-4) var(--s-8); }
  .lp-intro .alter-title { font-size: var(--fs-h2); }
  .lp-h2 { font-size: var(--fs-h3); margin-top: var(--s-8); }
}
`;

const GRADES: [outcome: string, label: string, tone: string][] = [
  ['fail', 'Missed it', 'again'],
  ['partial', 'Partly', 'hard'],
  ['success', 'Got it', 'good'],
];

function renderExample(ex: WorkedExample): string {
  return `<div class="lp-example">
    <span class="alter-eyebrow">Worked example</span>
    <h4 class="lp-h4">${inline(ex.title)}</h4>
    <pre class="lp-codeblock"><code>${escapeHtml(ex.code)}</code></pre>
    <p class="alter-reading">${inline(ex.explain)}</p>
  </div>`;
}

function renderStep(step: LessonStep, i: number, total: number): string {
  const id = `step-${i + 1}`;
  return `<section class="alter-card lp-item" id="${id}" aria-labelledby="${id}-h">
  <span class="alter-eyebrow">Step ${i + 1} of ${total}</span>
  <h3 class="lp-h3" id="${id}-h">${inline(step.heading)}</h3>
  <div class="alter-note alter-note--info lp-think"><span class="alter-note__label">Think first</span>${inline(step.predict)}</div>
  ${step.paragraphs.map((p) => `<p class="alter-reading lp-para">${inline(p)}</p>`).join('\n  ')}
  <figure class="lp-figure">${step.figure}<figcaption class="alter-meta">${inline(step.caption)}</figcaption></figure>
  ${step.example ? renderExample(step.example) : ''}
</section>`;
}

function renderItem(item: QuizItem, i: number, total: number): string {
  const id = `q-${escapeHtml(item.id)}`;
  return `<article class="alter-card lp-item" id="${id}" data-item="${escapeHtml(item.id)}" aria-labelledby="${id}-h">
  <span class="alter-eyebrow">Question ${i + 1} of ${total}</span>
  <h3 class="lp-h3" id="${id}-h">${inline(item.prompt)}</h3>
  <label class="lp-label" for="${id}-answer">Your answer</label>
  <textarea class="alter-input alter-input--serif" id="${id}-answer" rows="2" placeholder="Answer in your own words first" data-field="answer"></textarea>
  <label class="lp-label" for="${id}-thinking">How you got there</label>
  <textarea class="alter-input alter-input--serif" id="${id}-thinking" rows="2" placeholder="The step you took, or the guess you made" data-field="thinking"></textarea>
  <label class="lp-label" for="${id}-confidence">Confidence, 0 to 100</label>
  <input class="alter-input lp-confidence" id="${id}-confidence" type="text" inputmode="numeric" autocomplete="off" data-field="confidence">
  <div class="alter-note alter-note--incorrect lp-field-note" data-confidence-note hidden><span class="alter-note__label">Not yet</span>Confidence is a whole number from 0 to 100.</div>
  <div class="lp-actions">
    <button type="button" class="alter-btn alter-btn--secondary" data-commit data-action disabled>Commit answer</button>
    <kbd class="lp-key">Ctrl ↵</kbd>
  </div>
  <div data-reveal aria-live="polite"></div>
</article>`;
}

/** The graph nodes a lesson teaches, once each, in step order. */
export function lessonNodes(lesson: Lesson): string[] {
  return [...new Set(lesson.steps.map((s) => s.node).filter((n) => SLUG.test(n)))];
}

// Runs in the page. Answers live only in the JSON block and enter the DOM after commit.
function pageScript(lesson: Lesson, preview: boolean): string {
  return `(function () {
${evidenceLine.toString()}
var key = ${scriptJson(lesson.quiz.map((q) => ({ id: q.id, nodes: q.nodes, cue: q.cue })))};
var grades = ${scriptJson(GRADES)};
var week = ${lesson.week};
var file = ${scriptJson(weekFile(lesson.week))};
var results = {};
var preview = ${preview};
var root = document.documentElement;

function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function note(tone, label, text) { var n = el('div', 'alter-note alter-note--' + tone); n.append(el('span', 'alter-note__label', label)); n.append(document.createTextNode(text)); return n; }
function setPrimary(btn, on) { if (!btn) return; btn.classList.toggle('alter-btn--primary', on); btn.classList.toggle('alter-btn--secondary', !on); }
function saveText(text, name, outId, noteId) {
  var out = document.getElementById(outId); out.textContent = text; out.hidden = false;
  if (navigator.clipboard) navigator.clipboard.writeText(text).catch(function () {});
  var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/jsonl' })); a.download = name; a.click();
  document.getElementById(noteId).hidden = false;
}

// Clock: time counts while the page is visible; active time also needs a key, click,
// scroll or pointer move in the last IDLE minutes. Totals persist per course and week,
// so closing the page and coming back adds to them.
${lessonTimeLine.toString()}
var IDLE = ${IDLE_CAP_MINUTES} * 60000;
var timeKey = 'alter:time:' + ${scriptJson(lesson.course)} + ':' + file;
var nodes = ${scriptJson(lessonNodes(lesson))};
var clock = null;
try { clock = JSON.parse(localStorage.getItem(timeKey) || 'null'); } catch (e) {}
if (!clock || typeof clock.start !== 'string' || typeof clock.active !== 'number' || typeof clock.open !== 'number') clock = { start: new Date().toISOString(), active: 0, open: 0 };
var lastInput = Date.now();
var lastTick = Date.now();
function touch() { lastInput = Date.now(); }
['pointerdown', 'pointermove', 'keydown', 'scroll', 'wheel', 'input', 'touchstart'].forEach(function (t) { document.addEventListener(t, touch, { passive: true, capture: true }); });
document.addEventListener('visibilitychange', function () { lastTick = Date.now(); if (document.visibilityState === 'visible') touch(); });
function minutesText(ms) { var m = Math.round(ms / 60000); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0') + ' min'; }
function showTime() { document.getElementById('time-text').textContent = 'Active ' + minutesText(clock.active) + ' · open ' + minutesText(clock.open); }
setInterval(function () {
  var now = Date.now();
  var dt = Math.min(now - lastTick, 5000); // a sleeping laptop does not count
  lastTick = now;
  if (document.visibilityState !== 'visible') return;
  clock.open += dt;
  if (now - lastInput < IDLE) clock.active += dt;
  try { localStorage.setItem(timeKey, JSON.stringify(clock)); } catch (e) {}
  showTime();
}, 1000);
showTime();
document.getElementById('export-time').addEventListener('click', function () {
  var s = new Date(clock.start);
  var day = s.getFullYear() + '-' + String(s.getMonth() + 1).padStart(2, '0') + '-' + String(s.getDate()).padStart(2, '0');
  saveText(JSON.stringify(lessonTimeLine(week, clock.start, clock.active, clock.open, day, nodes)) + '\\n', file + '.time.jsonl', 'time-export-text', 'time-note');
});

// Mode: the toggle persists; the first visit follows the system setting.
var modeBtn = document.getElementById('mode');
function showMode() { modeBtn.textContent = root.getAttribute('data-mode') === 'light' ? 'Dark mode' : 'Light mode'; }
modeBtn.addEventListener('click', function () {
  var next = root.getAttribute('data-mode') === 'light' ? 'dark' : 'light';
  root.setAttribute('data-mode', next);
  try { localStorage.setItem('alter:mode', next); } catch (e) {}
  showMode();
});
showMode();

// Progress and the next action: gold marks only the first unanswered question.
var units = Array.prototype.slice.call(document.querySelectorAll('[data-item]'));
var exportBtn = document.getElementById('export');
function done(u) { return u.hasAttribute('data-done'); }
function refresh() {
  var finished = units.filter(done).length;
  document.getElementById('rail-fill').style.width = (100 * finished / units.length) + '%';
  var rail = document.getElementById('rail'); rail.setAttribute('aria-valuenow', String(finished));
  document.getElementById('progress-text').textContent = finished + ' of ' + units.length + ' done';
  var next = units.filter(function (u) { return !done(u); })[0];
  document.querySelectorAll('[data-action]').forEach(function (b) { setPrimary(b, false); });
  if (next) setPrimary(next.querySelector('[data-action]:not([hidden])'), true);
  setPrimary(exportBtn, !next && Object.keys(results).length > 0);
}

// Ctrl or Cmd + Enter inside a field runs that unit's action.
document.addEventListener('keydown', function (ev) {
  if (ev.key !== 'Enter' || !(ev.ctrlKey || ev.metaKey)) return;
  var unit = ev.target.closest && ev.target.closest('[data-item]');
  var btn = unit && unit.querySelector('[data-action]:not([hidden])');
  if (btn && !btn.disabled) { ev.preventDefault(); btn.click(); }
});

function confidenceOf(art) { var v = art.querySelector('[data-field=confidence]').value.trim(); return /^\\d+$/.test(v) && Number(v) <= 100 ? Number(v) : null; }
function ready(art) { return ['answer', 'thinking'].every(function (f) { return art.querySelector('[data-field=' + f + ']').value.trim() !== ''; }) && confidenceOf(art) !== null; }

document.querySelectorAll('[data-item]').forEach(function (art) {
  var commit = art.querySelector('[data-commit]');
  var confNote = art.querySelector('[data-confidence-note]');
  var conf = art.querySelector('[data-field=confidence]');
  art.addEventListener('input', function () {
    commit.disabled = !ready(art);
    confNote.hidden = conf.value.trim() === '' || confidenceOf(art) !== null;
  });
  commit.addEventListener('click', function () {
    var answers = JSON.parse(document.getElementById('answers').textContent);
    var a = answers[art.getAttribute('data-item')];
    art.querySelectorAll('[data-field]').forEach(function (f) { f.disabled = true; });
    commit.hidden = true; commit.nextElementSibling.hidden = true;
    var box = art.querySelector('[data-reveal]');
    box.className = 'lp-reveal';
    var ref = el('div', 'alter-note alter-note--correct');
    ref.append(el('span', 'alter-note__label', 'Reference answer'), el('p', 'alter-reading', a.answer), el('span', 'alter-meta', a.why));
    var ask = el('span', 'lp-label', 'Compare it with yours. How did you do?');
    ask.id = art.id + '-grade';
    var bar = el('div', 'alter-gradebar lp-gradebar');
    bar.setAttribute('role', 'group'); bar.setAttribute('aria-labelledby', ask.id);
    grades.forEach(function (g, i) {
      var b = el('button', 'alter-gradebar__btn alter-gradebar__btn--' + g[2]);
      b.type = 'button';
      b.append(el('span', '', g[1]), el('kbd', '', String(i + 1)));
      b.addEventListener('click', function () {
        results[art.getAttribute('data-item')] = { outcome: g[0], confidence: confidenceOf(art) };
        bar.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
        b.classList.add('on'); b.setAttribute('aria-pressed', 'true');
        box.append(note('info', 'Recorded', 'Recorded as ' + g[0] + (preview ? '. This preview does not export it.' : '. It is in the export below.')));
        art.setAttribute('data-done', '');
        if (exportBtn) exportBtn.disabled = false;
        refresh();
      });
      bar.append(b);
    });
    art.addEventListener('keydown', function (ev) {
      if (art.hasAttribute('data-done') || ev.target.tagName === 'TEXTAREA' || ev.target.tagName === 'INPUT') return;
      var n = Number(ev.key);
      if (n >= 1 && n <= grades.length) { ev.preventDefault(); bar.children[n - 1].click(); }
    });
    box.append(ref, ask, bar);
    bar.firstChild.focus();
  });
});

if (exportBtn) exportBtn.addEventListener('click', function () {
  var date = today();
  var lines = [];
  key.forEach(function (item) { var r = results[item.id]; if (!r) return; item.nodes.forEach(function (node) { lines.push(JSON.stringify(evidenceLine(node, item, r, week, date))); }); });
  saveText(lines.join('\\n') + '\\n', file + '.evidence.jsonl', 'export-text', 'export-note');
});

refresh();
})();`;
}

// Always present, previews included: time spent is worth logging even when answers are not.
function timeSection(file: string, course: string): string {
  return `<section class="alter-card lp-item" aria-labelledby="time-h">
  <span class="alter-eyebrow">Clock</span>
  <h3 class="lp-h3" id="time-h">Your time on this page</h3>
  <p class="alter-meta" id="time-text">Active 0 min · open 0 min</p>
  <p class="alter-meta">Active time pauses after ${IDLE_CAP_MINUTES} minutes without a key, click or scroll, and while the page is hidden. Time on the lab outside this page is not counted here. Log it with <code class="lp-code">node scripts/log-time.mjs courses/${course} --manual --mode lab --minutes &lt;n&gt;</code>.</p>
  <div class="lp-actions">
    <button type="button" class="alter-btn alter-btn--secondary" id="export-time">Export time</button>
  </div>
  <div class="alter-note alter-note--info lp-field-note" id="time-note" hidden>
    <span class="alter-note__label">Saved</span>Downloaded ${file}.time.jsonl and copied it. From the repository root, run:
    <code class="lp-command">node scripts/log-time.mjs courses/${course} --import ${file}.time.jsonl</code>
  </div>
  <pre class="lp-export-text" id="time-export-text" hidden></pre>
</section>`;
}

function previewSection(): string {
  return `<section class="alter-card lp-item" aria-labelledby="export-h">
  <span class="alter-eyebrow">Evidence</span>
  <h3 class="lp-h3" id="export-h">This is a preview</h3>
  <div class="alter-note alter-note--info"><span class="alter-note__label">Not recorded</span>Answers on this page are not exported. The course graph does not have this week's ideas yet. After the week's Tutor session is recorded, the page is rebuilt with export turned on.</div>
</section>`;
}


export function renderLesson(lesson: Lesson, styles: PageStyles, options: { preview?: boolean } = {}): string {
  const preview = options.preview === true;
  const answers = Object.fromEntries(lesson.quiz.map((q) => [q.id, { answer: q.answer, why: q.why }]));
  const file = weekFile(lesson.week);
  const units = lesson.quiz.length;
  const course = escapeHtml(lesson.course);
  return `<!doctype html>
<html lang="en" data-mode="dark" data-density="balanced">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${PAGE_CSP}">
<title>${escapeHtml(lesson.title)} · ALTER</title>
<script>${MODE_SCRIPT}</script>
<style>${offlineTokens(styles.tokens)}
${styles.components}
${PAGE_CSS}</style>
</head>
<body>
<header class="lp-topbar">
  <span class="lp-wordmark">ALTER</span>
  <span class="alter-meta lp-course">${course} · week ${lesson.week}</span>
  <span class="lp-rail" id="rail" role="progressbar" aria-label="Questions answered" aria-valuemin="0" aria-valuemax="${units}" aria-valuenow="0"><span id="rail-fill"></span></span>
  <span class="alter-meta lp-progress-text" id="progress-text">0 of ${units} done</span>
  <button type="button" class="alter-btn alter-btn--ghost" id="mode">Light mode</button>
</header>
<main class="lp-main">
<div class="lp-intro">
  <span class="alter-eyebrow">Week ${lesson.week} · lesson${preview ? ' · preview' : ''}</span>
  <h1 class="alter-title">${escapeHtml(lesson.title)}</h1>
  <p class="alter-reading lp-lead">${inline(lesson.why)}</p>
  <p class="alter-meta">${lesson.steps.length} steps · ${lesson.quiz.length} questions · a hands-on lab</p>
</div>
<section class="alter-card lp-item" aria-labelledby="objectives-h">
  <span class="alter-eyebrow" id="objectives-h">By the end of this lesson you can</span>
  <ul class="lp-list">${lesson.objectives.map((o) => `<li>${inline(o)}</li>`).join('')}</ul>
</section>
${lesson.steps.map((s, i) => renderStep(s, i, lesson.steps.length)).join('\n')}
<section class="alter-card lp-item" aria-labelledby="summary-h">
  <span class="alter-eyebrow">Key points</span>
  <h3 class="lp-h3" id="summary-h">What to keep</h3>
  <ul class="lp-list">${lesson.summary.map((s) => `<li>${inline(s)}</li>`).join('')}</ul>
</section>
<h2 class="lp-h2">Check yourself</h2>
<p class="alter-meta lp-section-meta">Write your answer, how you got there, and how sure you are. The answer appears only after you commit.</p>
${lesson.quiz.map((q, i) => renderItem(q, i, lesson.quiz.length)).join('\n')}
<h2 class="lp-h2">Try it</h2>
<section class="alter-card lp-item" aria-labelledby="lab-h">
  <span class="alter-eyebrow">Lab</span>
  <h3 class="lp-h3" id="lab-h">${inline(lesson.lab.title)}</h3>
  <ol class="lp-list lp-steps">${lesson.lab.steps.map((s) => `<li>${inline(s)}</li>`).join('')}</ol>
  <div class="alter-note alter-note--info"><span class="alter-note__label">Done when</span>${inline(lesson.lab.done)}</div>
</section>
${timeSection(file, course)}
${preview ? previewSection() : `<section class="alter-card lp-item" aria-labelledby="export-h">
  <span class="alter-eyebrow">Evidence</span>
  <h3 class="lp-h3" id="export-h">Record your answers</h3>
  <p class="alter-meta">Export your graded answers, then record them in the course.</p>
  <div class="lp-actions">
    <button type="button" class="alter-btn alter-btn--secondary" id="export" disabled>Export evidence</button>
  </div>
  <div class="alter-note alter-note--info lp-field-note" id="export-note" hidden>
    <span class="alter-note__label">Saved</span>Downloaded ${file}.evidence.jsonl and copied it. From the repository root, run:
    <code class="lp-command">node scripts/append-evidence.mjs courses/${course} ${file}.evidence.jsonl</code>
  </div>
  <pre class="lp-export-text" id="export-text" hidden></pre>
</section>`}
</main>
<script type="application/json" id="answers">${scriptJson(answers)}</script>
<script>${pageScript(lesson, preview)}</script>
</body>
</html>
`;
}
