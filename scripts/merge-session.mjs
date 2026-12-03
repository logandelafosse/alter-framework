#!/usr/bin/env node
// Apply the Registrar's proposal for one session (sessions/<id>.proposal.json) to graph.json and
// evidence.jsonl, then run check-box on the course. The merge first removes what this session
// contributed before, so running it again changes nothing.
// Usage: node scripts/merge-session.mjs <course-dir> <session-id>
// Nothing is written unless the proposal and the merged files are valid.
// Exit 0 when merged and the box is valid, 1 if anything is invalid, 2 on usage or IO error.

import { spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEvidenceFile } from '../templates/shared/src/learner/evidence.ts';
import { parseGraph, validateGraph } from '../templates/shared/src/learner/graph.ts';
import { mergeProposal, serializeEvidence, serializeGraph } from '../templates/shared/src/learner/merge.ts';
import { parseProposal, validateProposal } from '../templates/shared/src/learner/proposal.ts';
import { courseResolver, parseJson, readOrExit } from './lib/cli.mjs';
import { courseArgsOrExit, exitIfInvalid, readGraph, readSessionLog } from './lib/registrar.mjs';

const { course, id } = courseArgsOrExit('node scripts/merge-session.mjs <course-dir> <session-id>');
const graphFile = join(course, 'graph.json');
const evidenceFile = join(course, 'evidence.jsonl');
const proposalFile = join(course, 'sessions', `${id}.proposal.json`);

const log = readSessionLog(course, id);
const graph = readGraph(course);
const current = existsSync(evidenceFile) ? parseEvidenceFile(readOrExit(evidenceFile), graph) : { ok: true, value: [] };
if (!current.ok) exitIfInvalid(evidenceFile, current.errors);

const json = parseJson(readOrExit(proposalFile));
const proposal = json.ok ? parseProposal(json.value) : json;
if (!proposal.ok) exitIfInvalid(proposalFile, proposal.errors);
exitIfInvalid(proposalFile, validateProposal(proposal.value, log, graph));

const merged = mergeProposal(graph, current.value, proposal.value);
const graphText = serializeGraph(merged.graph);
const evidenceText = serializeEvidence(merged.evidence);

// Check the exact bytes about to be written, with the same parsers the checkers use.
const reparsed = parseGraph(JSON.parse(graphText));
if (!reparsed.ok) exitIfInvalid(`merged ${graphFile}`, reparsed.errors);
exitIfInvalid(`merged ${graphFile}`, validateGraph(reparsed.value, courseResolver(graphFile)));
const evidence = parseEvidenceFile(evidenceText, reparsed.value);
if (!evidence.ok) exitIfInvalid(`merged ${evidenceFile}`, evidence.errors);

try {
  writeFileSync(graphFile, graphText);
  writeFileSync(evidenceFile, evidenceText);
} catch (err) {
  console.error(`ERROR: cannot write the merged box: ${err.message}`);
  process.exit(2);
}
const p = proposal.value;
console.log(`MERGED: ${id} into ${course} (${p.nodes.length} nodes, ${p.links.length} links, ${p.evidence.length} evidence lines)`);

const checkBox = join(dirname(fileURLToPath(import.meta.url)), 'check-box.mjs');
const r = spawnSync(process.execPath, [checkBox, course], { stdio: 'inherit' });
process.exit(r.status ?? 2);
