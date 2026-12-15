export type Kind = 'proposition' | 'skill';
export type SourceRef = { session: string; message: string };
export type GraphNode = { id: string; kind: Kind; statement: string; sources: SourceRef[] };
// A link endpoint in another course is "<course-slug>:<node-id>".
export type Link = { from: string[]; to: string; sources: SourceRef[] };
export type Graph = {
  version: 1;
  nodes: GraphNode[];
  links: Link[];
  extracted: Record<string, { at: string; sha256: string }>; // session id → when, log hash
};

export type Outcome = 'success' | 'partial' | 'fail';
export type Cue = 'familiar' | 'new';
// What the answer did with the idea: recalled or applied it, wrote a question that tests it
// (analyze), or judged a worked answer that uses it (evaluate). Status counts only recall.
export type Task = 'recall' | 'author' | 'critique';
export const TASKS: readonly Task[] = ['recall', 'author', 'critique'];
export type EvidenceSource = { kind: 'session' | 'output' | 'external'; ref: string }; // session ref: "<session-id>#<message-id>"
export type Evidence = {
  node: string;
  date: string; // YYYY-MM-DD
  source: EvidenceSource;
  outcome: Outcome;
  cue: Cue;
  combined: number; // ≥1
  constraint: string | null;
  confidence: number | null; // 0–100
  hints: number; // 0–HINT_LADDER
  task: Task; // "recall" when an older line has no task
};

export type Status = 'taught' | 'recalled' | 'transferred' | 'automatic';

export type Role = 'user' | 'assistant';
export type Session = {
  id: string;
  source: 'opencode' | 'claude-code';
  started: string; // ISO
  messages: { id: string; role: Role; text: string; at: string }[];
};

// What the Registrar writes for one session. merge.ts applies it.
export type Proposal = {
  session: string;
  sha256: string;
  at: string;
  nodes: { id: string; kind: Kind; statement: string; messages: string[] }[];
  links: { from: string[]; to: string; messages: string[] }[];
  evidence: (Omit<Evidence, 'source'> & { message: string })[];
};

export type Result<T> = { ok: true; value: T } | { ok: false; errors: string[] };
