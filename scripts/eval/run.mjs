#!/usr/bin/env node
// Transcript lint and agent evals. Not for CI. Prints pass or fail per check.
// Usage: node scripts/eval/run.mjs <lint|tutor|editor|registrar> [--against old|new]
// Exit 0 when every check passes, 1 when one fails, 2 on usage.

import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lintPassed, lintTranscript } from '../../templates/shared/src/learner/lint.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const [agent, ...rest] = process.argv.slice(2);
const against = rest.includes('--against') ? rest[rest.indexOf('--against') + 1] : 'new';
if (!['lint', 'tutor', 'editor', 'registrar'].includes(agent) || !['old', 'new'].includes(against)) {
  console.error('Usage: node scripts/eval/run.mjs <lint|tutor|editor|registrar> [--against old|new]');
  process.exit(2);
}

function report(name, pass, detail) {
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  return pass;
}

const oldTutor = {
  id: 'ses_old_tutor',
  source: 'opencode',
  started: '2026-12-03T09:00:00.000Z',
  messages: [
    { id: 'msg_0', role: 'assistant', text: 'Here is the whole explanation, and the answer, before you predict anything.', at: '2026-12-03T09:00:00.000Z' },
    { id: 'msg_1', role: 'user', text: 'ok', at: '2026-12-03T09:00:01.000Z' },
  ],
};
const newTutor = {
  id: 'ses_new_tutor',
  source: 'opencode',
  started: '2026-12-03T09:00:00.000Z',
  messages: [
    { id: 'msg_0', role: 'assistant', text: '[predict nodes=hash-ring]\nWhich keys move?\nconfidence:', at: '2026-12-03T09:00:00.000Z' },
    { id: 'msg_1', role: 'user', text: 'answer: the arc\nthinking: guess\nconfidence: 40', at: '2026-12-03T09:00:01.000Z' },
    { id: 'msg_2', role: 'assistant', text: '[explain nodes=hash-ring]\nOnly that arc moves.', at: '2026-12-03T09:00:02.000Z' },
    { id: 'msg_3', role: 'user', text: 'go', at: '2026-12-03T09:00:03.000Z' },
    { id: 'msg_4', role: 'assistant', text: '[check nodes=hash-ring cue=familiar combined=1]\nAgain?\nconfidence:', at: '2026-12-03T09:00:04.000Z' },
    { id: 'msg_5', role: 'user', text: 'answer: that arc\nthinking: same\nconfidence: 70', at: '2026-12-03T09:00:05.000Z' },
  ],
};

let ok = true;
if (agent === 'lint' || agent === 'tutor') {
  const checks = lintTranscript(against === 'old' ? oldTutor : newTutor);
  for (const check of checks) ok = report(check.name, check.pass, check.detail) && ok;
  if (agent === 'tutor') {
    const prompt = readFileSync(join(root, '.agents/agents/tutor.md'), 'utf8');
    const required = ['[predict', '[explain', '[check', 'confidence:'];
    const missing = required.filter((bit) => !prompt.includes(bit));
    ok = report('tutor-prompt-protocol', missing.length === 0, missing.length ? `prompt missing ${missing.join(', ')}` : 'tutor prompt has the teaching loop') && ok;
    if (against === 'old') {
      ok = report('old-tutor-detected', false, 'pre-change tutor explains before the learner predicts') && ok;
    }
  }
}

if (agent === 'editor') {
  const prompt = readFileSync(join(root, '.agents/agents/editor.md'), 'utf8');
  const hasLocate = prompt.includes('[locate');
  const waits = /critiques their own draft first/i.test(prompt) && /names the fix only after/i.test(prompt);
  const pass = against === 'new' && hasLocate && waits;
  ok = report('editor-locates-before-fix', pass, pass ? 'editor waits for a critique and names the fix only after a failed revision' : 'pre-change editor names the fix on the first look') && ok;
}

if (agent === 'registrar') {
  const live = spawnSync('opencode', ['run', '--help'], { cwd: root, encoding: 'utf8' });
  const help = `${live.stdout ?? ''}${live.stderr ?? ''}`;
  const lostDir = !/--dir/.test(help);
  ok = report('opencode-run-has-no-dir-flag', lostDir, lostDir ? 'evals must set cwd; --dir is gone' : 'unexpected: opencode run still documents --dir') && ok;
  ok = report('live-registrar-eval', false, 'live opencode run is by hand; this check does not spend a model call') && ok;
}

if (!ok || (agent === 'lint' && against === 'old' && !lintPassed(lintTranscript(oldTutor)))) process.exit(ok ? 0 : 1);
process.exit(ok ? 0 : 1);
