import { TASKS, type Evidence, type Graph, type Result } from './types.ts';
import { HINT_LADDER } from './status.ts';
import { checkKeys, isCalendarDate, isNonEmptyString, isOneOf, isRecord } from './shape.ts';

const KEYS = ['node', 'date', 'source', 'outcome', 'cue', 'combined', 'constraint', 'confidence', 'hints', 'task'];
const SESSION_REF = /^[^#\s]+#[^#\s]+$/;

const isIntegerIn = (x: unknown, min: number, max: number): x is number =>
  Number.isInteger(x) && (x as number) >= min && (x as number) <= max;

// A line written before tasks existed has no "task"; it reads as "recall".
export function parseEvidenceLine(raw: unknown): Result<Evidence> {
  const errors: string[] = [];
  const input = isRecord(raw) && !('task' in raw) ? { ...raw, task: 'recall' } : raw;
  if (!checkKeys(input, KEYS, '', errors)) return { ok: false, errors };

  if (!isNonEmptyString(input.node)) errors.push('node: expected a non-empty string');
  if (!isCalendarDate(input.date)) errors.push(`date: expected YYYY-MM-DD, got ${JSON.stringify(input.date)}`);

  const source = input.source;
  if (checkKeys(source, ['kind', 'ref'], 'source', errors)) {
    if (!isOneOf(source.kind, ['session', 'output', 'external'])) {
      errors.push('source.kind: expected "session", "output" or "external"');
    }
    if (!isNonEmptyString(source.ref)) errors.push('source.ref: expected a non-empty string');
    else if (source.kind === 'session' && !SESSION_REF.test(source.ref)) {
      errors.push(`source.ref: expected "<session-id>#<message-id>", got ${JSON.stringify(source.ref)}`);
    }
  }

  if (!isOneOf(input.outcome, ['success', 'partial', 'fail'])) {
    errors.push(`outcome: expected "success", "partial" or "fail", got ${JSON.stringify(input.outcome)}`);
  }
  if (!isOneOf(input.cue, ['familiar', 'new'])) errors.push(`cue: expected "familiar" or "new", got ${JSON.stringify(input.cue)}`);
  if (!isIntegerIn(input.combined, 1, Infinity)) errors.push(`combined: expected an integer >= 1, got ${JSON.stringify(input.combined)}`);
  if (input.constraint !== null && !isNonEmptyString(input.constraint)) {
    errors.push('constraint: expected null or a non-empty string');
  }
  const c = input.confidence;
  if (c !== null && !(typeof c === 'number' && c >= 0 && c <= 100)) {
    errors.push(`confidence: expected null or a number from 0 to 100, got ${JSON.stringify(c)}`);
  }
  if (!isIntegerIn(input.hints, 0, HINT_LADDER)) {
    errors.push(`hints: expected an integer from 0 to ${HINT_LADDER}, got ${JSON.stringify(input.hints)}`);
  }
  if (!isOneOf(input.task, TASKS)) errors.push(`task: expected ${TASKS.map((t) => `"${t}"`).join(', ')}, got ${JSON.stringify(input.task)}`);

  return errors.length ? { ok: false, errors } : { ok: true, value: input as Evidence };
}

// Parses evidence.jsonl. Every error names its line; a node id must exist in the course graph.
export function parseEvidenceFile(text: string, graph: Graph): Result<Evidence[]> {
  const nodeIds = new Set(graph.nodes.map((n) => n.id));
  const errors: string[] = [];
  const value: Evidence[] = [];
  text.split(/\r?\n/).forEach((raw, i) => {
    if (raw.trim() === '') return;
    const where = `line ${i + 1}`;
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      errors.push(`${where}: invalid JSON`);
      return;
    }
    const r = parseEvidenceLine(json);
    if (!r.ok) {
      errors.push(...r.errors.map((e) => `${where}: ${e}`));
      return;
    }
    if (!nodeIds.has(r.value.node)) errors.push(`${where}: node: unknown node "${r.value.node}"`);
    value.push(r.value);
  });
  return errors.length ? { ok: false, errors } : { ok: true, value };
}
