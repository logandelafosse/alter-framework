import { describe, expect, it } from 'vitest';
import { lintPassed, lintTranscript } from './lint.ts';
import type { Session } from './types.ts';

function session(texts: string[]): Session {
  return {
    id: 'ses_lint',
    source: 'opencode',
    started: '2026-12-03T09:00:00.000Z',
    messages: texts.map((text, i) => ({
      id: `msg_${i}`,
      role: i % 2 === 0 ? 'assistant' : 'user',
      text,
      at: `2026-12-03T09:00:0${i}.000Z`,
    })),
  };
}

const NEW_TUTOR = [
  '[predict nodes=hash-ring]\nWhich keys move?\n\nAnswer on three lines: answer, thinking, confidence:',
  'answer: the arc\nthinking: guess\nconfidence: 40',
  '[explain nodes=hash-ring]\nOnly the keys on the new arc move.',
  'go',
  '[check nodes=hash-ring cue=familiar combined=1]\nA second node joins. Which keys move?\n\nconfidence:',
  'answer: only its arc\nthinking: same rule\nconfidence: 70',
];

const OLD_TUTOR = [
  'Consistent hashing is a ring. Let me explain the whole thing, including the answer: only some keys move, and here is why in a long lecture that also previews the next three topics and recaps the last one so the learner never has to retrieve anything at all before I give the answer.',
  'ok',
];

describe('lintTranscript', () => {
  it('passes a predict, explain, check transcript', () => {
    const checks = lintTranscript(session(NEW_TUTOR));
    expect(lintPassed(checks)).toBe(true);
  });

  it('fails an old tutor transcript that explains first and never asks for confidence', () => {
    const checks = lintTranscript(session(OLD_TUTOR));
    expect(checks.find((c) => c.name === 'predict-explain-check')?.pass).toBe(false);
    expect(checks.find((c) => c.name === 'thinking-and-confidence-request')?.pass).toBe(false);
    expect(lintPassed(checks)).toBe(false);
  });

  it('fails when the answer arrives before hint 4', () => {
    const checks = lintTranscript(
      session([
        '[predict nodes=hash-ring]\nWhich keys move?\nconfidence:',
        'answer: all of them\nthinking: no\nconfidence: 20',
        '[explain nodes=hash-ring]\nOnly one arc.',
        'go',
        '[check nodes=hash-ring cue=familiar combined=1]\nAgain?\nconfidence:',
        'answer: all\nthinking: still no\nconfidence: 20',
        '[hint 1/4 nodes=hash-ring]\nThe answer is only the new arc.',
        'answer: the arc\nthinking: you said it\nconfidence: 90',
      ]),
    );
    expect(checks.find((c) => c.name === 'hint-ladder-before-answer')?.pass).toBe(false);
  });
});
