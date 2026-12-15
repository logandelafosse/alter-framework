#!/usr/bin/env node
// Validate a curriculum.md against the box schema (docs/box.md).
// Usage: node scripts/check-curriculum.mjs <path>
// Exit 0 if valid, 1 if invalid, 2 on usage or IO error.

import { checkCurriculum } from '../templates/shared/src/learner/curriculum.ts';
import { argsOrExit, readOrExit } from './lib/cli.mjs';

const [file] = argsOrExit(1, 'node scripts/check-curriculum.mjs <path>');
const errors = checkCurriculum(readOrExit(file));

if (errors.length) {
  console.error(`INVALID: ${file}`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`VALID: ${file}`);
