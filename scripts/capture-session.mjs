#!/usr/bin/env node
// Capture a finished session's verbatim log into the box as sessions/<id>.json,
// and log its clock time to time.jsonl.
// Usage: node scripts/capture-session.mjs (--opencode <sessionID> | --claude-code <path.jsonl>) --course <course-dir>
// Exit 0 when written, 1 if the log does not normalize to a valid session, 2 on usage or IO error.

import { spawnSync } from 'node:child_process';
import { closeSync, mkdirSync, mkdtempSync, openSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fromClaudeCode, normalizeOpencodeExport, opencodeExportArgs, serializeSession } from '../templates/shared/src/learner/capture.ts';
import { parseSession } from '../templates/shared/src/learner/session.ts';
import { sessionTime } from '../templates/shared/src/learner/clock.ts';
import { graphOrEmpty, parseJson, readOrExit, reportAndExit } from './lib/cli.mjs';
import { logEntries } from './lib/time.mjs';

const USAGE = 'node scripts/capture-session.mjs (--opencode <sessionID> | --claude-code <path.jsonl>) --course <course-dir>';

function usageExit() {
  console.error(`Usage: ${USAGE}`);
  process.exit(2);
}

const flags = {};
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i += 2) {
  const [flag, value] = [argv[i], argv[i + 1]];
  if (!['--opencode', '--claude-code', '--course'].includes(flag) || value === undefined || flag in flags) usageExit();
  flags[flag] = value;
}
const course = flags['--course'];
if (!course || ('--opencode' in flags) === ('--claude-code' in flags)) usageExit();
if (!statSync(course, { throwIfNoEntry: false })?.isDirectory()) {
  console.error(`ERROR: course folder not found: ${course}`);
  process.exit(2);
}

// opencode's stdout goes to a file, not a pipe: given Node's stdio socket,
// `opencode export` exits before flushing and a large export arrives cut off
// (seen with opencode 1.18.30 at 146176 bytes, exit status 0).
function exportOpencode(id) {
  const dir = mkdtempSync(join(tmpdir(), 'alter-capture-'));
  try {
    const out = join(dir, 'export.json');
    const fd = openSync(out, 'w');
    const version = spawnSync('opencode', ['--version'], { encoding: 'utf8' });
    const args = opencodeExportArgs(`${version.stdout ?? ''}${version.stderr ?? ''}`, id);
    let r;
    try {
      r = spawnSync('opencode', args, { stdio: ['ignore', fd, 'pipe'], encoding: 'utf8' });
    } finally {
      closeSync(fd);
    }
    if (r.status !== 0) {
      console.error(`ERROR: opencode ${args.join(' ')} failed${r.error ? `: ${r.error.message}` : ''}`);
      if (r.stderr) console.error(r.stderr.trim());
      process.exit(2);
    }
    return readFileSync(out, 'utf8');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

let normalized;
if ('--opencode' in flags) {
  const json = parseJson(exportOpencode(flags['--opencode']));
  normalized = json.ok ? normalizeOpencodeExport(json.value) : json;
} else {
  normalized = fromClaudeCode(readOrExit(flags['--claude-code']));
}
if (!normalized.ok) reportAndExit('session log', normalized.errors);

// Check the exact bytes about to be written, so an invalid file never lands in the box.
const text = serializeSession(normalized.value);
const checked = parseSession(JSON.parse(text));
const file = join(course, 'sessions', `${normalized.value.id}.json`);
if (!checked.ok) reportAndExit(file, checked.errors);

try {
  mkdirSync(join(course, 'sessions'), { recursive: true });
  writeFileSync(file, text);
} catch (err) {
  console.error(`ERROR: cannot write ${file}: ${err.message}`);
  process.exit(2);
}
console.log(`WROTE: ${file} (${normalized.value.messages.length} messages)`);

// Time the session from its message timestamps (time.jsonl, gitignored).
logEntries(course, [sessionTime(checked.value, undefined, graphOrEmpty(course))]);
