import { useMemo, useState } from 'react';
import { Card, StateNote } from '@alter/shared';
import { parseEvidenceFile } from '../../shared/src/learner/evidence.ts';
import { parseGraph } from '../../shared/src/learner/graph.ts';
import { depthLayout } from '../../shared/src/learner/layout.ts';
import { status } from '../../shared/src/learner/status.ts';
import type { Evidence, Graph, Status } from '../../shared/src/learner/types.ts';
import { FIXTURES, type LoadedCourse } from './courses';
import './app.css';

const STATUS_WORD: Record<Status, string> = {
  taught: 'taught',
  recalled: 'recalled',
  transferred: 'transferred',
  automatic: 'automatic',
};

function Shape({ level }: { level: Status }) {
  const common = { fill: 'var(--accent)', 'aria-hidden': true };
  if (level === 'recalled') return <rect x="4" y="4" width="12" height="12" {...common} />;
  if (level === 'transferred') return <polygon points="10,2 18,10 10,18 2,10" {...common} />;
  if (level === 'automatic') return <polygon points="10,2 18,18 2,18" {...common} />;
  return <circle cx="10" cy="10" r="6" {...common} />;
}

function excerpts(graph: Graph, id: string): { session: string; message: string }[] {
  const node = graph.nodes.find((n) => n.id === id);
  return node?.sources ?? [];
}

export function App() {
  const [courses, setCourses] = useState<LoadedCourse[]>(FIXTURES);
  const [slug, setSlug] = useState(FIXTURES[0].slug);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [evidenceError, setEvidenceError] = useState<string | null>(null);
  const [selected, setSelected] = useState(FIXTURES[0].graph.nodes[0]?.id ?? '');
  const [layoutOn, setLayoutOn] = useState(true);

  const course = courses.find((c) => c.slug === slug) ?? courses[0];
  const graph = course.graph;
  const placed = useMemo(() => depthLayout(graph.nodes, graph.links), [graph]);
  const byId = new Map(placed.map((node) => [node.id, node]));
  const ids = placed.map((node) => node.id);

  const position = (id: string) => {
    const node = byId.get(id);
    if (!node) return { left: 16, top: 16 };
    const col = layoutOn ? node.x : ids.indexOf(id) % 3;
    const row = layoutOn ? -node.y : Math.floor(ids.indexOf(id) / 3);
    return { left: 24 + col * 220, top: 24 + row * 88 };
  };

  const cross = graph.links.flatMap((link) => link.from.filter((from) => !byId.has(from)).map((from) => ({ from, to: link.to })));

  const onKey = (event: React.KeyboardEvent, id: string) => {
    const index = ids.indexOf(id);
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      setSelected(ids[(index + 1) % ids.length]);
    }
    if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      setSelected(ids[(index - 1 + ids.length) % ids.length]);
    }
  };

  const loadGraph = async (file: File) => {
    const parsed = parseGraph(JSON.parse(await file.text()));
    if (!parsed.ok) {
      setEvidenceError(parsed.errors.join('; '));
      return;
    }
    const next = { slug: file.name.replace(/\.json$/, ''), graph: parsed.value };
    setCourses((list) => [...list.filter((c) => c.slug !== next.slug), next]);
    setSlug(next.slug);
    setEvidence([]);
    setSelected(parsed.value.nodes[0]?.id ?? '');
    setEvidenceError(null);
  };

  const loadEvidence = async (file: File) => {
    const parsed = parseEvidenceFile(await file.text(), graph);
    if (!parsed.ok) {
      setEvidenceError(parsed.errors.join('; '));
      return;
    }
    setEvidence(parsed.value);
    setEvidenceError(null);
  };

  const selectedNode = graph.nodes.find((node) => node.id === selected);
  const history = evidence.filter((line) => line.node === selected);

  return (
    <div className="alter-app">
      <div className="alter-topbar">
        <span className="alter-eyebrow">Knowledge graph</span>
        <label className="alter-meta">
          Course{' '}
          <select className="alter-input" value={slug} onChange={(e) => setSlug(e.target.value)}>
            {courses.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.slug}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="alter-row" style={{ flexWrap: 'wrap' }}>
        <button type="button" className="alter-btn alter-btn--secondary" onClick={() => setLayoutOn((v) => !v)}>
          {layoutOn ? 'Depth layout' : 'List layout'}
        </button>
        <label className="alter-btn alter-btn--secondary">
          Load graph.json
          <input className="alter-meta" type="file" accept="application/json,.json" onChange={(e) => e.target.files?.[0] && loadGraph(e.target.files[0])} />
        </label>
        <label className="alter-btn alter-btn--secondary">
          Load evidence.jsonl
          <input className="alter-meta" type="file" accept=".jsonl,application/json" onChange={(e) => e.target.files?.[0] && loadEvidence(e.target.files[0])} />
        </label>
      </div>

      {evidenceError && (
        <StateNote variant="incorrect" label="Could not load">
          {evidenceError}
        </StateNote>
      )}

      <div className="kg-stage" style={{ height: 24 + (layoutOn ? Math.max(...placed.map((n) => -n.y), 0) + 1 : Math.ceil(ids.length / 3)) * 88 }}>
        <svg className="kg-links" aria-hidden>
          {graph.links.map((link) =>
            link.from.map((from) => {
              const start = position(byId.has(from) ? from : link.to);
              const end = position(link.to);
              const x1 = byId.has(from) ? start.left + 80 : 8;
              const y1 = byId.has(from) ? start.top + 20 : end.top + 20;
              return <line key={`${from}->${link.to}`} x1={x1} y1={y1} x2={end.left + 80} y2={end.top + 20} />;
            }),
          )}
        </svg>
        {placed.map((node) => {
          const level = status(node.id, evidence);
          const pos = position(node.id);
          return (
            <button
              key={node.id}
              type="button"
              className={`kg-node ${selected === node.id ? 'kg-node--on' : ''}`}
              style={{ left: pos.left, top: pos.top }}
              aria-pressed={selected === node.id}
              onClick={() => setSelected(node.id)}
              onKeyDown={(event) => onKey(event, node.id)}
            >
              <svg width="20" height="20" viewBox="0 0 20 20">
                <Shape level={level} />
              </svg>
              <span>
                {node.id}
                <span className="alter-meta"> {STATUS_WORD[level]}</span>
              </span>
            </button>
          );
        })}
        {cross.map(({ from }) => (
          <span key={from} className="alter-meta" style={{ position: 'absolute', left: 8, bottom: 8 }}>
            {from}
          </span>
        ))}
      </div>

      {selectedNode && (
        <Card>
          <span className="alter-eyebrow">{selectedNode.kind}</span>
          <h1 className="alter-title">{selectedNode.statement}</h1>
          <p className="alter-meta">
            {STATUS_WORD[status(selectedNode.id, evidence)]} · {selectedNode.sources.length} source
            {selectedNode.sources.length === 1 ? '' : 's'}
          </p>
          <ul className="alter-meta">
            {excerpts(graph, selectedNode.id).map((source) => (
              <li key={`${source.session}:${source.message}`}>
                {source.session} · {source.message}
              </li>
            ))}
          </ul>
          <span className="alter-eyebrow">Evidence</span>
          {history.length === 0 ? (
            <p className="alter-meta">No evidence loaded for this node.</p>
          ) : (
            <ul className="alter-meta">
              {history.map((line, i) => (
                <li key={`${line.date}-${i}`}>
                  {line.date} · {line.outcome} · cue {line.cue} · confidence {line.confidence ?? '—'}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}
