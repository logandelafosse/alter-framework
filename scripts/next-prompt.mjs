#!/usr/bin/env node
// Print the next practice prompt tag. The Practice agent runs this instead of choosing
// difficulty itself. A critique prompt adds a second line, FLAW yes|no: whether the worked answer
// the agent shows has a planted flaw. It is never part of the tag.
// Usage: node scripts/next-prompt.mjs <course-dir> [--outcomes success,fail] [--constraints timed,no-reference] [--nodes <id-or-handle>,...] [--today YYYY-MM-DD]
// Exit 0 and print the tag, or NOTHING DUE. Exit 1 if the graph or evidence is invalid. Exit 2 on usage or IO error.

import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseEvidenceFile } from '../templates/shared/src/learner/evidence.ts';
import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { resolveNodeTokens } from '../templates/shared/src/learner/handle.ts';
import { nextPrompt, practiceTag } from '../templates/shared/src/learner/practice.ts';
import { parseJson, readOrExit } from './lib/cli.mjs';

const OUTCOMES = new Set(['success', 'partial', 'fail']);
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function usage() {
  console.error(
    'Usage: node scripts/next-prompt.mjs <course-dir> [--outcomes success,fail] [--constraints timed] [--nodes id,id] [--today YYYY-MM-DD]',
  );
  process.exit(2);
}

function flag(args, name) {
  const i = args.indexOf(name);
  if (i === -1) return null;
  const value = args[i + 1];
  if (!value || value.startsWith('--')) usage();
  return value;
}

const raw = process.argv.slice(2);
if (raw.length < 1 || raw[0].startsWith('--')) usage();
const dir = raw[0];
const rest = raw.slice(1);
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  console.error(`ERROR: not a directory: ${dir}`);
  process.exit(2);
}

function list(name) {
  const value = flag(rest, name);
  if (value === null) return [];
  return value.split(',').filter(Boolean);
}

const outcomes = list('--outcomes');
for (const outcome of outcomes) {
  if (!OUTCOMES.has(outcome)) {
    console.error(`ERROR: unknown outcome ${JSON.stringify(outcome)}`);
    process.exit(2);
  }
}
const constraints = list('--constraints');
for (const name of constraints) {
  if (!SLUG.test(name)) {
    console.error(`ERROR: constraint ${JSON.stringify(name)} is not a slug`);
    process.exit(2);
  }
}
const nodes = list('--nodes');
for (const id of nodes) {
  if (!SLUG.test(id)) {
    console.error(`ERROR: node ${JSON.stringify(id)} is not a slug`);
    process.exit(2);
  }
}
const today = flag(rest, '--today') ?? new Date().toISOString().slice(0, 10);
if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) usage();

function invalid(file, errors) {
  console.error(`INVALID: ${file}`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const graphFile = join(dir, 'graph.json');
if (!existsSync(graphFile)) {
  console.log(`NO GRAPH: ${graphFile} does not exist yet, so nothing has been taught`);
  process.exit(0);
}
const json = parseJson(readOrExit(graphFile));
const graph = json.ok ? parseGraph(json.value) : json;
if (!graph.ok) invalid(graphFile, graph.errors);

const resolved = resolveNodeTokens(nodes, graph.value);
if (!resolved.ok) {
  for (const token of resolved.unknown) console.error(`ERROR: ${token} is not a node or a handle in ${graphFile}`);
  process.exit(2);
}

const evidenceFile = join(dir, 'evidence.jsonl');
const evidence = existsSync(evidenceFile)
  ? parseEvidenceFile(readOrExit(evidenceFile), graph.value)
  : { ok: true, value: [] };
if (!evidence.ok) invalid(evidenceFile, evidence.errors);

const prompt = nextPrompt({
  graph: graph.value,
  evidence: evidence.value,
  today,
  recent: outcomes,
  constraints,
  externalNodes: resolved.ids,
});
if (!prompt) {
  console.log('NOTHING DUE');
  process.exit(0);
}
console.log(practiceTag(prompt));
// The agent follows this line and never copies it into the tag.
if (prompt.flaw !== null) console.log(`FLAW ${prompt.flaw ? 'yes' : 'no'}`);
