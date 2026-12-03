import type { Result, Session } from './types.ts';
import { at, checkKeys, isIsoTimestamp, isNonEmptyString, isOneOf } from './shape.ts';

// Parses a normalized session log (sessions/<id>.json). The normalizers that produce one come later.
export function parseSession(input: unknown): Result<Session> {
  const errors: string[] = [];
  if (!checkKeys(input, ['id', 'source', 'started', 'messages'], '', errors)) return { ok: false, errors };

  if (!isNonEmptyString(input.id)) errors.push('id: expected a non-empty string');
  if (!isOneOf(input.source, ['opencode', 'claude-code'])) errors.push('source: expected "opencode" or "claude-code"');
  if (!isIsoTimestamp(input.started)) errors.push(`started: expected an ISO timestamp, got ${JSON.stringify(input.started)}`);

  if (!Array.isArray(input.messages)) errors.push('messages: expected an array');
  else {
    const seen = new Set<string>();
    input.messages.forEach((m, i) => {
      const p = at('messages', i);
      if (!checkKeys(m, ['id', 'role', 'text', 'at'], p, errors)) return;
      if (!isNonEmptyString(m.id)) errors.push(`${at(p, 'id')}: expected a non-empty string`);
      else if (seen.has(m.id)) errors.push(`${at(p, 'id')}: duplicate message id "${m.id}"`);
      else seen.add(m.id);
      if (!isOneOf(m.role, ['user', 'assistant'])) errors.push(`${at(p, 'role')}: expected "user" or "assistant"`);
      if (typeof m.text !== 'string') errors.push(`${at(p, 'text')}: expected a string`);
      if (!isIsoTimestamp(m.at)) errors.push(`${at(p, 'at')}: expected an ISO timestamp`);
    });
  }

  return errors.length ? { ok: false, errors } : { ok: true, value: input as Session };
}
