import { useCallback, useMemo, useState } from 'react';
import {
  Button,
  Card,
  GradeBar,
  StateNote,
  MasteryDot,
  schedule,
  isDue,
  newCard,
  masteryLevel,
  createStore,
  localStorageBackend,
  GRADE_LABELS,
  type Grade,
  type Flashcard,
} from '@alter/shared';

const store = createStore('alter:srs', localStorageBackend());

function seed(): Flashcard[] {
  return [
    newCard('1', 'What does ALTER stand for?', 'Advisor, Librarian, Tutor, Editor, Roommate'),
    newCard('2', 'What is the goal of spaced repetition?', 'Review just before forgetting to strengthen long-term retention'),
    newCard('3', 'What is the testing effect?', 'Recalling strengthens memory more than re-reading (Roediger & Karpicke)'),
  ];
}

function loadCards(): Flashcard[] {
  return store.get<Flashcard[]>('cards') ?? seed();
}

export function App() {
  const [cards, setCards] = useState<Flashcard[]>(loadCards);
  const [index, setIndex] = useState<number>(0);
  const [revealed, setRevealed] = useState(false);
  const [counts, setCounts] = useState<Record<Grade, number>>({ 1: 0, 2: 0, 3: 0, 4: 0 });
  const [done, setDone] = useState(false);
  const [editing, setEditing] = useState(false);
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');

  const card = cards[index];
  const dueCount = useMemo(() => cards.filter((c) => isDue(c)).length, [cards]);

  const persist = useCallback((nextCards: Flashcard[], nextIndex: number) => {
    store.set('cards', nextCards);
    setCards(nextCards);
    setIndex(nextIndex);
  }, []);

  const grade = useCallback(
    (g: Grade) => {
      if (!card) return;
      const next = cards.slice();
      next[index] = schedule(card, g);
      setCounts((c) => ({ ...c, [g]: c[g] + 1 }));
      const nextIndex = (index + 1) % next.length;
      persist(next, nextIndex);
      setRevealed(false);
      if (nextIndex === 0) setDone(true);
    },
    [card, cards, index, persist],
  );

  const addCard = () => {
    if (!front.trim() || !back.trim()) return;
    persist([...cards, newCard(String(Date.now()), front.trim(), back.trim())], index);
    setFront('');
    setBack('');
    setEditing(false);
  };

  if (done) {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return (
      <div className="alter-app">
        <span className="alter-eyebrow">Session complete</span>
        <h1 className="alter-title">Good work</h1>
        <Card>
          <p className="alter-reading">You reviewed {total} cards.</p>
          <div className="alter-gradebar" style={{ margin: 'var(--s-4) 0' }}>
            {([1, 2, 3, 4] as Grade[]).map((g) => (
              <div key={g} className="alter-gradebar__btn alter-gradebar__btn--good">
                <span>{GRADE_LABELS[g]}</span>
                <kbd>{counts[g]}</kbd>
              </div>
            ))}
          </div>
          <Button onClick={() => setDone(false)}>Continue</Button>
        </Card>
      </div>
    );
  }

  if (editing) {
    return (
      <div className="alter-app">
        <h1 className="alter-title">New card</h1>
        <Card>
          <textarea className="alter-input alter-input--serif" placeholder="Front — the prompt" value={front} onChange={(e) => setFront(e.target.value)} />
          <textarea className="alter-input alter-input--serif" placeholder="Back — the answer" value={back} onChange={(e) => setBack(e.target.value)} />
          <div className="alter-row">
            <Button onClick={addCard} disabled={!front.trim() || !back.trim()}>
              Save
            </Button>
            <Button variant="secondary" onClick={() => setEditing(false)}>
              Cancel
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  if (!card) {
    return (
      <div className="alter-app">
        <h1 className="alter-title">Deck empty</h1>
        <Button onClick={() => setEditing(true)}>Add a card</Button>
      </div>
    );
  }

  return (
    <div className="alter-app">
      <div className="alter-topbar">
        <div className="alter-stack" style={{ gap: 'var(--s-1)' }}>
          <span className="alter-eyebrow">Spaced repetition</span>
          <span className="alter-meta">
            {index + 1} of {cards.length} · {dueCount} due
          </span>
        </div>
        <div className="alter-row">
          <MasteryDot level={masteryLevel(card)} />
          <Button variant="secondary" onClick={() => setEditing(true)}>
            New card
          </Button>
        </div>
      </div>

      <Card className="alter-flashcard" onClick={() => setRevealed((r) => !r)}>
        <div className="alter-stack" style={{ alignItems: 'center', gap: 'var(--s-4)' }}>
          <span className="alter-eyebrow">{revealed ? 'Answer' : 'Prompt'}</span>
          <p className="alter-reading">{revealed ? card.back : card.front}</p>
        </div>
      </Card>

      <div className="alter-stack" style={{ marginTop: 'var(--s-5)' }}>
        {revealed ? (
          <GradeBar
            intervals={{ 1: '<1m', 2: '1d', 3: '6d', 4: '12d' }}
            onChange={grade}
          />
        ) : (
          <StateNote variant="info" label="Recall first">
            Say the answer out loud, then reveal it.
          </StateNote>
        )}
        {!revealed && <Button onClick={() => setRevealed(true)}>Show answer</Button>}
      </div>
    </div>
  );
}
