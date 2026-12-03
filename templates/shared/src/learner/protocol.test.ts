import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { asksForAnswer, parseLearnerAnswer, parseTutorTag, readSession } from './protocol.ts';
import { parseSession } from './session.ts';
import type { Session } from './types.ts';

function tagOf(text: string) {
  const r = parseTutorTag(text);
  if (!r.ok) throw new Error(`expected a tag, got errors: ${r.errors.join('; ')}`);
  if (r.value === null) throw new Error(`expected a tag on the first line of ${JSON.stringify(text)}`);
  return r.value;
}

function tagErrors(text: string): string {
  const r = parseTutorTag(text);
  if (r.ok) throw new Error(`expected parseTutorTag to fail on ${JSON.stringify(text)}`);
  return r.errors.join('\n');
}

function answerOf(text: string) {
  const r = parseLearnerAnswer(text);
  if (!r.ok) throw new Error(`expected an answer, got errors: ${r.errors.join('; ')}`);
  return r.value;
}

function answerErrors(text: string): string {
  const r = parseLearnerAnswer(text);
  if (r.ok) throw new Error(`expected parseLearnerAnswer to fail on ${JSON.stringify(text)}`);
  return r.errors.join('\n');
}

describe('parseTutorTag', () => {
  it('reads a predict tag with a known node and a new one', () => {
    expect(tagOf('[predict nodes=hash-ring,new:node-owns-arc]\nWhat moves?')).toEqual({
      kind: 'predict',
      nodes: [
        { id: 'hash-ring', isNew: false },
        { id: 'node-owns-arc', isNew: true },
      ],
    });
  });

  it('reads explain and probe tags', () => {
    expect(tagOf('[explain nodes=a]')).toEqual({ kind: 'explain', nodes: [{ id: 'a', isNew: false }] });
    expect(tagOf('[probe nodes=new:b]')).toEqual({ kind: 'probe', nodes: [{ id: 'b', isNew: true }] });
  });

  it('reads a check tag, with no constraint by default', () => {
    expect(tagOf('[check nodes=a cue=familiar combined=1]\nApply it.')).toEqual({
      kind: 'check',
      nodes: [{ id: 'a', isNew: false }],
      cue: 'familiar',
      combined: 1,
      constraint: null,
    });
  });

  it('reads a practice tag with a constraint, in any key order', () => {
    expect(tagOf('[practice constraint=timed combined=2 cue=new nodes=a,b]')).toEqual({
      kind: 'practice',
      nodes: [
        { id: 'a', isNew: false },
        { id: 'b', isNew: false },
      ],
      cue: 'new',
      combined: 2,
      constraint: 'timed',
    });
  });

  it('reads the hint step and total', () => {
    expect(tagOf('[hint 2/4 nodes=a]')).toEqual({ kind: 'hint', step: 2, total: 4, nodes: [{ id: 'a', isNew: false }] });
  });

  it('reads the Editor and Roommate tags, which need no nodes', () => {
    expect(tagOf('[locate]')).toEqual({ kind: 'locate', nodes: [] });
    expect(tagOf('[revise nodes=a]')).toEqual({ kind: 'revise', nodes: [{ id: 'a', isNew: false }] });
    expect(tagOf('[map]')).toEqual({ kind: 'map', nodes: [] });
  });

  it('allows spaces around the tag line', () => {
    expect(tagOf('  [explain nodes=a]  \nbody').kind).toBe('explain');
  });

  it('returns null when the first line is not a tag', () => {
    expect(parseTutorTag('That is the session. See you tomorrow.')).toEqual({ ok: true, value: null });
    expect(parseTutorTag('Hello\n[predict nodes=a]')).toEqual({ ok: true, value: null });
    expect(parseTutorTag('')).toEqual({ ok: true, value: null });
  });

  it('rejects an unknown kind', () => {
    expect(tagErrors('[lecture nodes=a]')).toContain('unknown kind "lecture"');
  });

  it('rejects a teaching tag without nodes', () => {
    expect(tagErrors('[predict]')).toContain('missing nodes=');
    expect(tagErrors('[check cue=new combined=1]')).toContain('missing nodes=');
  });

  it('rejects node ids that break the slug rule', () => {
    expect(tagErrors('[explain nodes=Hash_Ring]')).toContain('"Hash_Ring"');
    expect(tagErrors('[explain nodes=a,,b]')).toContain('""');
    expect(tagErrors('[explain nodes=new:]')).toContain('"new:"');
    expect(tagErrors('[explain nodes=other-course:a]')).toContain('"other-course:a"');
  });

  it('rejects a node named twice', () => {
    expect(tagErrors('[explain nodes=a,a]')).toContain('"a" twice');
  });

  it('rejects a check without cue or combined', () => {
    expect(tagErrors('[check nodes=a combined=1]')).toContain('missing cue=');
    expect(tagErrors('[check nodes=a cue=new]')).toContain('missing combined=');
  });

  it('rejects a bad cue or combined', () => {
    expect(tagErrors('[check nodes=a cue=easy combined=1]')).toContain('cue');
    expect(tagErrors('[check nodes=a cue=new combined=0]')).toContain('combined');
    expect(tagErrors('[check nodes=a cue=new combined=1.5]')).toContain('combined');
  });

  it('rejects a key the kind does not take', () => {
    expect(tagErrors('[predict nodes=a cue=new]')).toContain('unknown key "cue"');
    expect(tagErrors('[locate constraint=timed]')).toContain('unknown key "constraint"');
  });

  it('rejects a key given twice or a token that is not key=value', () => {
    expect(tagErrors('[explain nodes=a nodes=b]')).toContain('duplicate key "nodes"');
    expect(tagErrors('[explain nodes=a, b]')).toContain('"b"');
  });

  it('rejects a hint without a step, off the ladder, or past it', () => {
    expect(tagErrors('[hint nodes=a]')).toContain('<step>/4');
    expect(tagErrors('[hint 2/5 nodes=a]')).toContain('/4');
    expect(tagErrors('[hint 0/4 nodes=a]')).toContain('step');
    expect(tagErrors('[hint 5/4 nodes=a]')).toContain('step');
  });

  it('is strict about case in tags, which the Tutor writes', () => {
    expect(tagErrors('[Predict nodes=a]')).toContain('unknown kind "Predict"');
  });
});

