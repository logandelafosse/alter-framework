// Shared plumbing for the box checkers: arguments, file reads and the
// exit convention (0 valid, 1 invalid, 2 usage or IO error).

import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { parseGraph } from '../../templates/shared/src/learner/graph.ts';

export function argsOrExit(count, usage) {
  const args = process.argv.slice(2);
  if (args.length < count) {
    console.error(`Usage: ${usage}`);
    process.exit(2);
  }
  return args;
}

export function readOrExit(file) {
  try {
    return readFileSync(file, 'utf8');
  } catch (err) {
    console.error(`ERROR: cannot read ${file}: ${err.message}`);
    process.exit(2);
  }
}

// Returns { ok: true, value } or { ok: false, errors } like the learner parsers.
export function parseJson(text) {
  try {
    return { ok: true, value: JSON.parse(text) };
  } catch (err) {
    return { ok: false, errors: [`invalid JSON: ${err.message}`] };
  }
}

export function reportAndExit(file, errors) {
  if (errors.length) {
    console.error(`INVALID: ${file}`);
    for (const e of errors) console.error(`  - ${e}`);
    process.exit(1);
  }
  console.log(`VALID: ${file}`);
  process.exit(0);
}

// The CourseResolver for validateGraph: a link endpoint "<course>:<node-id>" resolves against
// ../<course>/graph.json, next to the course folder that holds graphFile.
export function courseResolver(graphFile) {
  const coursesDir = dirname(dirname(resolve(graphFile)));
  return (course) => {
    let text;
    try {
      text = readFileSync(join(coursesDir, course, 'graph.json'), 'utf8');
    } catch {
      return undefined;
    }
    const other = parseJson(text);
    const parsed = other.ok ? parseGraph(other.value) : other;
    return parsed.ok ? new Set(parsed.value.nodes.map((n) => n.id)) : undefined;
  };
}

// The course's graph for resolving tag handles, or an empty one when there is none yet or it is
// invalid. Only for logging that must not fail because the graph does (time.jsonl).
export function graphOrEmpty(course) {
  const file = join(course, 'graph.json');
  if (!existsSync(file)) return { nodes: [] };
  const json = parseJson(readFileSync(file, 'utf8'));
  const parsed = json.ok ? parseGraph(json.value) : json;
  return parsed.ok ? parsed.value : { nodes: [] };
}
