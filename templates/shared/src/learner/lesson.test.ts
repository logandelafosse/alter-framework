import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEvidenceLine } from './evidence.ts';
import { parseGraph } from './graph.ts';
import { evidenceLine, groundWeek, inline, lessonNodes, libraryWeek, milestoneFor, parseLesson, renderLesson, type Lesson } from './lesson.ts';
import { lessonTimeLine } from './clock.ts';
import type { Graph } from './types.ts';

const repo = (p: string) => fileURLToPath(new URL(`../../../../${p}`, import.meta.url));
const graphResult = parseGraph(JSON.parse(readFileSync(repo('scripts/fixtures/box/valid/graph.json'), 'utf8')));
if (!graphResult.ok) throw new Error(graphResult.errors.join('\n'));
const graph: Graph = graphResult.value;
const fixture = () => JSON.parse(readFileSync(repo('scripts/fixtures/box/valid/lessons/week-01.json'), 'utf8'));
const tokens = readFileSync(repo('templates/shared/src/styles/tokens.css'), 'utf8');
const styles = { tokens, components: readFileSync(repo('templates/shared/src/components.css'), 'utf8') };

function lesson(): Lesson {
  const r = parseLesson(fixture(), graph);
  if (!r.ok) throw new Error(r.errors.join('\n'));
  return r.value;
}
function errorsOf(input: unknown): string {
  const r = parseLesson(input, graph);
  if (r.ok) throw new Error('expected the lesson to be rejected');
  return r.errors.join('\n');
}

describe('parseLesson', () => {
  it('accepts the fixture lesson against its graph', () => {
    expect(lesson().quiz).toHaveLength(3);
  });

  it('rejects a node that is not in the graph yet', () => {
    const x = fixture();
    x.quiz[0].nodes = ['ghost'];
    expect(errorsOf(x)).toContain('unknown node "ghost"');
  });

  it('rejects a step whose node no quiz item tests', () => {
    const x = fixture();
    x.quiz = x.quiz.map((q: { nodes: string[] }) => ({ ...q, nodes: ['hash-ring'] }));
    expect(errorsOf(x)).toContain('no item tests step node "node-owns-arc"');
  });

  it('rejects fewer than three quiz items and duplicate ids', () => {
    const x = fixture();
    x.quiz = [x.quiz[0], { ...x.quiz[1], id: 'q1' }];
    const errors = errorsOf(x);
    expect(errors).toContain('at least 3 items');
    expect(errors).toContain('duplicate id "q1"');
  });

  it('requires at least two questions on a case the lesson did not show', () => {
    const x = fixture();
    x.quiz = x.quiz.map((q: { cue: string }) => ({ ...q, cue: 'familiar' }));
    expect(errorsOf(x)).toContain('0 item(s) with cue "new"; at least 2');
  });

  it('rejects a step longer than the word cap, counted across its paragraphs', () => {
    const x = fixture();
    x.steps[0].paragraphs = ['word '.repeat(120), 'word '.repeat(101)];
    expect(errorsOf(x)).toContain('221 words');
  });

  it('requires the lesson frame: why, objectives, summary and a lab', () => {
    const x = fixture();
    x.objectives = ['only one'];
    x.summary = [];
    x.lab.steps = ['one step'];
    const errors = errorsOf(x);
    expect(errors).toContain('objectives: expected 2 to 5 items');
    expect(errors).toContain('summary: expected 3 to 7 items');
    expect(errors).toContain('lab.steps: expected 2 to 8 items');
    const y = fixture();
    delete y.why;
    expect(errorsOf(y)).toContain('why: missing');
  });

  it('checks a worked example when a step has one', () => {
    const x = fixture();
    x.steps[0].example = { title: 'x', code: '' , explain: 'y' };
    expect(errorsOf(x)).toContain('steps[0].example.code: expected a non-empty string');
  });

  it('rejects figures that can run code, load content or skip the tokens', () => {
    const svg = (inner: string) => `<svg role="img" aria-label="x" viewBox="0 0 10 10">${inner}</svg>`;
    const cases: [string, string][] = [
      [svg('<script>alert(1)</script>'), '<script>'],
      [svg('<rect onclick="x()"/>'), 'event handler'],
      [svg('<image href="https://example.com/a.png"/>'), 'embed or load'],
      [svg('<rect fill="#ff0000"/>'), 'raw hex color'],
      [svg('<rect fill="rgb(1,2,3)"/>'), 'raw color function'],
      ['<svg viewBox="0 0 10 10"></svg>', 'role="img" and an aria-label'],
      ['<div></div>', 'one inline <svg>'],
    ];
    for (const [figure, message] of cases) {
      const x = fixture();
      x.steps[0].figure = figure;
      expect(errorsOf(x), figure).toContain(message);
    }
  });
});

