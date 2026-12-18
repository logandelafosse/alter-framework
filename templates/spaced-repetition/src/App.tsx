import { useCallback, useMemo, useState } from 'react';
import {
  Button,
  Card,
  GradeBar,
  StateNote,
  MasteryDot,
  createStore,
  localStorageBackend,
  GRADE_LABELS,
  parseActiveRecallPrompts,
  normalizePrompt,
  newReviewItem,
  applyGrade,
  dueItems,
  masterySummary,
  type Grade,
  type ReviewItem,
} from '@alter/shared';

const store = createStore('alter:review', localStorageBackend());

function loadCourse(): string {
  return store.get<string>('course') ?? '';
}
function loadItems(): ReviewItem[] {
  return store.get<ReviewItem[]>('items') ?? [];
}

const LEVELS = ['new', 'learning', 'review', 'mastered'] as const;

export function App() {
  const [course, setCourse] = useState<string>(loadCourse);
  const [items, setItems] = useState<ReviewItem[]>(loadItems);

  const [importing, setImporting] = useState(false);
  const [source, setSource] = useState('Week 1');
  const [paste, setPaste] = useState('');

  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [counts, setCounts] = useState<Record<Grade, number>>({ 1: 0, 2: 0, 3: 0, 4: 0 });
  const [done, setDone] = useState(false);

  const courseItems = useMemo(() => items.filter((i) => i.course === course), [items, course]);
  const due = useMemo(() => dueItems(courseItems), [courseItems]);
  const summary = useMemo(() => masterySummary(courseItems), [courseItems]);

  const persist = useCallback((next: ReviewItem[]) => {
    store.set('items', next);
    setItems(next);
  }, []);

  const setCoursePersist = (c: string) => {
    setCourse(c);
    store.set('course', c);
    setIndex(0);
    setDone(false);
  };

  const importPrompts = () => {
    const prompts = parseActiveRecallPrompts(paste);
    const existing = new Set(courseItems.map((i) => normalizePrompt(i.prompt)));
    const added = prompts
      .filter((p) => !existing.has(normalizePrompt(p.prompt)))
      .map((p) => newReviewItem(course, source.trim() || 'import', p.prompt, p.answer));
    if (added.length) persist([...items, ...added]);
    setPaste('');
    setImporting(false);
    setIndex(0);
  };

  const card = due[index];

  const grade = useCallback(
    (g: Grade) => {
      if (!card) return;
      const next = items.map((it) => (it.id === card.id ? applyGrade(it, g) : it));
      setCounts((c) => ({ ...c, [g]: c[g] + 1 }));
      persist(next);
      setRevealed(false);
      if (index + 1 >= due.length) setDone(true);
      else setIndex(index + 1);
    },
    [card, items, index, due, persist],
  );

  const header = (
    <div className="alter-topbar">
      <div className="alter-stack" style={{ gap: 'var(--s-1)' }}>
        <span className="alter-eyebrow">Course review</span>
        <input
          className="alter-input"
          placeholder="course slug"
          value={course}
          onChange={(e) => setCoursePersist(e.target.value)}
        />
      </div>
      <div className="alter-row" style={{ gap: 'var(--s-3)' }}>
        {LEVELS.map((lvl) => (
          <span key={lvl} className="alter-row" style={{ gap: 'var(--s-1)' }}>
            <MasteryDot level={lvl} />
            <span className="alter-meta">{summary[lvl]}</span>
          </span>
        ))}
        <span className="alter-meta">{due.length} due</span>
        <Button variant="secondary" onClick={() => setImporting((v) => !v)}>
          Import
        </Button>
      </div>
    </div>
  );

  if (importing) {
    return (
      <div className="alter-app">
        {header}
        <Card>
          <div className="alter-stack" style={{ gap: 'var(--s-4)' }}>
            <span className="alter-eyebrow">Import prompts from Tutor notes</span>
            <input
              className="alter-input"
              placeholder="Source (e.g. Week 1 — framework)"
              value={source}
              onChange={(e) => setSource(e.target.value)}
            />
            <textarea
              className="alter-input alter-input--serif"
              rows={8}
              placeholder={'Paste the "## Active-recall prompts" section of a notes file'}
              value={paste}
              onChange={(e) => setPaste(e.target.value)}
            />
            <div className="alter-row">
              <Button onClick={importPrompts} disabled={!paste.trim() || !course.trim()}>
                Import prompts
              </Button>
              <Button variant="secondary" onClick={() => setImporting(false)}>
                Cancel
              </Button>
            </div>
          </div>
        </Card>
      </div>
    );
  }

  if (done) {
    const total = Object.values(counts).reduce((a, b) => a + b, 0);
    return (
      <div className="alter-app">
        {header}
        <span className="alter-eyebrow">Session complete</span>
        <h1 className="alter-title">Good work</h1>
        <Card>
          <p className="alter-reading">You reviewed {total} prompts.</p>
          <div className="alter-gradebar" style={{ margin: 'var(--s-4) 0' }}>
            {([1, 2, 3, 4] as Grade[]).map((g) => (
              <div key={g} className="alter-gradebar__btn alter-gradebar__btn--good">
                <span>{GRADE_LABELS[g]}</span>
                <kbd>{counts[g]}</kbd>
              </div>
            ))}
          </div>
          <Button
            onClick={() => {
              setDone(false);
              setIndex(0);
              setCounts({ 1: 0, 2: 0, 3: 0, 4: 0 });
            }}
          >
            Continue
          </Button>
        </Card>
      </div>
    );
  }

  if (!card) {
    return (
      <div className="alter-app">
        {header}
        <h1 className="alter-title">Nothing due</h1>
        <Card>
          <p className="alter-reading">
            No review prompts due{course.trim() ? ` for ${course}` : ''}. Import prompts from your
            Tutor notes to start reviewing.
          </p>
          <Button onClick={() => setImporting(true)} disabled={!course.trim()}>
            Import prompts
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="alter-app">
      {header}

      <Card className="alter-flashcard" onClick={() => setRevealed((r) => !r)}>
        <div className="alter-stack" style={{ alignItems: 'center', gap: 'var(--s-4)' }}>
          <span className="alter-eyebrow">{revealed ? 'Answer' : 'Prompt'}</span>
          <p className="alter-reading">{revealed ? card.answer || '—' : card.prompt}</p>
        </div>
      </Card>

      <div className="alter-stack" style={{ marginTop: 'var(--s-5)' }}>
        {revealed ? (
          <GradeBar intervals={{ 1: '<1m', 2: '1d', 3: '6d', 4: '12d' }} onChange={grade} />
        ) : (
          <StateNote variant="info" label="Recall first">
            Say the answer out loud, then reveal it.
          </StateNote>
        )}
        {!revealed && <Button onClick={() => setRevealed(true)}>Show answer</Button>}
        <span className="alter-meta">
          {index + 1} of {due.length} due · {card.source} · {card.timesWrong} wrong
        </span>
      </div>
    </div>
  );
}
