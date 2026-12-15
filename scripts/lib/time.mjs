// Appends clock-time entries to a course's time.jsonl. Shared by log-time.mjs and
// capture-session.mjs, so a captured session is timed without a second step.

import { appendFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { alreadyLogged, formatMinutes, parseTimeFile, serializeTimeEntry } from '../../templates/shared/src/learner/clock.ts';
import { readOrExit, reportAndExit } from './cli.mjs';

export const timeFile = (course) => join(course, 'time.jsonl');

/** Reads and validates time.jsonl. A missing file is an empty log. Exits 1 if invalid. */
export function readTimeLog(course) {
  const file = timeFile(course);
  if (!existsSync(file)) return [];
  const parsed = parseTimeFile(readOrExit(file));
  if (!parsed.ok) reportAndExit(file, parsed.errors);
  return parsed.value;
}

export const describeEntry = (e) => `${e.ref} mode=${e.mode} date=${e.date} active=${formatMinutes(e.activeMinutes)} wall=${formatMinutes(e.wallMinutes)}`;

/** Appends each entry unless its latest line is already identical. Prints LOGGED or SKIPPED per entry. */
export function logEntries(course, entries) {
  const existing = readTimeLog(course);
  const file = timeFile(course);
  for (const e of entries) {
    if (alreadyLogged(existing, e)) {
      console.log(`SKIPPED: ${describeEntry(e)} (already logged)`);
      continue;
    }
    try {
      appendFileSync(file, `${serializeTimeEntry(e)}\n`);
    } catch (err) {
      console.error(`ERROR: cannot write ${file}: ${err.message}`);
      process.exit(2);
    }
    existing.push(e);
    console.log(`LOGGED: ${describeEntry(e)}`);
  }
}
