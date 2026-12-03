import { useState } from 'react';
import { BookOpen, CircleCheck, Layers, LayoutDashboard, type LucideIcon } from 'lucide-react';
import { Card } from '@alter/shared';
import { curriculumMd } from './box';
import './app.css';

export type View = 'dashboard' | 'topic' | 'flashcards' | 'mastery';

const TABS: { id: View; label: string; icon: LucideIcon }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'topic', label: 'Topic', icon: BookOpen },
  { id: 'flashcards', label: 'Flashcards', icon: Layers },
  { id: 'mastery', label: 'Mastery check', icon: CircleCheck },
];

// Placeholder until the course parser lands (issue 02): proves the raw box import works.
const curriculumLines = curriculumMd.split('\n').length;

export function App() {
  const [view, setView] = useState<View>('dashboard');
  const current = TABS.find((t) => t.id === view)!;

  return (
    <div className="alter-app">
      <div className="alter-topbar">
        <div className="alter-stack" style={{ gap: 'var(--s-1)' }}>
          <span className="alter-eyebrow">CCNA 200-301 v2.0</span>
          <span className="alter-meta">curriculum.md · {curriculumLines} lines</span>
        </div>
      </div>

      <nav className="ccna-tabs" aria-label="Views">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className={`ccna-tab ${view === id ? 'ccna-tab--on' : ''}`}
            aria-current={view === id ? 'page' : undefined}
            onClick={() => setView(id)}
          >
            <Icon size={16} aria-hidden />
            {label}
          </button>
        ))}
      </nav>

      <Card>
        <h1 className="alter-title">{current.label}</h1>
        <p className="alter-meta">This view is not built yet.</p>
      </Card>
    </div>
  );
}
