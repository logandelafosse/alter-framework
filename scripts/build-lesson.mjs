#!/usr/bin/env node
// Render one week's lesson: lessons/week-NN.json -> lessons/week-NN.html.
// The Lesson agent writes the JSON. It never writes the HTML by hand.
// Usage: node scripts/build-lesson.mjs <course-dir> <week>
// Exit 0 when written, 1 if the lesson or graph is invalid, 2 on usage or IO error.

import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { parseLesson, renderLesson, weekFile } from '../templates/shared/src/learner/lesson.ts';
import { argsOrExit, parseJson, readOrExit, reportAndExit } from './lib/cli.mjs';

const [course, weekArg] = argsOrExit(2, 'node scripts/build-lesson.mjs <course-dir> <week>');
if (!/^\d+$/.test(weekArg)) {
  console.error(`ERROR: week must be a whole number, got ${weekArg}`);
  process.exit(2);
}
const week = Number(weekArg);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const graphFile = join(course, 'graph.json');
if (!existsSync(graphFile)) {
  console.error(`INVALID: ${graphFile} does not exist. Build a lesson after the Registrar has merged the week's session.`);
  process.exit(1);
}
const graphJson = parseJson(readOrExit(graphFile));
const graph = graphJson.ok ? parseGraph(graphJson.value) : graphJson;
if (!graph.ok) reportAndExit(graphFile, graph.errors);

const specFile = join(course, 'lessons', `${weekFile(week)}.json`);
const specJson = parseJson(readOrExit(specFile));
const lesson = specJson.ok ? parseLesson(specJson.value, graph.value) : specJson;
if (!lesson.ok) reportAndExit(specFile, lesson.errors);
if (lesson.value.week !== week) reportAndExit(specFile, [`week: file is for week ${week}, lesson says ${lesson.value.week}`]);

const shared = join(root, 'templates', 'shared', 'src');
const styles = { tokens: readOrExit(join(shared, 'styles', 'tokens.css')), components: readOrExit(join(shared, 'components.css')) };
const out = join(course, 'lessons', `${weekFile(week)}.html`);
try {
  writeFileSync(out, renderLesson(lesson.value, styles));
} catch (err) {
  console.error(`ERROR: cannot write ${out}: ${err.message}`);
  process.exit(2);
}
console.log(`WROTE: ${out} (${lesson.value.steps.length} steps, ${lesson.value.quiz.length} questions)`);
