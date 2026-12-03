#!/usr/bin/env node
// Write the Registrar's starting point for one captured session: sessions/<id>.proposal.draft.json.
// Every answer the session protocol states is pre-filled. The Registrar fills each null and replaces
// each "new:<slug>" id, saves the result as sessions/<id>.proposal.json and runs merge-session.mjs.
// Usage: node scripts/draft-proposal.mjs <course-dir> <session-id>
// Prints UP-TO-DATE and writes nothing when graph.json already holds this exact log.
// Exit 0 on success, 1 if the session or graph is invalid, 2 on usage or IO error.

import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { draftProposal } from '../templates/shared/src/learner/proposal.ts';
import { courseArgsOrExit, readGraph, readSessionLog } from './lib/registrar.mjs';

const { course, id } = courseArgsOrExit('node scripts/draft-proposal.mjs <course-dir> <session-id>');
const log = readSessionLog(course, id);
const graph = readGraph(course);

if (graph.extracted[id]?.sha256 === log.sha256) {
  console.log(`UP-TO-DATE: ${id} is already in ${join(course, 'graph.json')} with this log's hash`);
  process.exit(0);
}

const now = new Date();
const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
const draft = draftProposal(log, graph, today);

const file = join(course, 'sessions', `${id}.proposal.draft.json`);
try {
  writeFileSync(file, `${JSON.stringify(draft, null, 2)}\n`);
} catch (err) {
  console.error(`ERROR: cannot write ${file}: ${err.message}`);
  process.exit(2);
}

const blanks = draft.nodes.filter((n) => n.kind === null || n.statement === null || n.id.startsWith('new:'));
console.log(`WROTE: ${file}`);
console.log(`  ${draft.evidence.length} evidence entries need an outcome`);
console.log(`  ${blanks.length} nodes need a kind and a statement${blanks.length ? `: ${blanks.map((n) => n.id).join(', ')}` : ''}`);
