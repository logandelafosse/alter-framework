import type { Session } from './types.ts';
import { asksForAnswer, readSession } from './protocol.ts';

export interface LintCheck {
  name: string;
  pass: boolean;
  detail: string;
}

const WORD_CAP = 80;

function wordsAfterTag(text: string): number {
  const body = text.split(/\r?\n/).slice(1).join(' ');
  return body.trim() === '' ? 0 : body.trim().split(/\s+/).length;
}

function sharesNode(a: { id: string }[], b: { id: string }[]): boolean {
  const ids = new Set(a.map((n) => n.id));
  return b.some((n) => ids.has(n.id));
}

export function lintTranscript(session: Session): LintCheck[] {
  const reading = readSession(session);
  const checks: LintCheck[] = [];

  const steps: string[] = [];
  let phase: 'need-predict' | 'need-explain' | 'need-check' = 'need-predict';
  for (const exchange of reading.exchanges) {
    const kind = exchange.tag.kind;
    if (kind !== 'predict' && kind !== 'explain' && kind !== 'check') continue;
    if (phase === 'need-predict' && kind === 'predict') phase = 'need-explain';
    else if (phase === 'need-explain' && kind === 'explain' && sharesNode(exchange.tag.nodes, reading.exchanges.find((e) => e.tag.kind === 'predict')?.tag.nodes ?? exchange.tag.nodes)) {
      phase = 'need-check';
    } else if (phase === 'need-check' && kind === 'check') {
      phase = 'need-predict';
    } else {
      steps.push(`${exchange.turn.id}: expected ${phase.replace('need-', '')}, got ${kind}`);
    }
  }
  if (phase !== 'need-predict') steps.push(`session ended during ${phase.replace('need-', '')}`);
  checks.push({
    name: 'predict-explain-check',
    pass: steps.length === 0 && reading.exchanges.some((e) => e.tag.kind === 'check'),
    detail: steps.length ? steps.join('; ') : 'every step is predict, then explain, then check',
  });

  const missingRequest = reading.exchanges
    .filter((e) => asksForAnswer(e.tag) && !/confidence:/i.test(e.turn.text))
    .map((e) => e.turn.id);
  checks.push({
    name: 'thinking-and-confidence-request',
    pass: missingRequest.length === 0 && reading.exchanges.some((e) => asksForAnswer(e.tag)),
    detail: missingRequest.length ? `missing confidence request on ${missingRequest.join(', ')}` : 'every answer turn asks for thinking and confidence',
  });

  let hintStep = 0;
  const earlyAnswer: string[] = [];
  for (const exchange of reading.exchanges) {
    if (exchange.tag.kind !== 'hint') continue;
    if (exchange.tag.step !== hintStep + 1) earlyAnswer.push(`${exchange.turn.id}: hint ${exchange.tag.step} skips from ${hintStep}`);
    hintStep = exchange.tag.step;
    if (exchange.tag.step < 4 && /the answer is/i.test(exchange.turn.text)) {
      earlyAnswer.push(`${exchange.turn.id}: answer before hint 4/4`);
    }
  }
  checks.push({
    name: 'hint-ladder-before-answer',
    pass: earlyAnswer.length === 0,
    detail: earlyAnswer.length ? earlyAnswer.join('; ') : 'no answer before the hint ladder is exhausted',
  });

  const long = reading.exchanges.filter((e) => wordsAfterTag(e.turn.text) > WORD_CAP).map((e) => e.turn.id);
  checks.push({
    name: 'turn-length-cap',
    pass: long.length === 0,
    detail: long.length ? `over ${WORD_CAP} words: ${long.join(', ')}` : `every turn is ${WORD_CAP} words or fewer after the tag`,
  });

  return checks;
}

export function lintPassed(checks: readonly LintCheck[]): boolean {
  return checks.every((check) => check.pass);
}
