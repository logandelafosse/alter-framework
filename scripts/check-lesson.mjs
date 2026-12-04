#!/usr/bin/env node
// Validate a lesson spec against its course graph.
// Usage: node scripts/check-lesson.mjs <lessons/week-NN.json> <graph.json>
// Exit 0 if valid, 1 if invalid, 2 on usage or IO error.

import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { parseLesson } from '../templates/shared/src/learner/lesson.ts';
import { argsOrExit, parseJson, readOrExit, reportAndExit } from './lib/cli.mjs';

const [file, graphFile] = argsOrExit(2, 'node scripts/check-lesson.mjs <lessons/week-NN.json> <graph.json>');
const graphJson = parseJson(readOrExit(graphFile));
const graph = graphJson.ok ? parseGraph(graphJson.value) : graphJson;
if (!graph.ok) reportAndExit(graphFile, graph.errors);

const json = parseJson(readOrExit(file));
const lesson = json.ok ? parseLesson(json.value, graph.value) : json;
reportAndExit(file, lesson.ok ? [] : lesson.errors);
