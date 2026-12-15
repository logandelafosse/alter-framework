#!/usr/bin/env node
// Print each node of a course's graph with its status, as status() computes it from evidence.jsonl.
// One line per node, in graph order: "<handle> <node-id> <status>". Tags name the node by its handle. A course with no evidence yet is all taught.
// Usage: node scripts/status.mjs <course-dir>
// Exit 0 on success (also when the course has no graph.json yet), 1 if the graph or evidence is
// invalid, 2 on usage or IO error.

import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseEvidenceFile } from '../templates/shared/src/learner/evidence.ts';
import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { handle } from '../templates/shared/src/learner/handle.ts';
import { status } from '../templates/shared/src/learner/status.ts';
import { argsOrExit, parseJson, readOrExit } from './lib/cli.mjs';

const [dir] = argsOrExit(1, 'node scripts/status.mjs <course-dir>');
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
  console.log(`NO GRAPH: ${graphFile} does not exist yet, so nothing has been taught`);
  process.exit(0);
}
const json = parseJson(readOrExit(graphFile));
const graph = json.ok ? parseGraph(json.value) : json;
if (!graph.ok) invalid(graphFile, graph.errors);

const evidenceFile = join(dir, 'evidence.jsonl');
const evidence = existsSync(evidenceFile) ? parseEvidenceFile(readOrExit(evidenceFile), graph.value) : { ok: true, value: [] };
if (!evidence.ok) invalid(evidenceFile, evidence.errors);

for (const node of graph.value.nodes) console.log(`${handle(node.id)} ${node.id} ${status(node.id, evidence.value)}`);
