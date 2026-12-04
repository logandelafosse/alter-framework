import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { fromClaudeCode, fromOpencode, fromOpencode2, normalizeOpencodeExport, opencodeExportArgs, serializeSession } from './capture.ts';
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

describe('fromOpencode2', () => {
  const exported = () => JSON.parse(readFileSync(fixture('capture-opencode-2.json'), 'utf8'));

  it('groups one turn that spans several entries and drops harness events', () => {
    expect(valueOf(fromOpencode2(exported()))).toEqual({
      id: 'ses_fixtureOpencode2',
      source: 'opencode',
      started: '2025-12-03T09:00:00.000Z',
      messages: [
        { id: 'msg_u1', role: 'user', text: 'Teach me consistent hashing.', at: '2025-12-03T09:00:00.100Z' },
        {
          id: 'msg_a2',
          role: 'assistant',
          text: '[predict nodes=new:key-movement]\n\nWhen a node joins a hash ring, which keys move?',
          at: '2025-12-03T09:00:02.000Z',
        },
        {
          id: 'msg_u2',
          role: 'user',
          text: "answer: only the keys on the new node's arc\nthinking: the arc it takes over\nconfidence: 65",
          at: '2025-12-03T09:01:00.000Z',
        },
      ],
    });
  });

  it('keeps the first entry id when a turn is split, so sources stay stable', () => {
    const first = valueOf(fromOpencode2(exported()));
    const again = valueOf(fromOpencode2(exported()));
    expect(again.messages.map((m) => m.id)).toEqual(first.messages.map((m) => m.id));
    expect(first.messages[1].id).toBe('msg_a2');
  });

  it('reads assistant text from a content array and drops reasoning and tool parts', () => {
    const input = exported();
    input.messages.push({
      id: 'msg_a4',
      time: { created: 1764752461000 },
      type: 'assistant',
      content: [
        { type: 'reasoning', text: 'secret reasoning' },
        { type: 'tool', text: 'Called the Read tool' },
        { type: 'text', text: 'Only that arc moves.' },
      ],
    });
    const text = valueOf(fromOpencode2(input)).messages.map((m) => m.text).join('\n');
    expect(text).toContain('Only that arc moves.');
    expect(text).not.toContain('secret reasoning');
    expect(text).not.toContain('Called the Read tool');
  });

  it('skips harness entries that carry no text, such as compaction and idle', () => {
    const input = exported();
    input.messages.splice(3, 0, {
      id: 'msg_compact',
      type: 'compaction',
      time: { created: 1764752402600 },
      status: 'completed',
      reason: 'auto',
      summary: '## Objective\n- harness summary, not conversation',
    });
    input.messages.push({ id: 'msg_idle2', type: 'idle', time: { created: 1764752470000 }, outcome: 'done' });
    const s = valueOf(fromOpencode2(input));
    expect(s.messages.map((m) => m.id)).toEqual(['msg_u1', 'msg_a2', 'msg_u2']);
    expect(s.messages.map((m) => m.text).join('\n')).not.toContain('harness summary');
  });

  it('still rejects a conversation entry with neither text nor content', () => {
    const input = exported();
    input.messages.push({ id: 'msg_broken', type: 'assistant', time: { created: 1764752480000 } });
    expect(errorsOf(fromOpencode2(input)).join()).toContain('messages[7]');
  });

  it('rejects an export with no conversation text', () => {
    const input = exported();
    input.messages = [{ id: 'msg_idle', time: { created: 0 }, text: '', type: 'idle' }];
    expect(errorsOf(fromOpencode2(input)).join()).toContain('no user or assistant text');
  });
});

describe('opencode export selection', () => {
  it('uses session export on 2.x and the old command on 1.x', () => {
    expect(opencodeExportArgs('opencode v2.4.4', 'ses_1')).toEqual(['session', 'export', 'ses_1']);
    expect(opencodeExportArgs('v1.18.30', 'ses_1')).toEqual(['export', 'ses_1']);
  });

  it('picks the normalizer from the message shape', () => {
    expect(normalizeOpencodeExport(opencodeExport()).ok).toBe(true);
    expect(normalizeOpencodeExport(JSON.parse(readFileSync(fixture('capture-opencode-2.json'), 'utf8'))).ok).toBe(true);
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
