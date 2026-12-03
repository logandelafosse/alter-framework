// Shared plumbing for the box checkers: arguments, file reads and the
// exit convention (0 valid, 1 invalid, 2 usage or IO error).

import { readFileSync } from 'node:fs';

export function argsOrExit(count, usage) {
  const args = process.argv.slice(2);
  if (args.length < count) {
    console.error(`Usage: ${usage}`);
    process.exit(2);
  }
  return args;
}

export function readOrExit(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch (err) {
    console.error(`ERROR: cannot read ${file}: ${err.message}`);
    process.exit(2);
  }
}

// Returns { ok: true, value } or { ok: false, errors } like the learner parsers.
export function parseJson(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (err) {
    return { ok: false, errors: [`invalid JSON: ${err.message}`] };
  }
}

export function reportAndExit(file, errors) {
  if (errors.length) {
    console.error(`INVALID: ${file}`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`VALID: ${file}`);
  process.exit(0);
}