describe('asksForAnswer', () => {
  it('is true for turns the learner answers, and false for explanations and the full answer', () => {
    expect(asksForAnswer(tagOf('[predict nodes=a]'))).toBe(true);
    expect(asksForAnswer(tagOf('[check nodes=a cue=new combined=1]'))).toBe(true);
    expect(asksForAnswer(tagOf('[practice nodes=a cue=new combined=1]'))).toBe(true);
    expect(asksForAnswer(tagOf('[probe nodes=a]'))).toBe(true);
    expect(asksForAnswer(tagOf('[hint 3/4 nodes=a]'))).toBe(true);
    expect(asksForAnswer(tagOf('[hint 4/4 nodes=a]'))).toBe(false);
    expect(asksForAnswer(tagOf('[explain nodes=a]'))).toBe(false);
    expect(asksForAnswer(tagOf('[locate]'))).toBe(false);
  });
});

describe('parseLearnerAnswer', () => {
  it('reads the three lines', () => {
    expect(answerOf('answer: few keys\nthinking: only one arc changes\nconfidence: 60')).toEqual({
      answer: 'few keys',
      thinking: 'only one arc changes',
      confidence: 60,
      missing: [],
    });
  });

  it('is lenient about case, spacing, order and CRLF', () => {
    expect(answerOf('  Confidence :  0\r\nTHINKING:guess\r\n Answer :   no idea  ')).toEqual({
      answer: 'no idea',
      thinking: 'guess',
      confidence: 0,
      missing: [],
    });
  });

  it('keeps continuation lines of an answer or thinking', () => {
    const r = answerOf('answer: first line\nsecond line\nthinking: a\nb\nconfidence: 100');
    expect(r.answer).toBe('first line\nsecond line');
    expect(r.thinking).toBe('a\nb');
    expect(r.confidence).toBe(100);
  });

  it('ignores text before the first field and after the confidence line', () => {
    const r = answerOf('Hmm, let me think.\nanswer: x\nthinking: y\nconfidence: 40\n(not sure)');
    expect(r).toEqual({ answer: 'x', thinking: 'y', confidence: 40, missing: [] });
  });

  it('reports each missing field', () => {
    expect(answerOf('answer: x').missing).toEqual(['thinking', 'confidence']);
    expect(answerOf('What does arc mean?')).toEqual({
      answer: null,
      thinking: null,
      confidence: null,
      missing: ['answer', 'thinking', 'confidence'],
    });
  });

  it('treats an empty field as missing', () => {
    expect(answerOf('answer: x\nthinking:   \nconfidence:').missing).toEqual(['thinking', 'confidence']);
  });

  it('rejects a confidence that is not a whole number from 0 to 100', () => {
    for (const bad of ['70%', '7.5', '-5', '101', 'high', '70 or so']) {
      expect(answerErrors(`answer: x\nthinking: y\nconfidence: ${bad}`)).toContain('confidence');
    }
  });

  it('rejects a field given twice, which would mean guessing which one counts', () => {
    expect(answerErrors('answer: x\nanswer: y\nthinking: z\nconfidence: 5')).toContain('answer');
  });
});

const msg = (id: string, role: 'user' | 'assistant', text: string) => ({ id, role, text, at: '2026-12-03T09:00:00.000Z' });

function session(...messages: ReturnType<typeof msg>[]): Session {
  return { id: 'ses_t', source: 'opencode', started: '2026-12-03T09:00:00.000Z', messages };
}

