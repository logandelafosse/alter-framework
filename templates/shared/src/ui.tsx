import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode } from 'react';
import { GRADE_LABELS, type Grade } from './srs';

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }) {
  return <button className={`alter-btn alter-btn--${variant} ${className}`} {...props} />;
}

export function Card({ className = '', ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={`alter-card ${className}`} {...props} />;
}

export function Chip({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'danger' | 'warning' | 'correct';
  children: ReactNode;
}) {
  const cls = tone === 'neutral' ? 'alter-chip' : `alter-chip alter-chip--${tone}`;
  return <span className={cls}>{children}</span>;
}

export function StateNote({
  variant,
  label,
  children,
}: {
  variant: 'correct' | 'incorrect' | 'info';
  label: string;
  children: ReactNode;
}) {
  return (
    <div className={`alter-note alter-note--${variant}`}>
      <span className="alter-note__label">{label}</span>
      {children}
    </div>
  );
}

const GRADE_CLASS: Record<Grade, string> = { 1: 'again', 2: 'hard', 3: 'good', 4: 'easy' };

export function GradeBar({
  selected,
  onChange,
  disabled = false,
  intervals,
}: {
  selected?: Grade;
  onChange?: (g: Grade) => void;
  disabled?: boolean;
  intervals?: Record<Grade, string>;
}) {
  const grades: Grade[] = [1, 2, 3, 4];
  return (
    <div className="alter-gradebar">
      {grades.map((g) => (
        <button
          key={g}
          type="button"
          className={`alter-gradebar__btn alter-gradebar__btn--${GRADE_CLASS[g]} ${selected === g ? 'on' : ''}`}
          disabled={disabled}
          onClick={() => onChange?.(g)}
        >
          <span>{GRADE_LABELS[g]}</span>
          {intervals && <span>{intervals[g]}</span>}
          <kbd>{g}</kbd>
        </button>
      ))}
    </div>
  );
}

export function MasteryDot({ level }: { level: 'new' | 'learning' | 'review' | 'mastered' }) {
  return <span className={`alter-dot alter-dot--${level}`} aria-label={level} />;
}

export function ProgressRing({
  progress,
  size = 72,
  stroke = 6,
  label,
}: {
  progress: number;
  size?: number;
  stroke?: number;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const r = size / 2 - stroke / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg
      className="alter-ring"
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label ?? `${Math.round(clamped * 100)}%`}
    >
      <circle className="alter-ring__track" cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} />
      <circle
        className="alter-ring__arc"
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={c}
        strokeDashoffset={c * (1 - clamped)}
      />
    </svg>
  );
}
