#!/usr/bin/env node
// Print clock time for a course: the total, per mode and per ISO week. Counts the latest
// line for each ref in time.jsonl. The Orchestrator copies these lines into progress.md.
// Usage: node scripts/time-report.mjs <course-dir>
// Exit 0 on success, 1 if time.jsonl is invalid, 2 on usage or IO error.

import { existsSync, statSync } from 'node:fs';
import { formatMinutes, timeReport } from '../templates/shared/src/learner/clock.ts';
import { argsOrExit } from './lib/cli.mjs';
import { readTimeLog } from './lib/time.mjs';

const [dir] = argsOrExit(1, 'node scripts/time-report.mjs <course-dir>');
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  console.error(`ERROR: not a directory: ${dir}`);
  process.exit(2);
}

const line = (label, t) =>
  `${label} active=${formatMinutes(t.activeMinutes)} wall=${formatMinutes(t.wallMinutes)} entries=${t.entries}`;

const report = timeReport(readTimeLog(dir));
console.log(line('TIME total', report.total));
for (const [mode, t] of report.byMode) console.log(line(`MODE ${mode}`, t));
for (const [week, t] of report.byWeek) console.log(line(`WEEK ${week}`, t));
