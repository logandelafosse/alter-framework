#!/usr/bin/env node
// Validate a course's time.jsonl (clock time per session, lesson and outside activity).
// Usage: node scripts/check-time.mjs <time.jsonl>
// Exit 0 if valid, 1 if invalid, 2 on usage or IO error.

import { parseTimeFile } from '../templates/shared/src/learner/clock.ts';
import { argsOrExit, readOrExit, reportAndExit } from './lib/cli.mjs';

const [file] = argsOrExit(1, 'node scripts/check-time.mjs <time.jsonl>');
const parsed = parseTimeFile(readOrExit(file));
reportAndExit(file, parsed.ok ? [] : parsed.errors);
