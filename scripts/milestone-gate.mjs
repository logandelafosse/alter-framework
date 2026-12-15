#!/usr/bin/env node
// Say whether a milestone may be checked off. A line with no Gate:, no valid Level:, an Output:
// file that does not exist, or a Gate: that does not test its Level: is always blocked.
// Usage: node scripts/milestone-gate.mjs <course-dir> <milestone-line>
// Exit 0 when the check is allowed, 1 when it is blocked or a file is invalid, 2 on usage or IO error.

import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseEvidenceFile } from '../templates/shared/src/learner/evidence.ts';
import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { parseMilestoneLine } from '../templates/shared/src/learner/curriculum.ts';
import { levelProblem, milestoneGate, parseGate } from '../templates/shared/src/learner/report.ts';
import { parseJson, readOrExit } from './lib/cli.mjs';

const [dir, ...rest] = process.argv.slice(2);
const line = rest.join(' ');
if (!dir || !line) {
  console.error('Usage: node scripts/milestone-gate.mjs <course-dir> <milestone-line>');
  process.exit(2);
}
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  console.error(`ERROR: not a directory: ${dir}`);
  process.exit(2);
}

function invalid(file, errors) {
  console.error(`INVALID: ${file}`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const emptyGraph = { version: 1, nodes: [], links: [], extracted: {} };
const graphFile = join(dir, 'graph.json');
let graph = emptyGraph;
if (existsSync(graphFile)) {
  const json = parseJson(readOrExit(graphFile));
  const parsed = json.ok ? parseGraph(json.value) : json;
  if (!parsed.ok) invalid(graphFile, parsed.errors);
  graph = parsed.value;
}

const evidenceFile = join(dir, 'evidence.jsonl');
const evidence = existsSync(evidenceFile)
  ? parseEvidenceFile(readOrExit(evidenceFile), graph)
  : { ok: true, value: [] };
if (!evidence.ok) invalid(evidenceFile, evidence.errors);

const meta = parseMilestoneLine(line);
if (!meta.ok) {
  for (const e of meta.errors) console.log(`BLOCKED ${e}`);
  process.exit(1);
}
const output = meta.value.output;
if (output && !existsSync(join(dir, output.path))) {
  console.log(`BLOCKED ${output.path} does not exist`);
  process.exit(1);
}

const needs = parseGate(line);
const level = levelProblem(meta.value, needs);
if (level) {
  console.log(`BLOCKED ${level}`);
  process.exit(1);
}
const gate = milestoneGate(needs, evidence.value);
if (!gate.ok) {
  if (needs.length === 0) console.log('BLOCKED no Gate: on the milestone');
  for (const block of gate.blocked) console.log(`BLOCKED ${block.node} need ${block.need} have ${block.have}`);
  process.exit(1);
}
console.log('ALLOWED');