describe('renderLesson', () => {
  const html = renderLesson(lesson(), styles);
  const withoutAnswers = html.replace(/<script type="application\/json" id="answers">[\s\S]*?<\/script>/, '');

  it('keeps answers and explanations out of the rendered markup until commit', () => {
    for (const q of lesson().quiz) {
      expect(withoutAnswers).not.toContain(q.answer);
      expect(withoutAnswers).not.toContain(q.why);
      expect(html).toContain(JSON.stringify(q.answer).slice(1, -1));
    }
  });

  it('escapes learner-facing text and cannot close the answers block early', () => {
    const x = lesson();
    x.quiz[0].prompt = '<b>bold</b>';
    x.quiz[0].answer = '</script><script>alert(1)</script>';
    const out = renderLesson(x, styles);
    expect(out).toContain('&lt;b&gt;bold&lt;/b&gt;');
    expect(out).not.toContain('</script><script>alert(1)');
  });

  it('is self-contained: no network loads, fonts import dropped, CSP set', () => {
    expect(tokens).toContain('@import url(');
    expect(html).not.toMatch(/@import url\(/);
    expect(html).not.toMatch(/(src|href)="https?:/);
    expect(html).toContain('Content-Security-Policy');
  });

  it('asks for answer, thinking and confidence on every item, and names the import command', () => {
    expect(html.match(/data-field="answer"/g)).toHaveLength(3);
    expect(html.match(/data-field="thinking"/g)).toHaveLength(3);
    expect(html.match(/data-field="confidence"/g)).toHaveLength(3);
    expect(html).toContain('node scripts/append-evidence.mjs courses/valid week-01.evidence.jsonl');
  });

  it('reads as a lesson: why, objectives, every step text visible, key points and a lab', () => {
    const l = lesson();
    expect(withoutAnswers).toContain('By the end of this lesson you can');
    for (const s of l.steps) for (const para of s.paragraphs) expect(withoutAnswers).toContain(inline(para));
    expect(withoutAnswers).not.toMatch(/id="step-\d+-body" hidden/);
    expect(withoutAnswers).toContain('Think first');
    expect(withoutAnswers).toContain('Worked example');
    expect(withoutAnswers).toContain('Key points');
    expect(withoutAnswers).toContain(l.lab.title);
  });

  it('turns backticks into inline code and escapes everything else', () => {
    expect(inline('own `k` <b>')).toBe('own <code class="lp-code">k</code> &lt;b&gt;');
  });

  it('uses the shared design-system components, not page-local look-alikes', () => {
    expect(html).toContain('.alter-btn--primary');
    expect(html).toContain('.alter-note--correct');
    expect(html).toContain('class="alter-card lp-item"');
    expect(html).toContain('class="alter-input alter-input--serif"');
    const afterStyles = html.slice(html.indexOf('</style>'));
    expect(afterStyles).not.toMatch(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b|rgba?\(/i);
  });

  it('starts with no gold action; the page script promotes the next one', () => {
    const body = html.slice(html.indexOf('<body>'), html.indexOf('<script type="application/json"'));
    expect(body).not.toContain('alter-btn--primary');
  });

  it('inlines the same evidenceLine the tests use', () => {
    expect(html).toContain(evidenceLine.toString());
  });
});

describe('the clock', () => {
  const pageScriptOf = (page: string) => {
    const start = page.lastIndexOf('<script>') + '<script>'.length;
    return page.slice(start, page.indexOf('</script>', start));
  };

  it('inlines the same lessonTimeLine the tests use, and offers a time export', () => {
    const out = renderLesson(lesson(), styles);
    expect(out).toContain(lessonTimeLine.toString());
    expect(out).toContain('id="export-time"');
    expect(out).toContain('log-time.mjs courses/');
    expect(out).toContain('week-01.time.jsonl');
  });

  it('is on preview pages too, where answers cannot be exported', () => {
    const out = renderLesson(lesson(), styles, { preview: true });
    expect(out).toContain('id="export-time"');
    expect(out).not.toContain('id="export"');
  });

  it('names the lesson nodes once each, in step order', () => {
    const l = lesson();
    expect(lessonNodes(l)).toEqual([...new Set(l.steps.map((s) => s.node))]);
    expect(renderLesson(l, styles)).toContain(`var nodes = ${JSON.stringify(lessonNodes(l))};`);
  });

  it('produces a page script that parses, preview or not', () => {
    for (const preview of [false, true]) {
      expect(() => new Function(pageScriptOf(renderLesson(lesson(), styles, { preview })))).not.toThrow();
    }
  });
});

describe('preview builds', () => {
  it('accepts node ids that are not in a graph yet when no graph is given', () => {
    const x = fixture();
    x.steps[0].node = 'not-in-any-graph';
    x.quiz[0].nodes = ['not-in-any-graph'];
    expect(parseLesson(x, null).ok).toBe(true);
    expect(errorsOf(x)).toContain('unknown node "not-in-any-graph"');
  });

  it('still rejects ids that are not slugs', () => {
    const x = fixture();
    x.quiz[0].nodes = ['Not A Slug'];
    const r = parseLesson(x, null);
    expect(r.ok).toBe(false);
  });

  it('renders no export control, and says why', () => {
    const out = renderLesson(lesson(), styles, { preview: true });
    expect(out).not.toContain('id="export"');
    expect(out).not.toContain('append-evidence.mjs');
    expect(out).toContain('This is a preview');
    expect(out).toContain('var preview = true;');
  });
});

describe('evidenceLine', () => {
  it('builds an external evidence line that the evidence parser accepts', () => {
    const item = lesson().quiz[2];
    const line = evidenceLine('hash-ring', item, { outcome: 'partial', confidence: 60 }, 1, '2026-12-10');
    expect(line).toEqual({
      node: 'hash-ring',
      date: '2026-12-10',
      source: { kind: 'external', ref: 'lesson:week-01#q3' },
      outcome: 'partial',
      cue: 'new',
      combined: 2,
      constraint: null,
      confidence: 60,
      hints: 0,
    });
    expect(parseEvidenceLine(line).ok).toBe(true);
  });

  it('works as a standalone function, as the page runs it', () => {
    const inlined = new Function(`${evidenceLine.toString()}; return evidenceLine;`)();
    const item = { id: 'q1', nodes: ['hash-ring'], cue: 'familiar' };
    expect(inlined('hash-ring', item, { outcome: 'success', confidence: 80 }, 3, '2026-12-10')).toEqual(
      evidenceLine('hash-ring', item, { outcome: 'success', confidence: 80 }, 3, '2026-12-10'),
    );
  });
});

describe('grounding a week', () => {
  const curriculum = (milestones: string) => `---\ntopic: x\n---\n\n## Sequence\n\n1. a\n\n## Cut list\n\n- b\n\n## Milestones\n\n${milestones}\n`;
  const library = (milestone: string) => `---\ntopic: x\nmilestone: ${milestone}\n---\n\n## Sources\n`;

  it('finds the week\'s milestone line and its done-when, and not week 10 for week 1', () => {
    const md = curriculum('- Week 1 (2026-12-17) — Rows. Done when: You rewrite one read.\n- Week 10 (2027-02-18) — Later. Done when: Other.');
    expect(milestoneFor(md, 1)).toEqual({ line: '- Week 1 (2026-12-17) — Rows. Done when: You rewrite one read.', doneWhen: 'You rewrite one read.' });
    expect(milestoneFor(md, 2)).toBeNull();
  });

  it('accepts a numbered milestone list without a done-when, using the whole line', () => {
    const m = milestoneFor(curriculum('1. Week 1: Summarize the vocabulary.'), 1);
    expect(m?.doneWhen).toBe('1. Week 1: Summarize the vocabulary.');
  });

  it('reads which week library.md serves', () => {
    expect(libraryWeek(library('Week 0 (2026-12-10) — The SQL the ORM sent'))).toBe(0);
    expect(libraryWeek(library('Week 12 — plans'))).toBe(12);
    expect(libraryWeek('no frontmatter')).toBeNull();
  });

  it('is ready only when the curriculum has the week and the library serves it', () => {
    const cur = curriculum('- Week 0 (2026-12-10) — SQL. Done when: Labeled.\n- Week 1 (2026-12-17) — Rows. Done when: Rewritten.');
    expect(groundWeek(cur, library('Week 0 — SQL'), 0)).toEqual({ ok: true, doneWhen: 'Labeled.' });
    const blocked = groundWeek(cur, library('Week 0 — SQL'), 1);
    expect(blocked.ok).toBe(false);
    if (!blocked.ok) expect(blocked.reason).toContain('library.md serves week 0');
    const missing = groundWeek(cur, library('Week 5 — x'), 5);
    if (!missing.ok) expect(missing.reason).toContain('no week 5 milestone');
  });
});
