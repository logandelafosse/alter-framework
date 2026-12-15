#!/usr/bin/env node
// Log clock time to a course's time.jsonl.
//
//   --session <id>    time a captured session from its message timestamps
//                     (capture-session.mjs already does this; use it to backfill)
//   --import <file>   append lines a lesson page exported (week-NN.time.jsonl)
//   --manual          time spent outside ALTER, with:
//                       --mode lab|reading|video|mock-exam  --minutes <n>
//                       [--date YYYY-MM-DD] [--nodes a,b] [--note <text>]
//
// Usage: node scripts/log-time.mjs <course-dir> (--session <id> | --import <file> | --manual --mode <m> --minutes <n> [...])
// Exit 0 when logged, 1 if a file or the input is invalid, 2 on usage or IO error.

import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { MANUAL_MODES, localDate, manualTime, parseTimeFile, sessionTime } from '../templates/shared/src/learner/clock.ts';
import { parseSession } from '../templates/shared/src/learner/session.ts';
import { SLUG, isCalendarDate } from '../templates/shared/src/learner/shape.ts';
import { graphOrEmpty, parseJson, readOrExit, reportAndExit } from './lib/cli.mjs';
import { logEntries } from './lib/time.mjs';

const USAGE =
  'node scripts/log-time.mjs <course-dir> (--session <id> | --import <file> | --manual --mode <lab|reading|video|mock-exam> --minutes <n> [--date YYYY-MM-DD] [--nodes a,b] [--note <text>])';

function usageExit(why) {
  if (why) console.error(`ERROR: ${why}`);
  console.error(`Usage: ${USAGE}`);
  process.exit(2);
}

const [course, ...rest] = process.argv.slice(2);
if (!course || course.startsWith('--')) usageExit();
if (!existsSync(course) || !statSync(course).isDirectory()) {
  console.error(`ERROR: course folder not found: ${course}`);
  process.exit(2);
}

const VALUED = ['--session', '--import', '--mode', '--minutes', '--date', '--nodes', '--note'];
const flags = {};
for (let i = 0; i < rest.length; i++) {
  const flag = rest[i];
  if (flag in flags) usageExit(`${flag} given twice`);
  if (flag === '--manual') flags[flag] = true;
  else if (VALUED.includes(flag) && rest[i + 1] !== undefined) flags[flag] = rest[++i];
  else usageExit(`unexpected argument: ${flag}`);
}

const sources = ['--session', '--import', '--manual'].filter((f) => f in flags);
if (sources.length !== 1) usageExit('give exactly one of --session, --import, --manual');
const manualOnly = ['--mode', '--minutes', '--date', '--nodes', '--note'].filter((f) => f in flags);
if (!flags['--manual'] && manualOnly.length) usageExit(`${manualOnly[0]} goes with --manual`);

let entries;
if (flags['--session']) {
  const file = join(course, 'sessions', `${flags['--session']}.json`);
  const json = parseJson(readOrExit(file));
  const session = json.ok ? parseSession(json.value) : json;
  if (!session.ok) reportAndExit(file, session.errors);
  entries = [sessionTime(session.value, undefined, graphOrEmpty(course))];
} else if (flags['--import']) {
  const file = flags['--import'];
  const parsed = parseTimeFile(readOrExit(file));
  if (!parsed.ok) reportAndExit(file, parsed.errors);
  entries = parsed.value;
} else {
  const errors = [];
  const mode = flags['--mode'];
  if (!MANUAL_MODES.includes(mode)) errors.push(`--mode: expected one of ${MANUAL_MODES.join(', ')}`);
  const minutes = Number(flags['--minutes']);
  if (!(flags['--minutes'] !== undefined && Number.isFinite(minutes) && minutes > 0 && minutes <= 1440)) {
    errors.push('--minutes: expected a number of minutes from 1 to 1440');
  }
  const now = new Date().toISOString();
  const date = flags['--date'] ?? localDate(now);
  if (!isCalendarDate(date)) errors.push('--date: expected YYYY-MM-DD');
  const nodes = flags['--nodes'] ? flags['--nodes'].split(',').map((s) => s.trim()) : [];
  if (!nodes.every((n) => SLUG.test(n))) errors.push('--nodes: expected node ids separated by commas');
  if (errors.length) reportAndExit('arguments', errors);
  entries = [manualTime(mode, minutes, date, now, nodes, flags['--note'] ?? null)];
}

logEntries(course, entries);
