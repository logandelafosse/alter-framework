// Normalizes raw session logs into a Session (sessions/<id>.json).
// Only user and assistant text is kept, verbatim. Tool calls, tool results,
// reasoning and harness-generated entries are dropped. Message ids come from
// the source, so graph and evidence sources keep pointing at the same turn.

import type { Result, Role, Session } from './types.ts';
import { at, isNonEmptyString, isRecord } from './shape.ts';

type Message = Session['messages'][number];

// The session id names the file sessions/<id>.json, so it must stay a plain name.
const SAFE_ID = /^[A-Za-z0-9_-]+$/;

// Text parts of one message are joined with a blank line. A part that is only
// whitespace adds nothing but separators, so it is skipped.
function joinText(parts: string[]): string {
  return parts.filter((t) => t.trim() !== '').join('\n\n');
}

function isRole(x: unknown): x is Role {
  return x === 'user' || x === 'assistant';
}

function checkId(id: unknown, errors: string[]): id is string {
  if (!isNonEmptyString(id) || !SAFE_ID.test(id)) {
    errors.push(`session id: expected letters, digits, "_" or "-", got ${JSON.stringify(id)}`);
    return false;
  }
  return true;
}

// ---- opencode: the JSON printed by `opencode export <sessionID>` ----

const isMillis = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
const isoFromMillis = (ms: number) => new Date(ms).toISOString();

export function fromOpencode(input: unknown): Result<Session> {
  const errors: string[] = [];
  if (!isRecord(input) || !isRecord(input.info) || !isRecord(input.info.time) || !isMillis(input.info.time.created)) {
    return { ok: false, errors: ['info: expected { id, time: { created } }'] };
  }
  if (!Array.isArray(input.messages)) return { ok: false, errors: ['messages: expected an array'] };
  const id = input.info.id;
  checkId(id, errors);

  const messages: Message[] = [];
  input.messages.forEach((m: unknown, i: number) => {
    const p = at('messages', i);
    const info = isRecord(m) ? m.info : undefined;
    if (!isRecord(m) || !isRecord(info) || !isNonEmptyString(info.id) || !isRecord(info.time) || !isMillis(info.time.created) || !Array.isArray(m.parts)) {
      errors.push(`${p}: expected { info: { id, role, time: { created } }, parts: [] }`);
      return;
    }
    if (!isRole(info.role)) return;
    // Synthetic parts are injected by opencode (for example a file read for an
    // @mention), and ignored parts were never sent; neither is the learner's or
    // the tutor's own text.
    const texts = m.parts
      .filter((part: unknown) => isRecord(part) && part.type === 'text' && typeof part.text === 'string' && !part.synthetic && !part.ignored)
      .map((part: Record<string, unknown>) => part.text as string);
    const text = joinText(texts);
    if (text !== '') messages.push({ id: info.id, role: info.role, text, at: isoFromMillis(info.time.created) });
  });

  if (errors.length) return { ok: false, errors };
  return { ok: true, value: { id: id as string, source: 'opencode', started: isoFromMillis(input.info.time.created), messages } };
}

// ---- opencode 2: `opencode session export <sessionID>` ----
// The export is still { info, messages }, but each message is flat:
// { id, time: { created }, text, type }. type is user, assistant, system, idle, or another
// harness event. One turn can be several entries, so consecutive user or assistant entries
// with text are one message. The id is the first entry's id, which stays stable across exports.

const CONVERSATION = new Set(['user', 'assistant']);

function messageText(raw: Record<string, unknown>): string | null {
  if (typeof raw.text === 'string') return raw.text;
  if (!Array.isArray(raw.content)) return null;
  const parts = raw.content
    .filter((part: unknown) => isRecord(part) && part.type === 'text' && typeof part.text === 'string' && !part.synthetic && !part.ignored)
    .map((part: Record<string, unknown>) => part.text as string);
  return joinText(parts);
}

function readInfo(input: unknown, errors: string[]): { id: string; started: string } | null {
  if (!isRecord(input) || !isRecord(input.info) || !isRecord(input.info.time) || !isMillis(input.info.time.created)) {
    errors.push('info: expected { id, time: { created } }');
    return null;
  }
  if (!checkId(input.info.id, errors)) return null;
  return { id: input.info.id, started: isoFromMillis(input.info.time.created) };
}

export function fromOpencode2(input: unknown): Result<Session> {
  const errors: string[] = [];
  const info = readInfo(input, errors);
  if (!isRecord(input) || !Array.isArray(input.messages)) errors.push('messages: expected an array');
  if (!info || errors.length) return { ok: false, errors };

  const messages: Message[] = [];
  let current: Message | null = null;
  const list = (input as { messages: unknown[] }).messages;
  list.forEach((raw, i) => {
    const p = at('messages', i);
    if (!isRecord(raw) || !isNonEmptyString(raw.id) || !isRecord(raw.time) || !isMillis(raw.time.created) || typeof raw.type !== 'string') {
      errors.push(`${p}: expected { id, time: { created }, type }`);
      return;
    }
    // Harness entries (system, idle, compaction summaries) are not the conversation, and some
    // carry no text at all. They sit between the parts of one turn, so they are skipped, not errors.
    if (!CONVERSATION.has(raw.type)) return;
    const text = messageText(raw);
    if (text === null) {
      errors.push(`${p}: expected a text string or a content array`);
      return;
    }
    // A tool-only or empty entry is part of the same turn as its neighbours.
    if (text.trim() === '') return;
    const role = raw.type as Role;
    if (current && current.role === role) {
      current.text = joinText([current.text, text]);
      return;
    }
    current = { id: raw.id, role, text, at: isoFromMillis(raw.time.created) };
    messages.push(current);
  });

  if (errors.length) return { ok: false, errors };
  if (messages.length === 0) return { ok: false, errors: ['no user or assistant text in the export'] };
  return { ok: true, value: { id: info.id, source: 'opencode', started: info.started, messages } };
}

