#!/usr/bin/env node
// Step 1 of the build-lesson skill: may a lesson be built for this week, and in which mode?
// Usage: node scripts/lesson-ground.mjs <course-dir> <week>
// Prints READY with the milestone's done-when, the mode and the one file to write, or
// BLOCKED with the reason. Exit 0 when ready, 1 when blocked, 2 on usage or IO error.

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { groundWeek, weekFile } from '../templates/shared/src/learner/lesson.ts';
import { argsOrExit, parseJson, readOrExit } from './lib/cli.mjs';

const [course, weekArg] = argsOrExit(2, 'node scripts/lesson-ground.mjs <course-dir> <week>');
if (!/^\d+$/.test(weekArg)) {
  console.error(`ERROR: week must be a whole number, got ${weekArg}`);
  process.exit(2);
}
const week = Number(weekArg);

const ground = groundWeek(readOrExit(join(course, 'curriculum.md')), readOrExit(join(course, 'library.md')), week);
if (!ground.ok) {
  console.log(`BLOCKED: ${ground.reason}. Do not write a lesson for week ${week}.`);
  process.exit(1);
}

const graphFile = join(course, 'graph.json');
let mode = 'preview (no graph.json yet: choose slugs, build with --preview)';
if (existsSync(graphFile)) {
  const json = parseJson(readOrExit(graphFile));
  const graph = json.ok ? parseGraph(json.value) : json;
  if (!graph.ok) {
    console.log(`BLOCKED: ${graphFile} is invalid. Run node scripts/check-box.mjs ${course}.`);
    process.exit(1);
  }
  mode = `full if this week's ideas are among the graph's ${graph.value.nodes.length} nodes (use their ids); otherwise preview`;
}

const file = join(course, 'lessons', `${weekFile(week)}.json`);
const others = existsSync(join(course, 'lessons'))
  ? readdirSync(join(course, 'lessons')).filter((n) => /^week-\d+\.json$/.test(n) && n !== `${weekFile(week)}.json`)
  : [];

console.log(`READY: week ${week}`);
console.log(`  done when: ${ground.doneWhen}`);
console.log(`  mode: ${mode}`);
console.log(`  write: ${file}${existsSync(file) ? ' (exists: revise it)' : ' (new)'}`);
if (others.length) console.log(`  leave alone: ${others.join(', ')} belong to other weeks`);
