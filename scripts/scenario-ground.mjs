#!/usr/bin/env node
// Step 1 of the build-lab-scenario skill: which nodes should the next scenario drill?
// Usage: node scripts/scenario-ground.mjs <course-dir>
// Prints READY with the target nodes (latest answer a fail or partial, no scenario yet), or
// NOTHING TO DRILL. Exit 0 when ready, 1 when blocked or nothing to drill, 2 on usage or IO error.

import { join } from 'node:path';
import { scenarioTargets } from '../templates/shared/src/learner/scenario.ts';
import { argsOrExit } from './lib/cli.mjs';
import { loadBox, readScenario } from './lib/scenario-box.mjs';

const [course] = argsOrExit(1, 'node scripts/scenario-ground.mjs <course-dir>');
const box = loadBox(course);

const covered = new Set();
for (const file of box.files) {
  const s = readScenario(file, box);
  if (!s.ok) {
    console.log(`BLOCKED: ${file} is invalid. Fix it with node scripts/check-scenario.mjs ${course} ${file}.`);
    process.exit(1);
  }
  for (const n of s.value.nodes) covered.add(n);
}

const targets = scenarioTargets(box.graph, box.evidence, covered);
if (targets.length === 0) {
  console.log('NOTHING TO DRILL: every missed node already has a scenario, or nothing was missed.');
  process.exit(1);
}

const statement = new Map(box.graph.nodes.map((n) => [n.id, n.statement]));
console.log(`READY: ${targets.length} node${targets.length === 1 ? '' : 's'} to drill, first one first`);
for (const t of targets) console.log(`  ${t.node} (${t.outcome} ${t.date}): ${statement.get(t.node)}`);
console.log(`  write: ${join(course, 'scenarios', '<id>.json')}, one scenario aimed at ${targets[0].node}`);
