#!/usr/bin/env node
// Transcript lint and agent evals. Not for CI.
// Usage: node scripts/eval/run.mjs <lint|tutor|editor|registrar> [--against old|new] [--live]
// Prints PASS or FAIL per check. Exit 0 if every check passes, 1 if one fails, 2 on usage.
// --live calls `opencode run` in this repo. OpenCode 2 has no --dir flag, so cwd is the repo.

import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { citesOnlyExistingMessages, editorLocatesWithoutFix, reusesExpectedNodes, tagsAreOpaque } from '../../templates/shared/src/learner/eval-checks.ts';
import { lintTranscript } from '../../templates/shared/src/learner/lint.ts';
import { parseSession } from '../../templates/shared/src/learner/session.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const agent = args[0];
const against = args.includes('--against') ? args[args.indexOf('--against') + 1] : 'new';
const live = args.includes('--live');
if (!['lint', 'tutor', 'editor', 'registrar'].includes(agent) || !['old', 'new'].includes(against)) {
  console.error('Usage: node scripts/eval/run.mjs <lint|tutor|editor|registrar> [--against old|new] [--live]');
  process.exit(2);
}

function report(name, pass, detail) {
  console.log(`${pass ? 'PASS' : 'FAIL'} ${name}: ${detail}`);
  return pass;
}

function read(path) {
  return readFileSync(join(root, path), 'utf8');
}

function session(name) {
  const json = JSON.parse(read(`scripts/eval/fixtures/${name}.json`));
  const parsed = parseSession(json);
  if (!parsed.ok) throw new Error(parsed.errors.join('; '));
  return parsed.value;
}

let ok = true;

if (agent === 'lint' || agent === 'tutor') {
  const fixture = against === 'old' ? null : session('conceptual-handles');
  const checks = fixture
    ? lintTranscript(fixture)
    : [{ name: 'old-tutor-prompt', pass: false, detail: 'not a protocol transcript' }];
  if (against === 'old') {
    const prompt = read('scripts/eval/fixtures/old-tutor.md');
    const missing = ['[predict', '[explain', '[check', 'confidence:'].filter((bit) => !prompt.includes(bit));
    ok = report('tutor-prompt-protocol', missing.length === 0, missing.length ? `pre-change prompt lacks ${missing.join(', ')}` : 'old prompt unexpectedly has the protocol') && ok;
    const opaque = tagsAreOpaque(session('conceptual'));
    ok = report('tags-are-opaque', opaque.pass, opaque.detail) && ok;
  } else {
    for (const check of checks) ok = report(check.name, check.pass, check.detail) && ok;
    const prompt = read('.agents/agents/tutor.md');
    const missing = ['[predict', '[explain', '[check', 'confidence:', 'handle', 'new:<n>'].filter((bit) => !prompt.includes(bit));
    ok = report('tutor-prompt-protocol', missing.length === 0, missing.length ? `prompt missing ${missing.join(', ')}` : 'tutor prompt has the teaching loop') && ok;
    const opaque = tagsAreOpaque(fixture);
    ok = report('tags-are-opaque', opaque.pass, opaque.detail) && ok;
  }
}

if (agent === 'editor') {
  const prompt = read(against === 'old' ? 'scripts/eval/fixtures/old-editor.md' : '.agents/agents/editor.md');
  const located = prompt.includes('[locate') && /names the fix only after/i.test(prompt);
  const check = editorLocatesWithoutFix(
    against === 'old' ? prompt : '[locate nodes=unsupported-claim]\nThe second paragraph asserts the claim with no source.',
    against === 'old' ? ['passage'] : ['second paragraph', 'no source'],
  );
  ok = report('editor-locates-before-fix', against === 'new' && located && check.pass, against === 'new' ? check.detail : 'pre-change editor names the change in the first turn') && ok;
}

if (agent === 'registrar') {
  const expected = {
    conceptual: 'new:key-movement',
    skill: 'new:subnet-for-host-count',
    'cross-course': 'new:key-movement',
  };
  for (const name of Object.keys(expected)) {
    const raw = JSON.parse(read(`scripts/eval/fixtures/${name}.json`));
    const dir = mkdtempSync(join(tmpdir(), 'alter-eval-'));
    mkdirSync(join(dir, 'sessions'));
    writeFileSync(join(dir, 'graph.json'), '{"version":1,"nodes":[],"links":[],"extracted":{}}\n');
    writeFileSync(join(dir, 'sessions', `${raw.id}.json`), JSON.stringify(raw));
    const drafted = spawnSync(process.execPath, [join(root, 'scripts/draft-proposal.mjs'), dir, raw.id], { encoding: 'utf8' });
    if (drafted.status !== 0) {
      ok = report(`${name}-draft`, false, (drafted.stderr || drafted.stdout || '').trim()) && ok;
      continue;
    }
    const proposal = JSON.parse(readFileSync(join(dir, 'sessions', `${raw.id}.proposal.draft.json`), 'utf8'));
    const cited = citesOnlyExistingMessages(raw.messages.map((m) => m.id), proposal);
    const reused = reusesExpectedNodes([expected[name]], proposal);
    ok = report(`${name}-cites-log`, cited.pass, cited.detail) && ok;
    ok = report(`${name}-reuses-node`, reused.pass, reused.detail) && ok;
  }
  if (!live) {
    ok = report('live-registrar', false, 'pass --live to run the Registrar through opencode run; OpenCode 2 has no --dir, so the runner sets cwd') && ok;
  } else {
    const run = spawnSync('opencode', ['run', '--agent', 'registrar', '--format', 'json', 'Say ready.'], {
      cwd: root,
      encoding: 'utf8',
      timeout: 180000,
    });
    ok = report('live-registrar', run.status === 0, run.status === 0 ? 'opencode run exited 0' : `opencode run failed: ${(run.stderr || run.stdout || run.error || '').toString().slice(0, 240)}`) && ok;
  }
}

process.exit(ok ? 0 : 1);
