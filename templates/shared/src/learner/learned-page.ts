import type { Status } from './types.ts';
import type { CombinedGraph, CombinedNode } from './combine.ts';
import { depthLayout } from './layout.ts';
import { MODE_SCRIPT, MODE_TOGGLE_SCRIPT, PAGE_CSP, escapeHtml, offlineTokens, scriptJson, type PageStyles } from './page.ts';

// The learned map: every course's graph in one page, each idea shown by what the learner
// has shown they can do with it. Rendered by scripts/learned.mjs from combineGraphs().

// Highest first: the list reads from what is most learned down.
export const STATUS_ORDER: Status[] = ['automatic', 'transferred', 'recalled', 'taught'];

// Status is shown by word, shape and color together; mastery tokens rise in saturation.
export const STATUS_LOOK: Record<Status, { word: string; meaning: string; color: string }> = {
  taught: { word: 'taught', meaning: 'In the graph. No successful recall yet.', color: 'var(--mastery-new)' },
  recalled: { word: 'recalled', meaning: 'Recalled when the question looked like the lesson.', color: 'var(--mastery-learning)' },
  transferred: { word: 'transferred', meaning: 'Recalled from a new case or context.', color: 'var(--mastery-review)' },
  automatic: { word: 'automatic', meaning: 'Recalled under a constraint, or combined with other ideas, on two separate days.', color: 'var(--mastery-mastered)' },
};

export function shapeSvg(status: Status, size = 16): string {
  const c = STATUS_LOOK[status].color;
  const s = size;
  const inner =
    status === 'taught'
      ? `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2 - 2}" fill="none" stroke="${c}" stroke-width="2"/>`
      : status === 'recalled'
        ? `<rect x="2" y="2" width="${s - 4}" height="${s - 4}" fill="${c}"/>`
        : status === 'transferred'
          ? `<polygon points="${s / 2},1 ${s - 1},${s / 2} ${s / 2},${s - 1} 1,${s / 2}" fill="${c}"/>`
          : `<polygon points="${s / 2},1 ${s - 1},${s - 2} 1,${s - 2}" fill="${c}"/>`;
  return `<svg class="lm-shape" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" aria-hidden="true">${inner}</svg>`;
}

