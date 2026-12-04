#!/usr/bin/env node
// Append evidence lines that an outside tool exported (a lesson quiz, Causer, Consigne)
// to a course's evidence.jsonl. Session evidence is written only by merge-session.mjs.
// Lines already present (same node and source.ref) are skipped, so re-importing is a no-op.
// Usage: node scripts/append-evidence.mjs <course-dir> <lines.jsonl>
// Exit 0 when appended, 1 if the input, graph or evidence is invalid, 2 on usage or IO error.

import { appendFileSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseEvidenceFile } from '../templates/shared/src/learner/evidence.ts';
import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { argsOrExit, parseJson, readOrExit } from './lib/cli.mjs';

const [dir, input] = argsOrExit(2, 'node scripts/append-evidence.mjs <course-dir> <lines.jsonl>');
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  console.error(`ERROR: not a directory: ${dir}`);
  process.exit(2);
}

function invalid(file, errors) {
  console.error(`INVALID: ${file}`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const graphFile = join(dir, 'graph.json');
if (!existsSync(graphFile)) {
  console.error(`ERROR: ${graphFile} does not exist; evidence needs a graph`);
  process.exit(1);
}
const graphJson = parseJson(readOrExit(graphFile));
const graph = graphJson.ok ? parseGraph(graphJson.value) : graphJson;
if (!graph.ok) invalid(graphFile, graph.errors);

const text = readOrExit(input);
const incoming = parseEvidenceFile(text, graph.value);
if (!incoming.ok) invalid(input, incoming.errors);

// Line numbers for errors count non-blank lines in file order, as parseEvidenceFile does.
const lineNumbers = text.split(/\r?\n/).flatMap((raw, i) => (raw.trim() === '' ? [] : [i + 1]));
const sessionLines = incoming.value.flatMap((e, i) =>
  e.source.kind === 'session' ? [`line ${lineNumbers[i]}: source.kind "session" is written only by merge-session.mjs`] : [],
);
if (sessionLines.length) invalid(input, sessionLines);

const evidenceFile = join(dir, 'evidence.jsonl');
const existingText = existsSync(evidenceFile) ? readOrExit(evidenceFile) : '';
const existing = parseEvidenceFile(existingText, graph.value);
if (!existing.ok) invalid(evidenceFile, existing.errors);

const keyOf = (e) => `${e.node}\u0000${e.source.ref}`;
const seen = new Set(existing.value.map(keyOf));
const fresh = [];
for (const e of incoming.value) {
  if (seen.has(keyOf(e))) continue;
  seen.add(keyOf(e));
  fresh.push(e);
}
const skipped = incoming.value.length - fresh.length;

if (fresh.length) {
  const lead = existingText !== '' && !existingText.endsWith('\n') ? '\n' : '';
  try {
    appendFileSync(evidenceFile, lead + fresh.map((e) => `${JSON.stringify(e)}\n`).join(''));
  } catch (err) {
    console.error(`ERROR: cannot write ${evidenceFile}: ${err.message}`);
    process.exit(2);
  }
}
console.log(`APPENDED: ${fresh.length} lines to ${evidenceFile} (${skipped} already present)`);
