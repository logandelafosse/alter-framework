import { useState } from 'react';
import { Button, Card, StateNote } from '@alter/shared';

const QUESTIONS = [
  {
    q: 'Why does recall strengthen memory more than re-reading?',
    a: 'Retrieval requires effortful reconstruction, which strengthens the memory trace; re-reading feels fluent but encodes shallowly. This is the testing effect (Roediger & Karpicke, 2006).',
  },
  {
    q: 'What is the difference between latency and throughput?',
    a: 'Latency is the time to complete one operation; throughput is how many operations complete per unit time. A system can have low latency and low throughput, or vice versa.',
  },
  {
    q: 'What does "defense from distraction" mean in ALTER?',
    a: 'The Librarian curates ground-truth sources and an explicit ignore list, so the learner is never flooded with noise and stays anchored to canonical material.',
  },
];

export function App() {
  const [i, setI] = useState(0);
  const [answer, setAnswer] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [assessed, setAssessed] = useState(false);

  const q = QUESTIONS[i % QUESTIONS.length];

  const next = () => {
    setAnswer('');
    setRevealed(false);
    setAssessed(false);
    setI((n) => (n + 1) % QUESTIONS.length);
  };

  return (
    <div className="alter-app">
      <div className="alter-topbar">
        <span className="alter-eyebrow">Socratic quiz · active recall</span>
        <span className="alter-meta">
          Question {(i % QUESTIONS.length) + 1} of {QUESTIONS.length}
        </span>
      </div>

      <Card>
        <h2 className="alter-title" style={{ fontSize: 'var(--fs-h3)' }}>
          {q.q}
        </h2>
        <textarea
          className="alter-input alter-input--serif"
          placeholder="Answer in your own words first"
          value={answer}
          disabled={revealed}
          onChange={(e) => setAnswer(e.target.value)}
        />

        {!revealed && (
          <Button onClick={() => setRevealed(true)} disabled={!answer.trim()}>
            Reveal
          </Button>
        )}

        {revealed && (
          <div className="alter-stack" style={{ marginTop: 'var(--s-4)' }}>
            <StateNote variant="correct" label="Model answer">
              {q.a}
            </StateNote>
            {!assessed ? (
              <div className="alter-row">
                <Button variant="secondary" onClick={() => setAssessed(true)}>
                  Missed it
                </Button>
                <Button variant="secondary" onClick={() => setAssessed(true)}>
                  Partly
                </Button>
                <Button onClick={() => setAssessed(true)}>Got it</Button>
              </div>
            ) : (
              <Button onClick={next}>Next question</Button>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
