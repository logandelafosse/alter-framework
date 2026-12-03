// File plumbing shared by draft-proposal.mjs and merge-session.mjs.

import { createHash } from 'node:crypto';
import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parseGraph } from '../../templates/shared/src/learner/graph.ts';
import { parseSession } from '../../templates/shared/src/learner/session.ts';
import { argsOrExit, parseJson, readOrExit } from './cli.mjs';

export const EMPTY_GRAPH = { version: 1, nodes: [], links: [], extracted: {} };

// Prints the errors under INVALID and exits 1, or returns when there are none.
export function exitIfInvalid(file, errors) {
  if (errors.length === 0) return;
  console.error(`INVALID: ${file}`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

export function courseArgsOrExit(usage) {
  const [course, id] = argsOrExit(2, usage);
  if (!statSync(course, { throwIfNoEntry: false })?.isDirectory()) {
    console.error(`ERROR: course folder not found: ${course}`);
    process.exit(2);
  }
  return { course, id };
}

// sessions/<id>.json and the SHA-256 of its bytes, as a SessionLog.
export function readSessionLog(course, id) {
  const file = join(course, 'sessions', `${id}.json`);
  const text = readOrExit(file);
  const json = parseJson(text);
  const session = json.ok ? parseSession(json.value) : json;
  if (!session.ok) exitIfInvalid(file, session.errors);
  if (session.value.id !== id) exitIfInvalid(file, [`id: expected "${id}", got "${session.value.id}"`]);
  return { session: session.value, sha256: createHash('sha256').update(text).digest('hex') };
}

// The course graph, or an empty one when the course has none yet.
export function readGraph(course) {
  const file = join(course, 'graph.json');
  if (!existsSync(file)) return EMPTY_GRAPH;
  const json = parseJson(readOrExit(file));
  const graph = json.ok ? parseGraph(json.value) : json;
  if (!graph.ok) exitIfInvalid(file, graph.errors);
  return graph.value;
}