// "ice-open-lattice" -> "Ice open lattice": short enough for a map label.
export function nodeLabel(id: string): string {
  const words = id.split('-').join(' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

const NODE_W = 200;
const NODE_H = 52;
const COL_GAP = 56;
const ROW_H = 96;
const PAD = 24;

export interface Placed {
  id: string;
  left: number;
  top: number;
}

export interface MapLayout {
  width: number;
  height: number;
  placed: Placed[];
  columns: { course: string; left: number; width: number }[];
}

export const MAX_PER_ROW = 3;

/**
 * One column per course; inside it, premises sit below the conclusions they lead to.
 * A depth level wider than MAX_PER_ROW wraps onto more rows, and depth levels line up
 * across courses, so "higher on the page" means the same thing everywhere.
 */
export function layoutMap(graph: CombinedGraph): MapLayout {
  const perCourse = graph.courses.map((course) => {
    const nodes = graph.nodes.filter((n) => n.course === course);
    const local = new Set(nodes.map((n) => n.node));
    const links = graph.links
      .filter((l) => l.to.startsWith(`${course}:`))
      .map((l) => ({
        from: l.from.filter((f) => f.startsWith(`${course}:`) && local.has(f.slice(course.length + 1))).map((f) => f.slice(course.length + 1)),
        to: l.to.slice(course.length + 1),
      }));
    const placed = depthLayout(nodes.map((n) => ({ id: n.node })), links);
    const widest = Math.max(1, ...placed.map((p) => p.x + 1));
    return { course, placed, columns: Math.min(MAX_PER_ROW, widest) };
  });
  const maxDepth = Math.max(0, ...perCourse.flatMap((c) => c.placed.map((p) => p.depth)));

  // Rows each depth level needs: the most any course needs at that depth.
  const rowsAt = Array.from({ length: maxDepth + 1 }, (_, d) =>
    Math.max(1, ...perCourse.map((c) => Math.ceil(c.placed.filter((p) => p.depth === d).length / c.columns))),
  );
  // Deepest conclusions first, from the top.
  const topOf: number[] = [];
  let y = PAD + 28;
  for (let d = maxDepth; d >= 0; d--) {
    topOf[d] = y;
    y += rowsAt[d] * ROW_H;
  }

  const placed: Placed[] = [];
  const columns: MapLayout['columns'] = [];
  let left = PAD;
  for (const c of perCourse) {
    const width = c.columns * NODE_W + (c.columns - 1) * 16;
    columns.push({ course: c.course, left, width });
    for (const p of c.placed) {
      const row = Math.floor(p.x / c.columns);
      const col = p.x % c.columns;
      placed.push({ id: `${c.course}:${p.id}`, left: left + col * (NODE_W + 16), top: topOf[p.depth] + row * ROW_H });
    }
    left += width + COL_GAP;
  }
  return { width: left - COL_GAP + PAD, height: y - ROW_H + NODE_H + PAD, placed, columns };
}

function edges(graph: CombinedGraph, layout: MapLayout): string {
  const at = new Map(layout.placed.map((p) => [p.id, p]));
  const lines: string[] = [];
  for (const link of graph.links) {
    const to = at.get(link.to);
    if (!to) continue;
    for (const from of link.from) {
      const f = at.get(from);
      if (!f) continue;
      const x1 = f.left + NODE_W / 2;
      const y1 = f.top;
      const x2 = to.left + NODE_W / 2;
      const y2 = to.top + NODE_H;
      const cross = link.crossCourse ? ' lm-edge--cross' : '';
      lines.push(`<path class="lm-edge${cross}" d="M${x1},${y1} C${x1},${(y1 + y2) / 2} ${x2},${(y1 + y2) / 2} ${x2},${y2}"/>`);
    }
  }
  return lines.join('');
}

function nodeButton(n: CombinedNode, p: Placed): string {
  const look = STATUS_LOOK[n.status];
  return `<button type="button" class="lm-node lm-node--${n.status}" style="left:${p.left}px;top:${p.top}px" data-node="${escapeHtml(n.id)}" title="${escapeHtml(n.statement)}" aria-label="${escapeHtml(`${nodeLabel(n.node)}, ${n.course}, ${look.word}`)}">
  ${shapeSvg(n.status)}<span class="lm-node__text"><span class="lm-node__label">${escapeHtml(nodeLabel(n.node))}</span><span class="lm-node__status">${look.word}</span></span>
</button>`;
}

function courseList(graph: CombinedGraph, course: string): string {
  const nodes = graph.nodes.filter((n) => n.course === course);
  const items = STATUS_ORDER.flatMap((s) =>
    nodes
      .filter((n) => n.status === s)
      .map(
        (n) => `<li><button type="button" class="lm-item" data-node="${escapeHtml(n.id)}">${shapeSvg(n.status, 14)}<span class="lm-item__status">${STATUS_LOOK[n.status].word}</span><span class="lm-item__text">${escapeHtml(n.statement)}</span></button></li>`,
      ),
  );
  const learned = nodes.filter((n) => n.status !== 'taught').length;
  return `<section class="alter-card lm-course" aria-labelledby="course-${escapeHtml(course)}">
  <span class="alter-eyebrow">Course</span>
  <h3 class="lm-h3" id="course-${escapeHtml(course)}">${escapeHtml(course)}</h3>
  <p class="alter-meta">${learned} of ${nodes.length} ideas recalled or better</p>
  <ul class="lm-list">${items.join('')}</ul>
</section>`;
}

const PAGE_CSS = `
.lm-topbar { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; gap: var(--s-4); height: var(--header-h); padding: 0 var(--s-5); background: var(--surface); border-bottom: 1px solid var(--line-1); }
.lm-wordmark { font: 800 var(--fs-h4)/1 var(--font-sans); letter-spacing: var(--ls-display); color: var(--fg-1); }
.lm-topbar .alter-meta { flex: 1; }
.lm-main { max-width: var(--max-app); margin: 0 auto; padding: var(--s-8) var(--s-5) var(--s-9); }
.lm-lead { font: 400 var(--read-fs)/var(--lh-reading) var(--font-serif); color: var(--fg-2); max-width: var(--max-read); margin: var(--s-3) 0 var(--s-6); }
.lm-h2 { font: 600 var(--fs-h2)/var(--lh-snug) var(--font-serif); margin: var(--s-9) 0 var(--s-2); }
.lm-h3 { font: 600 var(--fs-h3)/var(--lh-snug) var(--font-serif); margin: var(--s-2) 0 var(--s-2); }
.lm-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: var(--s-4); }
.lm-stat .lm-stat__n { display: block; font: 800 var(--fs-h2)/1.1 var(--font-sans); margin: var(--s-2) 0; }
.lm-stat .lm-stat__word { display: inline-flex; align-items: center; gap: var(--s-2); font: 600 var(--fs-body)/1.2 var(--font-sans); }
.lm-stat p { margin: var(--s-2) 0 0; }
.lm-scroll { overflow: auto; border: 1px solid var(--line-1); border-radius: var(--r-lg); background: var(--sunken); margin-top: var(--s-5); max-height: 80vh; }
.lm-map { position: relative; }
.lm-edges { position: absolute; inset: 0; pointer-events: none; }
.lm-edge { fill: none; stroke: var(--line-2); stroke-width: 1.5; }
.lm-edge--cross { stroke: var(--line-accent); stroke-width: 2; stroke-dasharray: 6 5; }
.lm-column-label { position: absolute; top: 12px; font: 600 var(--fs-micro)/1.25 var(--font-sans); letter-spacing: var(--ls-eyebrow); text-transform: uppercase; color: var(--fg-3); }
.lm-node { position: absolute; width: ${NODE_W}px; height: ${NODE_H}px; display: flex; align-items: center; gap: var(--s-2); padding: 0 var(--s-3); background: var(--surface); color: var(--fg-1); border: 1px solid var(--line-2); border-radius: var(--r-md); cursor: pointer; text-align: left; }
.lm-node:hover { border-color: var(--line-accent); }
.lm-node[aria-pressed="true"] { border-color: var(--accent); box-shadow: var(--glow); }
.lm-node--taught { border-style: dashed; }
.lm-node__text { display: flex; flex-direction: column; min-width: 0; }
.lm-node__label { font: 500 var(--fs-small)/1.3 var(--font-sans); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.lm-node__status, .lm-item__status { font: 400 var(--fs-micro)/1.3 var(--font-sans); color: var(--fg-3); }
.lm-shape { flex: none; }
.lm-legend { display: flex; flex-wrap: wrap; gap: var(--s-5); margin-top: var(--s-3); }
.lm-legend span { display: inline-flex; align-items: center; gap: var(--s-2); }
.lm-detail { margin-top: var(--s-5); }
.lm-detail .alter-reading { margin: var(--s-2) 0 var(--s-4); }
.lm-table { width: 100%; border-collapse: collapse; font: 400 var(--fs-small)/1.5 var(--font-sans); }
.lm-table th { text-align: left; font-weight: 600; color: var(--fg-3); border-bottom: 1px solid var(--line-2); padding: var(--s-2); }
.lm-table td { border-bottom: 1px solid var(--line-1); padding: var(--s-2); }
.lm-links { display: flex; flex-wrap: wrap; gap: var(--s-2); margin: var(--s-2) 0 var(--s-4); }
.lm-courses { display: grid; grid-template-columns: repeat(auto-fill, minmax(340px, 1fr)); gap: var(--s-5); margin-top: var(--s-5); }
.lm-list { list-style: none; margin: var(--s-4) 0 0; padding: 0; }
.lm-list li + li { margin-top: var(--s-2); }
.lm-item { display: grid; grid-template-columns: 16px 88px 1fr; align-items: start; gap: var(--s-2); width: 100%; padding: var(--s-2); background: transparent; color: var(--fg-1); border: 1px solid transparent; border-radius: var(--r-sm); cursor: pointer; text-align: left; }
.lm-item:hover { border-color: var(--line-accent); }
.lm-item .lm-shape { margin-top: 3px; }
.lm-item__text { font: 400 var(--fs-body)/1.5 var(--font-serif); }
@media (max-width: 720px) {
  .lm-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .lm-main { padding: var(--s-6) var(--s-4) var(--s-8); }
}
`;

// Runs in the page: selecting an idea (map node or list item) shows its detail and evidence.
const PAGE_SCRIPT = `(function () {
var data = JSON.parse(document.getElementById('data').textContent);
var byId = {}; data.nodes.forEach(function (n) { byId[n.id] = n; });
var looks = data.looks;
var detail = document.getElementById('detail');
function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
function label(id) { var w = id.split(':').pop().split('-').join(' '); return w.charAt(0).toUpperCase() + w.slice(1); }
function jump(id) { var b = el('button', 'alter-btn alter-btn--secondary', label(id) + (byId[id] ? '' : ' (not recorded)')); b.type = 'button'; b.disabled = !byId[id]; b.addEventListener('click', function () { select(id, true); }); return b; }
function select(id, focusMap) {
  var n = byId[id]; if (!n) return;
  document.querySelectorAll('.lm-node').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-node') === id)); });
  detail.innerHTML = '';
  detail.hidden = false;
  detail.append(el('span', 'alter-eyebrow', n.course + ' · ' + looks[n.status].word));
  detail.append(el('h3', 'lm-h3', label(n.id)));
  detail.append(el('p', 'alter-reading', n.statement));
  detail.append(el('p', 'alter-meta', looks[n.status].meaning));
  var premises = data.links.filter(function (l) { return l.to === id; }).reduce(function (a, l) { return a.concat(l.from); }, []);
  var leads = data.links.filter(function (l) { return l.from.indexOf(id) !== -1; }).map(function (l) { return l.to; });
  if (premises.length) { detail.append(el('span', 'alter-eyebrow', 'Rests on')); var p = el('div', 'lm-links'); premises.forEach(function (x) { p.append(jump(x)); }); detail.append(p); }
  if (leads.length) { detail.append(el('span', 'alter-eyebrow', 'Leads to')); var q = el('div', 'lm-links'); leads.forEach(function (x) { q.append(jump(x)); }); detail.append(q); }
  detail.append(el('span', 'alter-eyebrow', 'Evidence'));
  if (!n.evidence.length) { detail.append(el('p', 'alter-meta', 'No answers recorded for this idea yet.')); }
  else {
    var t = el('table', 'lm-table'); var head = el('tr');
    ['Date', 'Outcome', 'Cue', 'Combined', 'Confidence', 'Hints', 'From'].forEach(function (h) { head.append(el('th', '', h)); });
    t.append(head);
    n.evidence.forEach(function (e) { var r = el('tr'); [e.date, e.outcome, e.cue, String(e.combined), e.confidence === null ? '—' : String(e.confidence), String(e.hints), e.source.ref].forEach(function (v) { r.append(el('td', '', v)); }); t.append(r); });
    detail.append(t);
  }
  if (focusMap) { var b = document.querySelector('.lm-node[data-node="' + id.replace(/"/g, '') + '"]'); if (b) { b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); b.focus({ preventScroll: true }); } }
}
document.addEventListener('click', function (ev) {
  var t = ev.target.closest && ev.target.closest('[data-node]');
  if (t) select(t.getAttribute('data-node'), !t.classList.contains('lm-node'));
});
})();`;

export function renderLearned(graph: CombinedGraph, styles: PageStyles, generated: string): string {
  const layout = layoutMap(graph);
  const at = new Map(layout.placed.map((p) => [p.id, p]));
  const total = graph.nodes.length;
  const learned = total - graph.counts.taught;
  const looks = Object.fromEntries(STATUS_ORDER.map((s) => [s, { word: STATUS_LOOK[s].word, meaning: STATUS_LOOK[s].meaning }]));
  const data = { nodes: graph.nodes, links: graph.links, looks };

  const empty = total === 0;
  const summary = empty
    ? `<h1 class="alter-title">Nothing recorded yet</h1>
<p class="lm-lead">A course gets a graph after the Registrar records its first session. Run this again after that.</p>`
    : `<h1 class="alter-title">${learned} of ${total} ideas learned</h1>
<p class="lm-lead">Across ${graph.courses.length} ${graph.courses.length === 1 ? 'course' : 'courses'}. An idea counts as learned once you have recalled it successfully at least once. Each one climbs from taught to automatic as you use it in harder ways.</p>
<div class="lm-stats">${STATUS_ORDER.map(
        (s) => `<div class="alter-card lm-stat"><span class="lm-stat__word">${shapeSvg(s)}${STATUS_LOOK[s].word}</span><span class="lm-stat__n">${graph.counts[s]}</span><p class="alter-meta">${STATUS_LOOK[s].meaning}</p></div>`,
      ).join('')}</div>`;

  const map = empty
    ? ''
    : `<h2 class="lm-h2">The map</h2>
<p class="alter-meta">Each column is a course. Premises sit below the ideas they lead to. Dashed gold lines connect ideas across courses. Select an idea to see its evidence.</p>
<div class="lm-legend alter-meta">${STATUS_ORDER.map((s) => `<span>${shapeSvg(s)}${STATUS_LOOK[s].word}</span>`).join('')}</div>
<div class="lm-scroll"><div class="lm-map" style="width:${layout.width}px;height:${layout.height}px">
  <svg class="lm-edges" width="${layout.width}" height="${layout.height}" aria-hidden="true">${edges(graph, layout)}</svg>
  ${layout.columns.map((c) => `<span class="lm-column-label" style="left:${c.left}px">${escapeHtml(c.course)}</span>`).join('')}
  ${graph.nodes.map((n) => nodeButton(n, at.get(n.id)!)).join('\n  ')}
</div></div>
<section class="alter-card lm-detail" id="detail" aria-live="polite" hidden></section>
${graph.missing.length ? `<div class="alter-note alter-note--info lm-detail"><span class="alter-note__label">Not recorded</span>Links point at ${graph.missing.length} ${graph.missing.length === 1 ? 'idea' : 'ideas'} no course has recorded: ${graph.missing.map(escapeHtml).join(', ')}.</div>` : ''}
<h2 class="lm-h2">By course</h2>
<div class="lm-courses">${graph.courses.map((c) => courseList(graph, c)).join('\n')}</div>`;

  return `<!doctype html>
<html lang="en" data-mode="dark" data-density="balanced">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="${PAGE_CSP}">
<title>What you have learned · ALTER</title>
<script>${MODE_SCRIPT}</script>
<style>${offlineTokens(styles.tokens)}
${styles.components}
${PAGE_CSS}</style>
</head>
<body>
<header class="lm-topbar">
  <span class="lm-wordmark">ALTER</span>
  <span class="alter-meta">What you have learned · generated ${escapeHtml(generated)}</span>
  <button type="button" class="alter-btn alter-btn--ghost" id="mode">Light mode</button>
</header>
<main class="lm-main">
<span class="alter-eyebrow">Learned map</span>
${summary}
${map}
</main>
<script type="application/json" id="data">${scriptJson(data)}</script>
<script>${MODE_TOGGLE_SCRIPT}</script>
<script>${PAGE_SCRIPT}</script>
</body>
</html>
`;
}
