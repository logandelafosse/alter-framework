#!/usr/bin/env node
// Validate a graph.json against the box schema.
// A link endpoint "<course>:<node-id>" resolves against ../<course>/graph.json,
// next to this graph's course folder.
// Usage: node scripts/check-graph.mjs <graph.json>
// Exit 0 if valid, 1 if invalid, 2 on usage or IO error.

import { parseGraph, validateGraph } from '../templates/shared/src/learner/graph.ts';
import { argsOrExit, courseResolver, parseJson, readOrExit, reportAndExit } from './lib/cli.mjs';

const [file] = argsOrExit(1, 'node scripts/check-graph.mjs <graph.json>');

const json = parseJson(readOrExit(file));
if (!json.ok) reportAndExit(file, json.errors);
const graph = parseGraph(json.value);
if (!graph.ok) reportAndExit(file, graph.errors);

reportAndExit(file, validateGraph(graph.value, courseResolver(file)));