export function opencodeExportArgs(versionText: string, id: string): string[] {
  const major = Number(/v?(\d+)\.\d+/.exec(versionText)?.[1] ?? '1');
  return major >= 2 ? ['session', 'export', id] : ['export', id];
}

export function normalizeOpencodeExport(input: unknown): Result<Session> {
  const messages = isRecord(input) && Array.isArray(input.messages) ? input.messages : [];
  const flat = messages.some((m) => isRecord(m) && typeof m.type === 'string' && !isRecord(m.info));
  return flat || messages.length === 0 ? fromOpencode2(input) : fromOpencode(input);
}

// ---- Claude Code: ~/.claude/projects/<project-dir>/<session-id>.jsonl ----

// Claude Code writes harness output into user entries (background task
// notices, the output of `!` shell commands and local slash commands). Such an
// entry starts with one of these tags and was never typed by the learner.
const HARNESS_OUTPUT = /^\s*<(task-notification|bash-stdout|bash-stderr|local-command-stdout|local-command-stderr|local-command-caveat|system-reminder)>/;

// Entries that are not part of the main conversation as the learner saw it.
function isOffTranscript(e: Record<string, unknown>): boolean {
  const message = isRecord(e.message) ? e.message : {};
  return Boolean(e.isMeta || e.isSidechain || e.isCompactSummary || e.isVisibleInTranscriptOnly || e.isApiErrorMessage || message.model === '<synthetic>');
}

function textBlocks(content: unknown): string[] {
  if (typeof content === 'string') return [content];
  if (!Array.isArray(content)) return [];
  return content
    .filter((b: unknown) => isRecord(b) && b.type === 'text' && typeof b.text === 'string')
    .map((b: Record<string, unknown>) => b.text as string);
}

export function fromClaudeCode(jsonl: string): Result<Session> {
  const errors: string[] = [];
  const entries: Record<string, unknown>[] = [];
  jsonl.split('\n').forEach((line, i) => {
    if (line.trim() === '') return;
    try {
      const e: unknown = JSON.parse(line);
      if (isRecord(e) && isRole(e.type) && !e.isSidechain) entries.push(e);
    } catch (err) {
      errors.push(`line ${i + 1}: invalid JSON: ${(err as Error).message}`);
    }
  });
  if (errors.length) return { ok: false, errors };
  if (entries.length === 0) return { ok: false, errors: ['no user or assistant entries in the transcript'] };

  const first = entries[0];
  const id = first.sessionId;
  checkId(id, errors);
  if (typeof first.timestamp !== 'string') errors.push('first entry: expected a timestamp');

  // An assistant API message is streamed as one entry per content block, all
  // sharing message.id, so its text blocks are gathered under that id. A user
  // entry is one message, keyed by its uuid.
  const order: string[] = [];
  const byId = new Map<string, { role: Role; at: string; texts: string[] }>();
  entries.forEach((e) => {
    if (isOffTranscript(e)) return;
    const role = e.type as Role;
    const message = isRecord(e.message) ? e.message : {};
    const key = role === 'assistant' && isNonEmptyString(message.id) ? message.id : e.uuid;
    if (!isNonEmptyString(key) || typeof e.timestamp !== 'string') {
      errors.push(`entry ${JSON.stringify(e.uuid)}: expected a uuid and a timestamp`);
      return;
    }
    let texts = textBlocks(message.content);
    if (role === 'user') texts = texts.filter((t) => !HARNESS_OUTPUT.test(t));
    let m = byId.get(key);
    if (!m) {
      m = { role, at: e.timestamp, texts: [] };
      byId.set(key, m);
      order.push(key);
    }
    m.texts.push(...texts);
  });
  if (errors.length) return { ok: false, errors };

  const messages: Message[] = [];
  for (const key of order) {
    const m = byId.get(key)!;
    const text = joinText(m.texts);
    if (text !== '') messages.push({ id: key, role: m.role, text, at: m.at });
  }
  return { ok: true, value: { id: id as string, source: 'claude-code', started: first.timestamp as string, messages } };
}

// ---- writing sessions/<id>.json ----

// Fixed key order and a trailing newline, so the same session always gives the same bytes.
export function serializeSession(s: Session): string {
  const ordered: Session = {
    id: s.id,
    source: s.source,
    started: s.started,
    messages: s.messages.map((m) => ({ id: m.id, role: m.role, text: m.text, at: m.at })),
  };
  return `${JSON.stringify(ordered, null, 2)}\n`;
}
