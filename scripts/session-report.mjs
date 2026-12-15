#!/usr/bin/env node
// Print the session's clock time and retrieval ratio (with a session id), then calibration, status
// counts and hint reliance over the last 7 days. The Orchestrator copies these numbers into
// progress.md. It does not compute them itself.
// Usage: node scripts/session-report.mjs <course-dir> [session-id] [--today YYYY-MM-DD]
// Exit 0 on success, 1 if a file is invalid, 2 on usage or IO error.

import { existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { formatMinutes, sessionTime } from '../templates/shared/src/learner/clock.ts';
import { parseEvidenceFile } from '../templates/shared/src/learner/evidence.ts';
import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { calibration, reliance, retrievalRatio, statusCounts } from '../templates/shared/src/learner/report.ts';
import { parseSession } from '../templates/shared/src/learner/session.ts';
import { parseJson, readOrExit } from './lib/cli.mjs';

const USAGE = 'Usage: node scripts/session-report.mjs <course-dir> [session-id] [--today YYYY-MM-DD]';
const args = process.argv.slice(2);
let today = new Date().toISOString().slice(0, 10);
const at = args.indexOf('--today');
if (at !== -1) {
  today = args[at + 1];
  args.splice(at, 2);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today ?? '')) {
    console.error(USAGE);
    process.exit(2);
  }
}
const [dir, sessionId] = args;
if (!dir) {
  console.error(USAGE);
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

const graphFile = join(dir, 'graph.json');
let nodeIds = [];
let graph = null;
if (existsSync(graphFile)) {
  const json = parseJson(readOrExit(graphFile));
  const parsed = json.ok ? parseGraph(json.value) : json;
  if (!parsed.ok) invalid(graphFile, parsed.errors);
  graph = parsed.value;
  nodeIds = graph.nodes.map((n) => n.id);
}

const evidenceFile = join(dir, 'evidence.jsonl');
const evidence = existsSync(evidenceFile)
  ? parseEvidenceFile(readOrExit(evidenceFile), graph ?? { version: 1, nodes: [], links: [], extracted: {} })
  : { ok: true, value: [] };
if (!evidence.ok) invalid(evidenceFile, evidence.errors);

if (sessionId) {
  const file = join(dir, 'sessions', `${sessionId}.json`);
  const json = parseJson(readOrExit(file));
  const session = json.ok ? parseSession(json.value) : json;
  if (!session.ok) invalid(file, session.errors);
  const time = sessionTime(session.value);
  console.log(`TIME mode=${time.mode} active=${formatMinutes(time.activeMinutes)} wall=${formatMinutes(time.wallMinutes)}`);
  const retrieval = retrievalRatio(session.value);
  console.log(
    `RETRIEVAL ${retrieval.produced}/${retrieval.produced + retrieval.reading} ${retrieval.ratio.toFixed(2)}${retrieval.mostlyReading ? ' MOSTLY-READING' : ''}`,
  );
}

const cal = calibration(evidence.value);
const gap = cal.gap === null ? '—' : cal.gap.toFixed(2);
console.log(`CALIBRATION readings=${cal.readings} gap=${gap}`);
const counts = statusCounts(nodeIds, evidence.value);
console.log(`STATUS taught=${counts.taught} recalled=${counts.recalled} transferred=${counts.transferred} automatic=${counts.automatic}`);
const rel = reliance(evidence.value, today);
console.log(`RELIANCE answers=${rel.answers} hinted=${rel.hinted} given=${rel.given}${rel.heavy ? ' HEAVY' : ''}`);
