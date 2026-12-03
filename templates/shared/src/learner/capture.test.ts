import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fromClaudeCode, fromOpencode, serializeSession } from './capture.ts';
import { parseSession } from './session.ts';
import type { Result, Session } from './types.ts';

// The fixtures are synthetic: they copy the structure of a real `opencode export`
// and a real Claude Code transcript, with invented content.
const fixture = (name: string) => fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url));
const opencodeFile = fixture('capture-opencode.json');
const claudeCodeFile = fixture('capture-claude-code.jsonl');
const opencodeExport = () => JSON.parse(readFileSync(opencodeFile, 'utf8'));
const claudeCodeText = () => readFileSync(claudeCodeFile, 'utf8');

function valueOf(r: Result<Session>): Session {
  if (!r.ok) throw new Error(r.errors.join('\n'));
  return r.value;
}
function errorsOf(r: Result<Session>): string[] {
  if (r.ok) throw new Error('expected the normalizer to fail');
  return r.errors;
}

describe('fromOpencode', () => {
  it('keeps user and assistant text verbatim, in message order', () => {
    expect(valueOf(fromOpencode(opencodeExport()))).toEqual({
      id: 'ses_fixtureOpencode01',
      source: 'opencode',
      started: '2026-12-03T09:00:00.000Z',
      messages: [
        { id: 'msg_fx01', role: 'user', text: 'Teach me consistent hashing.', at: '2026-12-03T09:00:00.100Z' },
        {
          id: 'msg_fx03',
          role: 'assistant',
          text: '[predict nodes=new:key-movement]\nWhen a node joins a hash ring, which keys move?\n\n  Give your answer, your thinking and a confidence.  ',
          at: '2026-12-03T09:00:01.500Z',
        },
        {
          id: 'msg_fx04',
          role: 'user',
          text: "answer: only the keys on the new node's arc\nthinking: the arc it takes over\nconfidence: 65",
          at: '2026-12-03T09:01:00.000Z',
        },
        { id: 'msg_fx06', role: 'assistant', text: '[explain nodes=new:key-movement]\nRight: only the keys on that arc move.', at: '2026-12-03T09:01:01.500Z' },
      ],
    });
  });

  it('drops messages that hold only tool calls, reasoning and steps', () => {
    const ids = valueOf(fromOpencode(opencodeExport())).messages.map((m) => m.id);
    expect(ids).not.toContain('msg_fx02');
    expect(ids).not.toContain('msg_fx05');
  });

  it('drops synthetic and ignored text parts', () => {
    const text = valueOf(fromOpencode(opencodeExport())).messages.map((m) => m.text).join('\n');
    expect(text).not.toContain('Called the Read tool');
    expect(text).not.toContain('ignored draft');
  });

  it('reports an export it cannot read', () => {
    expect(errorsOf(fromOpencode({})).join()).toContain('info');
    expect(errorsOf(fromOpencode({ info: { id: 'ses_1', time: { created: 0 } }, messages: [{ info: {} }] })).join()).toContain('messages[0]');
  });

  it('refuses a session id that is not safe as a file name', () => {
    const input = opencodeExport();
    input.info.id = '../escape';
    expect(errorsOf(fromOpencode(input)).join()).toContain('id');
  });
});

describe('fromClaudeCode', () => {
  it('keeps user and assistant text verbatim, in message order', () => {
    expect(valueOf(fromClaudeCode(claudeCodeText()))).toEqual({
      id: '00000000-0000-4000-8000-00000000c0de',
      source: 'claude-code',
      started: '2026-12-03T09:00:00.050Z',
      messages: [
        { id: 'u-01', role: 'user', text: 'Teach me consistent hashing.', at: '2026-12-03T09:00:00.100Z' },
        {
          id: 'msg_cc02',
          role: 'assistant',
          text: '[predict nodes=new:key-movement]\nWhen a node joins a hash ring, which keys move?\n\nGive your answer, your thinking and a confidence.',
          at: '2026-12-03T09:00:02.000Z',
        },
        {
          id: 'u-04',
          role: 'user',
          text: 'answer: only the keys on the new arc\nthinking: the new node takes over one arc\nconfidence: 70',
          at: '2026-12-03T09:01:00.000Z',
        },
        {
          id: 'u-07',
          role: 'user',
          text: '<command-message>alter</command-message>\n<command-name>/alter</command-name>\n<command-args>hashing</command-args>',
          at: '2026-12-03T09:02:00.000Z',
        },
        { id: 'msg_cc03', role: 'assistant', text: '[explain nodes=new:key-movement]\nRight: only the keys on that arc move.', at: '2026-12-03T09:02:01.000Z' },
      ],
    });
  });

  it('drops tool calls, tool results and thinking', () => {
    const ids = valueOf(fromClaudeCode(claudeCodeText())).messages.map((m) => m.id);
    expect(ids).not.toContain('msg_cc01'); // thinking + tool_use only
    expect(ids).not.toContain('u-02'); // tool_result only
  });

  it('drops meta, sidechain, compaction, API error and harness output entries', () => {
    const ids = valueOf(fromClaudeCode(claudeCodeText())).messages.map((m) => m.id);
    for (const dropped of ['u-meta', 'msg_side', 'u-05', 'msg_err', 'u-03', 'u-06']) expect(ids).not.toContain(dropped);
  });

  it('names the line it cannot parse', () => {
    expect(errorsOf(fromClaudeCode(`${claudeCodeText()}{not json\n`)).join()).toContain('line 20');
  });

  it('reports a transcript with no conversation', () => {
    expect(errorsOf(fromClaudeCode('{"type":"last-prompt","sessionId":"x"}\n')).join()).toContain('no user or assistant entries');
  });
});

describe('serializeSession', () => {
  it('writes the same bytes for the same input', () => {
    expect(serializeSession(valueOf(fromOpencode(opencodeExport())))).toBe(serializeSession(valueOf(fromOpencode(opencodeExport()))));
    expect(serializeSession(valueOf(fromClaudeCode(claudeCodeText())))).toBe(serializeSession(valueOf(fromClaudeCode(claudeCodeText()))));
  });

  it('writes keys in a fixed order whatever order the object has, and ends with a newline', () => {
    const shuffled = {
      messages: [{ at: '2026-12-03T09:00:01.000Z', text: 'hi', role: 'user', id: 'm1' }],
      started: '2026-12-03T09:00:00.000Z',
      source: 'opencode',
      id: 's1',
    } as Session;
    expect(serializeSession(shuffled)).toBe(
      '{\n  "id": "s1",\n  "source": "opencode",\n  "started": "2026-12-03T09:00:00.000Z",\n  "messages": [\n    {\n      "id": "m1",\n      "role": "user",\n      "text": "hi",\n      "at": "2026-12-03T09:00:01.000Z"\n    }\n  ]\n}\n',
    );
  });

  it('round-trips through the session parser', () => {
    for (const s of [valueOf(fromOpencode(opencodeExport())), valueOf(fromClaudeCode(claudeCodeText()))]) {
      expect(parseSession(JSON.parse(serializeSession(s)))).toEqual({ ok: true, value: s });
    }
  });
});
