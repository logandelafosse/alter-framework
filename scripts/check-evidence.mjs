#!/usr/bin/env node
// Validate an evidence.jsonl against the box schema and its course graph.
// Usage: node scripts/check-evidence.mjs <evidence.jsonl> <graph.json>
// Exit 0 if valid, 1 if invalid, 2 on usage or IO error.

import { parseEvidenceFile } from '../templates/shared/src/learner/evidence.ts';
import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { argsOrExit, parseJson, readOrExit, reportAndExit } from './lib/cli.mjs';

const [file, graphFile] = argsOrExit(2, 'node scripts/check-evidence.mjs <evidence.jsonl> <graph.json>');

const text = readOrExit(file);
const json = parseJson(readOrExit(graphFile));
const graph = json.ok ? parseGraph(json.value) : json;
if (!graph.ok) reportAndExit(file, graph.errors.map((e) => `graph ${graphFile}: ${e}`));

const evidence = parseEvidenceFile(text, graph.value);
reportAndExit(file, evidence.ok ? [] : evidence.errors);
