import type { Cue, Result, Session } from './types.ts';
import { SLUG } from './shape.ts';
import { HINT_LADDER } from './status.ts';

// The session protocol (architecture.md, "Session protocol"). The Registrar, practice mode and the
// transcript lint read a session only through this module.

export type NodeRef = { id: string; isNew: boolean }; // "new:<slug>" is { id: slug, isNew: true }

export type TutorTag =
  | { kind: 'predict' | 'explain' | 'probe' | 'locate' | 'revise' | 'map' | 'author' | 'critique'; nodes: NodeRef[] }
  | { kind: 'check' | 'practice'; nodes: NodeRef[]; cue: Cue; combined: number; constraint: string | null }
  | { kind: 'hint'; nodes: NodeRef[]; step: number; total: number };

export type AnswerField = 'answer' | 'thinking' | 'confidence';
export type LearnerAnswer = {
  answer: string | null;
  thinking: string | null;
  confidence: number | null; // an integer from 0 to 100
  missing: AnswerField[];
};

export type Message = Session['messages'][number];
export type Exchange = {
  turn: Message; // the tagged assistant turn
  tag: TutorTag;
  reply: Message | null; // the learner message right after it, if there is one
  answer: LearnerAnswer | null; // set when the tag asks for an answer and the reply parsed
};
export type SessionReading = {
  exchanges: Exchange[];
  untagged: string[]; // ids of assistant turns whose first line is not a tag
  errors: string[]; // "<message-id>: <problem>"
};

type Kind = TutorTag['kind'];
const KEYS: Record<Kind, { required: string[]; optional: string[] }> = {
  predict: { required: ['nodes'], optional: [] },
  explain: { required: ['nodes'], optional: [] },
  probe: { required: ['nodes'], optional: [] },
  hint: { required: ['nodes'], optional: [] },
  check: { required: ['nodes', 'cue', 'combined'], optional: ['constraint'] },
  practice: { required: ['nodes', 'cue', 'combined'], optional: ['constraint'] },
  author: { required: ['nodes'], optional: [] },
  critique: { required: ['nodes'], optional: [] },
  locate: { required: [], optional: ['nodes'] },
  revise: { required: [], optional: ['nodes'] },
  map: { required: [], optional: ['nodes'] },
};

const isKind = (x: string): x is Kind => Object.prototype.hasOwnProperty.call(KEYS, x);

function parseNodes(value: string, errors: string[]): NodeRef[] {
  const nodes: NodeRef[] = [];
  const seen = new Set<string>();
  for (const item of value.split(',')) {
    const isNew = item.startsWith('new:');
    const id = isNew ? item.slice('new:'.length) : item;
    if (!SLUG.test(id)) {
      errors.push(`tag: nodes: ${JSON.stringify(item)} is not a node id or new:<slug>`);
      continue;
    }
    if (seen.has(item)) errors.push(`tag: nodes: names ${JSON.stringify(item)} twice`);
    seen.add(item);
    nodes.push({ id, isNew });
  }
  return nodes;
}

// Reads the tag on the first line of an assistant turn. A first line that is not "[...]" is no tag (null).
export function parseTutorTag(text: string): Result<TutorTag | null> {
  const line = text.split(/\r?\n/, 1)[0]?.trim() ?? '';
  const m = /^\[(.*)\]$/.exec(line);
  if (!m) return { ok: true, value: null };

  const [kind, ...tokens] = m[1].trim().split(/\s+/);
  if (!isKind(kind)) return { ok: false, errors: [`tag: unknown kind ${JSON.stringify(kind)}`] };
  const errors: string[] = [];

  let step = 0;
  if (kind === 'hint') {
    const s = /^(\d+)\/(\d+)$/.exec(tokens[0] ?? '');
    if (!s) errors.push(`tag: expected "[hint <step>/${HINT_LADDER} nodes=...]"`);
    else {
      tokens.shift();
      step = Number(s[1]);
      if (Number(s[2]) !== HINT_LADDER) errors.push(`tag: hint: expected <step>/${HINT_LADDER}, got ${s[0]}`);
      else if (step < 1 || step > HINT_LADDER) errors.push(`tag: hint step: expected 1 to ${HINT_LADDER}, got ${step}`);
    }
  }

  const { required, optional } = KEYS[kind];
  const attrs = new Map<string, string>();
  for (const token of tokens) {
    const eq = token.indexOf('=');
    if (eq <= 0) {
      errors.push(`tag: expected key=value, got ${JSON.stringify(token)}`);
      continue;
    }
    const key = token.slice(0, eq);
    if (![...required, ...optional].includes(key)) errors.push(`tag: unknown key ${JSON.stringify(key)} for ${kind}`);
    else if (attrs.has(key)) errors.push(`tag: duplicate key ${JSON.stringify(key)}`);
    else attrs.set(key, token.slice(eq + 1));
  }
  for (const key of required) if (!attrs.has(key)) errors.push(`tag: missing ${key}=`);

  const nodesValue = attrs.get('nodes');
  const nodes = nodesValue === undefined ? [] : parseNodes(nodesValue, errors);

  const cue = attrs.get('cue');
  if (cue !== undefined && cue !== 'familiar' && cue !== 'new') {
    errors.push(`tag: cue: expected "familiar" or "new", got ${JSON.stringify(cue)}`);
  }
  const combined = attrs.get('combined');
  if (combined !== undefined && !(/^\d+$/.test(combined) && Number(combined) >= 1)) {
    errors.push(`tag: combined: expected an integer >= 1, got ${JSON.stringify(combined)}`);
  }
  const constraint = attrs.get('constraint');
  if (constraint === '') errors.push('tag: constraint: expected a name such as "timed"');

  if (errors.length) return { ok: false, errors };
  switch (kind) {
    case 'check':
    case 'practice':
      return { ok: true, value: { kind, nodes, cue: cue as Cue, combined: Number(combined), constraint: constraint ?? null } };
    case 'hint':
      return { ok: true, value: { kind, nodes, step, total: HINT_LADDER } };
    default:
      return { ok: true, value: { kind, nodes } };
  }
}

