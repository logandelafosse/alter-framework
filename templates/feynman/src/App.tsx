import { useState } from 'react';
import { Button, Card, Chip, StateNote } from '@alter/shared';

const JARGON = [
  'throughput',
  'latency',
  'consistency',
  'replication',
  'partition',
  'availability',
  'consensus',
  'cache',
  'shard',
];

function gradeLevel(words: number): string {
  return (3 + words / 15).toFixed(1);
}

export function App() {
  const [text, setText] = useState('');
  const [checked, setChecked] = useState(false);

  const words = text.trim() ? text.trim().split(/\s+/).length : 0;
  const jargon = JARGON.filter((j) => new RegExp(`\\b${j}\\b`, 'i').test(text));

  return (
    <div className="alter-app">
      <div className="alter-topbar">
        <span className="alter-eyebrow">Feynman technique</span>
        <span className="alter-meta">
          {words} words · grade {gradeLevel(words)} · {checked ? jargon.length : 0} jargon terms
        </span>
      </div>

      <Card>
        <textarea
          className="alter-input alter-input--serif"
          style={{ minHeight: '220px' }}
          placeholder="Explain a concept in plain language — like you're teaching a bright twelve-year-old."
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setChecked(false);
          }}
        />

        {checked && (
          <div className="alter-stack" style={{ marginTop: 'var(--s-4)' }}>
            {jargon.length === 0 ? (
              <StateNote variant="correct" label="Clear">
                No jargon terms detected. If a twelve-year-old still couldn't follow it, the gap is in your structure, not your vocabulary.
              </StateNote>
            ) : (
              <StateNote variant="incorrect" label="Jargon detected">
                These terms need a plain-language gloss before you're done.
              </StateNote>
            )}
            {jargon.length > 0 && (
              <div className="alter-row" style={{ flexWrap: 'wrap' }}>
                {jargon.map((j) => (
                  <Chip key={j} tone="danger">
                    {j}
                  </Chip>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="alter-row" style={{ marginTop: 'var(--s-4)' }}>
          <Button onClick={() => setChecked(true)} disabled={words < 10}>
            Check for gaps
          </Button>
        </div>
      </Card>
    </div>
  );
}