describe('readSession', () => {
  it('pairs each tagged turn with the learner reply that follows it', () => {
    const s = session(
      msg('m1', 'user', 'teach me hashing'),
      msg('m2', 'assistant', '[predict nodes=new:a]\nGuess?'),
      msg('m3', 'user', 'answer: x\nthinking: y\nconfidence: 50'),
      msg('m4', 'assistant', '[explain nodes=new:a]\nOne step.'),
      msg('m5', 'user', 'go'),
      msg('m6', 'assistant', '[check nodes=new:a cue=familiar combined=1]\nApply it.'),
    );
    const r = readSession(s);
    expect(r.errors).toEqual([]);
    expect(r.untagged).toEqual([]);
    expect(r.exchanges.map((e) => [e.turn.id, e.tag.kind, e.reply?.id ?? null])).toEqual([
      ['m2', 'predict', 'm3'],
      ['m4', 'explain', 'm5'],
      ['m6', 'check', null],
    ]);
    expect(r.exchanges[0].answer).toEqual({ answer: 'x', thinking: 'y', confidence: 50, missing: [] });
  });

  it('parses an answer only where the turn asks for one', () => {
    const r = readSession(
      session(msg('m1', 'assistant', '[explain nodes=a]\nStep.'), msg('m2', 'user', 'answer: stray\nthinking: t\nconfidence: 9')),
    );
    expect(r.exchanges[0].answer).toBeNull();
  });

  it('keeps a reply with missing fields, and says which', () => {
    const r = readSession(session(msg('m1', 'assistant', '[check nodes=a cue=new combined=1]\nQ'), msg('m2', 'user', 'answer: x')));
    expect(r.errors).toEqual([]);
    expect(r.exchanges[0].answer?.missing).toEqual(['thinking', 'confidence']);
  });

  it('pairs a turn only with the message right after it', () => {
    const r = readSession(
      session(
        msg('m1', 'assistant', '[predict nodes=a]\nQ'),
        msg('m2', 'assistant', '[explain nodes=a]\nStep.'),
        msg('m3', 'user', 'go'),
        msg('m4', 'user', 'answer: late\nthinking: t\nconfidence: 1'),
      ),
    );
    expect(r.exchanges.map((e) => e.reply?.id ?? null)).toEqual([null, 'm3']);
  });

  it('lists untagged assistant turns, such as a closing message', () => {
    const r = readSession(session(msg('m1', 'assistant', '[explain nodes=a]\nStep.'), msg('m2', 'user', 'go'), msg('m3', 'assistant', 'Done for today.')));
    expect(r.untagged).toEqual(['m3']);
    expect(r.errors).toEqual([]);
  });

  it('reports a malformed tag or answer with its message id, and keeps reading', () => {
    const r = readSession(
      session(
        msg('m1', 'assistant', '[check nodes=a cue=sometimes combined=1]\nQ'),
        msg('m2', 'user', 'answer: x\nthinking: y\nconfidence: 50'),
        msg('m3', 'assistant', '[predict nodes=b]\nQ'),
        msg('m4', 'user', 'answer: x\nthinking: y\nconfidence: lots'),
        msg('m5', 'assistant', '[explain nodes=b]\nStep.'),
      ),
    );
    expect(r.errors.some((e) => e.startsWith('m1: ') && e.includes('cue'))).toBe(true);
    expect(r.errors.some((e) => e.startsWith('m4: ') && e.includes('confidence'))).toBe(true);
    expect(r.exchanges.map((e) => [e.turn.id, e.reply?.id ?? null, e.answer])).toEqual([
      ['m3', 'm4', null],
      ['m5', null, null],
    ]);
  });
});

describe('the committed sample Tutor session', () => {
  const file = new URL('../../../../scripts/fixtures/session-valid-tutor-loop.json', import.meta.url);
  const parsed = parseSession(JSON.parse(readFileSync(file, 'utf8')));
  if (!parsed.ok) throw new Error(parsed.errors.join('; '));
  const reading = readSession(parsed.value);

  it('reads cleanly, with only the closing turn untagged', () => {
    expect(reading.errors).toEqual([]);
    expect(reading.untagged).toEqual([parsed.value.messages.at(-1)!.id]);
  });

  it('runs predict, then explain, then check on every step', () => {
    const steps: string[][] = [];
    for (const e of reading.exchanges) {
      if (e.tag.kind === 'predict') steps.push([]);
      steps.at(-1)?.push(e.tag.kind);
    }
    expect(steps.length).toBe(3);
    expect(reading.exchanges[0].tag.kind).toBe('predict');
    for (const kinds of steps) {
      expect(kinds.indexOf('explain')).toBeGreaterThan(0);
      expect(kinds.indexOf('check')).toBeGreaterThan(kinds.indexOf('explain'));
    }
  });

  it('climbs the whole hint ladder once, in order', () => {
    const hints = reading.exchanges.flatMap((e) => (e.tag.kind === 'hint' ? [e.tag.step] : []));
    expect(hints).toEqual([1, 2, 3, 4]);
  });

  it('has an answer with thinking and confidence after every turn that asks for one', () => {
    const asking = reading.exchanges.filter((e) => asksForAnswer(e.tag));
    expect(asking.length).toBeGreaterThan(0);
    for (const e of asking) {
      expect(e.reply, `reply to ${e.turn.id}`).not.toBeNull();
      expect(e.answer?.missing, `answer to ${e.turn.id}`).toEqual([]);
    }
  });
});