// The learner answers every turn that asks something. The last hint gives the answer away, so it asks nothing.
export function asksForAnswer(tag: TutorTag): boolean {
  switch (tag.kind) {
    case 'predict':
    case 'check':
    case 'practice':
    case 'probe':
    case 'author':
    case 'critique':
      return true;
    case 'hint':
      return tag.step < tag.total;
    default:
      return false;
  }
}

const FIELD = /^\s*(answer|thinking|confidence)\s*:(.*)$/i;
const FIELDS: AnswerField[] = ['answer', 'thinking', 'confidence'];

// Reads "answer:", "thinking:" and "confidence:" lines in any case, spacing and order.
// An answer or thinking runs on until the next field line. Confidence is its own line only, and text
// before the first field or after the confidence line is not part of any field.
export function parseLearnerAnswer(text: string): Result<LearnerAnswer> {
  const errors: string[] = [];
  const lines = new Map<AnswerField, string[]>();
  let current: AnswerField | null = null;
  for (const line of text.split(/\r?\n/)) {
    const m = FIELD.exec(line);
    if (!m) {
      if (current) lines.get(current)!.push(line);
      continue;
    }
    const field = m[1].toLowerCase() as AnswerField;
    current = null;
    if (lines.has(field)) errors.push(`${field}: given more than once`);
    else {
      lines.set(field, [m[2]]);
      if (field !== 'confidence') current = field;
    }
  }

  const value = (f: AnswerField): string | null => lines.get(f)?.join('\n').trim() || null;
  const rawConfidence = value('confidence');
  let confidence: number | null = null;
  if (rawConfidence !== null) {
    if (/^\d+$/.test(rawConfidence) && Number(rawConfidence) <= 100) confidence = Number(rawConfidence);
    else errors.push(`confidence: expected a whole number from 0 to 100, got ${JSON.stringify(rawConfidence)}`);
  }
  if (errors.length) return { ok: false, errors };

  const answer = { answer: value('answer'), thinking: value('thinking'), confidence };
  return { ok: true, value: { ...answer, missing: FIELDS.filter((f) => answer[f] === null) } };
}

// Pairs each tagged assistant turn with the learner message right after it. Takes a parsed Session.
export function readSession(session: Session): SessionReading {
  const reading: SessionReading = { exchanges: [], untagged: [], errors: [] };
  const report = (id: string, errors: string[]) => reading.errors.push(...errors.map((e) => `${id}: ${e}`));

  session.messages.forEach((turn, i) => {
    if (turn.role !== 'assistant') return;
    const tag = parseTutorTag(turn.text);
    if (!tag.ok) {
      report(turn.id, tag.errors);
      return;
    }
    if (tag.value === null) {
      reading.untagged.push(turn.id);
      return;
    }

    const next = session.messages[i + 1];
    const reply = next?.role === 'user' ? next : null;
    let answer: LearnerAnswer | null = null;
    if (reply && asksForAnswer(tag.value)) {
      const parsed = parseLearnerAnswer(reply.text);
      if (parsed.ok) answer = parsed.value;
      else report(reply.id, parsed.errors);
    }
    reading.exchanges.push({ turn, tag: tag.value, reply, answer });
  });
  return reading;
}
