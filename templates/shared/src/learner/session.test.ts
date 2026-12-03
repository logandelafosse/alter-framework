import { describe, it, expect } from 'vitest';
import { parseSession } from './session.ts';
import type { Session } from './types.ts';

const session: Session = {
  id: 'ses_abc',
  source: 'opencode',
  started: '2026-12-03T09:00:00.000Z',
  messages: [
    { id: 'msg_1', role: 'assistant', text: '[predict nodes=hash-ring]\nWhat moves?', at: '2026-12-03T09:00:01.000Z' },
    { id: 'msg_2', role: 'user', text: 'answer: few keys\nthinking: arcs\nconfidence: 60', at: '2026-12-03T09:01:00.000Z' },
  ],
};

function errorsOf(input: unknown): string[] {
  const r = parseSession(input);
  if (r.ok) throw new Error('expected parseSession to fail');
  return r.errors;
}

describe('parseSession', () => {
  it('accepts a normalized session', () => {
    expect(parseSession(JSON.parse(JSON.stringify(session)))).toEqual({ ok: true, value: session });
  });

  it('accepts a session with no messages', () => {
    expect(parseSession({ ...session, messages: [] }).ok).toBe(true);
  });

  it('rejects an unknown source', () => {
    expect(errorsOf({ ...session, source: 'chatgpt' }).join()).toContain('source');
  });

  it('rejects a start time that is not ISO', () => {
    expect(errorsOf({ ...session, started: 'yesterday' }).join()).toContain('started');
  });

  it('rejects a message with an unknown role', () => {
    const messages = [{ ...session.messages[0], role: 'system' }];
    expect(errorsOf({ ...session, messages }).join()).toContain('messages[0].role');
  });

  it('rejects duplicate message ids, which sources could not tell apart', () => {
    const messages = [session.messages[0], { ...session.messages[1], id: 'msg_1' }];
    expect(errorsOf({ ...session, messages }).join()).toContain('msg_1');
  });

  it('rejects a missing field and an unknown one', () => {
    const { id: _, ...noId } = session;
    expect(errorsOf(noId).join()).toContain('id');
    expect(errorsOf({ ...session, title: 'x' }).join()).toContain('title');
  });
});
