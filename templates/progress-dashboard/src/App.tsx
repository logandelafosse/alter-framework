import { Card, Chip, MasteryDot, ProgressRing } from '@alter/shared';

type Status = 'done' | 'doing' | 'todo';

const MILESTONES: { label: string; status: Status }[] = [
  { label: 'Core vocabulary (consistency, availability, latency)', status: 'done' },
  { label: 'Trace a request end to end', status: 'done' },
  { label: 'Tradeoff analysis of a real system', status: 'doing' },
  { label: 'Design and defend a small service', status: 'todo' },
];

const WEEK = [1, 1, 1, 1, 0, 1, 1];

function dot(status: Status): 'mastered' | 'learning' | 'new' {
  return status === 'done' ? 'mastered' : status === 'doing' ? 'learning' : 'new';
}

export function App() {
  const done = MILESTONES.filter((m) => m.status === 'done').length;
  const doing = MILESTONES.filter((m) => m.status === 'doing').length;
  const streak = WEEK.filter((d) => d).reduce((a, b) => a + b, 0);

  return (
    <div className="alter-app">
      <div className="alter-topbar">
        <span className="alter-eyebrow">Progress dashboard</span>
        <span className="alter-meta">Week {(MILESTONES.length - done) || 1} of {MILESTONES.length}</span>
      </div>

      <div className="alter-grid alter-grid--2">
        <Card>
          <div className="alter-row" style={{ justifyContent: 'space-between' }}>
            <div className="alter-stack" style={{ gap: 'var(--s-1)' }}>
              <span className="alter-eyebrow">Coverage</span>
              <span className="alter-title" style={{ fontSize: 'var(--fs-h2)' }}>
                {done}/{MILESTONES.length}
              </span>
              <span className="alter-meta">{doing} in progress</span>
            </div>
            <ProgressRing progress={done / MILESTONES.length} />
          </div>
        </Card>

        <Card>
          <span className="alter-eyebrow">Streak</span>
          <div className="alter-row" style={{ marginTop: 'var(--s-2)' }}>
            <span className="alter-title" style={{ fontSize: 'var(--fs-h2)' }}>
              {streak}
            </span>
            <span className="alter-meta">days</span>
          </div>
          <div className="alter-row" style={{ marginTop: 'var(--s-3)' }}>
            {WEEK.map((d, i) => (
              <span
                key={i}
                style={{
                  width: 12,
                  height: 12,
                  borderRadius: 2,
                  background: d ? 'var(--accent)' : 'var(--sunken)',
                }}
              />
            ))}
          </div>
        </Card>
      </div>

      <Card style={{ marginTop: 'var(--s-5)' }}>
        <span className="alter-eyebrow">Milestones</span>
        <div className="alter-stack" style={{ marginTop: 'var(--s-3)' }}>
          {MILESTONES.map((m) => (
            <div key={m.label} className="alter-row">
              <MasteryDot level={dot(m.status)} />
              <span style={{ color: m.status === 'todo' ? 'var(--fg-3)' : 'var(--fg-1)' }}>
                {m.label}
              </span>
              {m.status === 'doing' && <Chip tone="correct">in progress</Chip>}
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
