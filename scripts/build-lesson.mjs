#!/usr/bin/env node
// Render one week's lesson: lessons/week-NN.json -> lessons/week-NN.html.
// The Lesson agent writes the JSON. It never writes the HTML by hand.
// Usage: node scripts/build-lesson.mjs <course-dir> <week> [--preview]
// --preview builds before the week's nodes are in graph.json: node ids are not checked
// against the graph, and the page cannot export evidence. Rebuild without it once the
// Registrar has merged the week's session.
// Exit 0 when written, 1 if the lesson or graph is invalid, 2 on usage or IO error.

import { existsSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { groundWeek, parseLesson, renderLesson, weekFile } from '../templates/shared/src/learner/lesson.ts';
import { parseJson, readOrExit, reportAndExit } from './lib/cli.mjs';

const args = process.argv.slice(2);
const preview = args.includes('--preview');
const [course, weekArg] = args.filter((a) => a !== '--preview');
if (!course || !weekArg) {
  console.error('Usage: node scripts/build-lesson.mjs <course-dir> <week> [--preview]');
  process.exit(2);
}
if (!/^\d+$/.test(weekArg)) {
  console.error(`ERROR: week must be a whole number, got ${weekArg}`);
  process.exit(2);
}
const week = Number(weekArg);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// The same gate as scripts/lesson-ground.mjs: only a week the curriculum plans and the library serves.
const ground = groundWeek(readOrExit(join(course, 'curriculum.md')), readOrExit(join(course, 'library.md')), week);
if (!ground.ok) {
  console.error(`BLOCKED: ${ground.reason}.`);
  process.exit(1);
}

const graphFile = join(course, 'graph.json');
let graph = null;
if (!preview) {
  if (!existsSync(graphFile)) {
    console.error(`INVALID: ${graphFile} does not exist. Build after the Registrar has merged the week's session, or pass --preview.`);
    process.exit(1);
  }
  const graphJson = parseJson(readOrExit(graphFile));
  const parsed = graphJson.ok ? parseGraph(graphJson.value) : graphJson;
  if (!parsed.ok) reportAndExit(graphFile, parsed.errors);
  graph = parsed.value;
}

const specFile = join(course, 'lessons', `${weekFile(week)}.json`);
const specJson = parseJson(readOrExit(specFile));
const lesson = specJson.ok ? parseLesson(specJson.value, graph) : specJson;
if (!lesson.ok) reportAndExit(specFile, lesson.errors);
if (lesson.value.week !== week) reportAndExit(specFile, [`week: file is for week ${week}, lesson says ${lesson.value.week}`]);

const shared = join(root, 'templates', 'shared', 'src');
const styles = { tokens: readOrExit(join(shared, 'styles', 'tokens.css')), components: readOrExit(join(shared, 'components.css')) };
const out = join(course, 'lessons', `${weekFile(week)}.html`);
try {
  writeFileSync(out, renderLesson(lesson.value, styles, { preview }));
} catch (err) {
  console.error(`ERROR: cannot write ${out}: ${err.message}`);
  process.exit(2);
}
console.log(`WROTE: ${out} (${lesson.value.steps.length} steps, ${lesson.value.quiz.length} questions${preview ? ', preview: no export' : ''})`);
console.log(`NEXT: build-lesson step 8. Run node scripts/inspect-lesson.mjs ${out} <scratch-dir>, open every screenshot it lists, and fix until it prints CLEAN.`);
