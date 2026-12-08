#!/usr/bin/env node
// Validate a whole course folder: run every checker that applies to the
// files present (curriculum, library, graph, evidence, time, lessons/week-NN.json,
// scenarios/*.json, sessions/*.json except Registrar proposals and their drafts).
// Usage: node scripts/check-box.mjs <course-dir>
// Exit 0 if valid, 1 if any file is invalid, 2 on usage or IO error.

import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { argsOrExit } from './lib/cli.mjs';

const [dir] = argsOrExit(1, 'node scripts/check-box.mjs <course-dir>');
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  console.error(`ERROR: not a directory: ${dir}`);
  process.exit(2);
}

const here = dirname(fileURLToPath(import.meta.url));
const path = (name) => join(dir, name);
const has = (name) => existsSync(path(name));

const runs = [];
if (has('curriculum.md')) runs.push(['check-curriculum.mjs', path('curriculum.md')]);
if (has('library.md')) runs.push(['check-library.mjs', path('library.md')]);
if (has('graph.json')) runs.push(['check-graph.mjs', path('graph.json')]);
if (has('evidence.jsonl') && has('graph.json')) {
  runs.push(['check-evidence.mjs', path('evidence.jsonl'), path('graph.json')]);
}
if (has('time.jsonl')) runs.push(['check-time.mjs', path('time.jsonl')]);
if (has('lessons') && has('graph.json')) {
  for (const name of readdirSync(path('lessons')).sort()) {
    if (/^week-\d+\.json$/.test(name)) runs.push(['check-lesson.mjs', join(path('lessons'), name), path('graph.json')]);
  }
}
if (has('scenarios') && has('graph.json')) {
  for (const name of readdirSync(path('scenarios')).sort()) {
    if (name.endsWith('.json')) runs.push(['check-scenario.mjs', dir, join(path('scenarios'), name)]);
  }
}
if (has('sessions')) {
  for (const name of readdirSync(path('sessions')).sort()) {
    if (name.endsWith('.json') && !/\.proposal(\.draft)?\.json$/.test(name)) {
      runs.push(['check-session.mjs', join(path('sessions'), name)]);
    }
  }
}

let worst = 0;
if (has('evidence.jsonl') && !has('graph.json')) {
  console.error(`INVALID: ${path('evidence.jsonl')}`);
  console.error('  - evidence.jsonl needs a graph.json to name its nodes');
  worst = 1;
}
for (const [script, ...args] of runs) {
  const r = spawnSync(process.execPath, [join(here, script), ...args], { stdio: 'inherit' });
  worst = Math.max(worst, r.status ?? 2);
}

if (runs.length === 0 && worst === 0) console.log(`NOTHING TO CHECK: ${dir}`);
process.exit(worst);
