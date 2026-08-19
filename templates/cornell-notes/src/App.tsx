import { useState } from 'react';
import { Button, Card, createStore, localStorageBackend } from '@alter/shared';

const store = createStore('alter:cornell', localStorageBackend());

interface Block {
  cue: string;
  note: string;
}

function seed(): Block[] {
  return [
    { cue: 'Why recall over re-read?', note: 'Retrieval requires effortful reconstruction and strengthens the trace.' },
    { cue: 'Latency vs throughput?', note: 'Latency is time per operation; throughput is operations per unit time.' },
  ];
}

export function App() {
  const [blocks, setBlocks] = useState<Block[]>(() => store.get<Block[]>('blocks') ?? seed());
  const [summary, setSummary] = useState<string>(() => store.get<string>('summary') ?? '');
  const [recall, setRecall] = useState(false);

  const persist = (b: Block[], s: string) => {
    setBlocks(b);
    setSummary(s);
    store.set('blocks', b);
    store.set('summary', s);
  };

  const update = (i: number, patch: Partial<Block>) => {
    const next = blocks.slice();
    next[i] = { ...next[i], ...patch };
    persist(next, summary);
  };

  const add = () => persist([...blocks, { cue: '', note: '' }], summary);

  return (
    <div className="alter-app">
      <div className="alter-topbar">
        <span className="alter-eyebrow">Cornell notes</span>
        <Button variant="secondary" onClick={() => setRecall((r) => !r)}>
          {recall ? 'Show notes' : 'Recall mode'}
        </Button>
      </div>

      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(140px, 0.42fr) minmax(0, 1fr)' }}>
          <div style={{ background: 'var(--sunken)', padding: 'var(--s-4)' }}>
            <span className="alter-eyebrow">Cues</span>
            {blocks.map((b, i) => (
              <input
                key={i}
                className="alter-input"
                style={{ marginTop: 'var(--s-3)' }}
                placeholder="Cue / question"
                value={b.cue}
                onChange={(e) => update(i, { cue: e.target.value })}
              />
            ))}
          </div>
          <div style={{ padding: 'var(--s-4)', borderLeft: '1px solid var(--line-2)' }}>
            <span className="alter-eyebrow">Notes</span>
            {blocks.map((b, i) => (
              <textarea
                key={i}
                className="alter-input alter-input--serif"
                style={{ marginTop: 'var(--s-3)', opacity: recall ? 0 : 1 }}
                placeholder="Detail, evidence, examples"
                value={b.note}
                readOnly={recall}
                onChange={(e) => update(i, { note: e.target.value })}
              />
            ))}
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--line-2)', background: 'var(--elevated)', padding: 'var(--s-4)' }}>
          <span className="alter-eyebrow">Summary — in your own words</span>
          <textarea
            className="alter-input alter-input--serif"
            style={{ marginTop: 'var(--s-3)', marginBottom: 0 }}
            placeholder="Summarize the whole page in 2–3 sentences."
            value={summary}
            onChange={(e) => persist(blocks, e.target.value)}
          />
        </div>
      </Card>

      <div className="alter-row" style={{ marginTop: 'var(--s-4)' }}>
        <Button variant="secondary" onClick={add}>
          Add block
        </Button>
      </div>
    </div>
  );
}
