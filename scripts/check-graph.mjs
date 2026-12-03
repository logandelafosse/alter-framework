#!/usr/bin/env node
// Validate a graph.json against the box schema.
// A link endpoint "<course>:<node-id>" resolves against ../<course>/graph.json,
// next to this graph's course folder.
// Usage: node scripts/check-graph.mjs <graph.json>
// Exit 0 if valid, 1 if invalid, 2 on usage or IO error.

import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseGraph, validateGraph } from '../templates/shared/src/learner/graph.ts';
import { argsOrExit, parseJson, readOrExit, reportAndExit } from './lib/cli.mjs';

const [file] = argsOrExit(1, 'node scripts/check-graph.mjs <graph.json>');

const json = parseJson(readOrExit(file));
if (!json.ok) reportAndExit(file, json.errors);
const graph = parseGraph(json.value);
if (!graph.ok) reportAndExit(file, graph.errors);

const coursesDir = dirname(dirname(resolve(file)));
function courseNodeIds(course) {
  let text;
  try {
    text = readFileSync(join(coursesDir, course, 'graph.json'), 'utf8');
  } catch {
    return undefined;
  }
  const other = parseJson(text);
  const parsed = other.ok ? parseGraph(other.value) : other;
  return parsed.ok ? new Set(parsed.value.nodes.map((n) => n.id)) : undefined;
}

reportAndExit(file, validateGraph(graph.value, courseNodeIds));
