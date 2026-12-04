#!/usr/bin/env node
// Combine every course's graph and evidence in a repository into one learned map.
// Usage: node scripts/learned.mjs [repo-root] [--out <dir>]
// Reads <repo-root>/courses/*/graph.json and, when present, the gitignored evidence.jsonl
// next to each. Writes <out>/learned.json and <out>/learned.html (default
// <repo-root>/.alter/learned/, which is gitignored: it holds personal performance data).
// Exit 0 when written, 1 if a course's graph or evidence is invalid, 2 on usage or IO error.

import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { combineGraphs } from '../templates/shared/src/learner/combine.ts';
import { parseEvidenceFile } from '../templates/shared/src/learner/evidence.ts';
import { parseGraph } from '../templates/shared/src/learner/graph.ts';
import { renderLearned } from '../templates/shared/src/learner/learned-page.ts';
import { parseJson, readOrExit } from './lib/cli.mjs';

const args = process.argv.slice(2);
const outAt = args.indexOf('--out');
if (outAt !== -1 && !args[outAt + 1]) {
  console.error('Usage: node scripts/learned.mjs [repo-root] [--out <dir>]');
  process.exit(2);
}
const outArg = outAt === -1 ? null : args[outAt + 1];
const positional = outAt === -1 ? args : args.filter((_, i) => i !== outAt && i !== outAt + 1);
const root = resolve(positional[0] ?? '.');
const coursesDir = join(root, 'courses');
if (!existsSync(coursesDir) || !statSync(coursesDir).isDirectory()) {
  console.error(`ERROR: no courses/ folder in ${root}`);
  process.exit(2);
}
const out = resolve(outArg ?? join(root, '.alter', 'learned'));

function invalid(file, errors) {
  console.error(`INVALID: ${file}`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const inputs = [];
const skipped = [];
for (const slug of readdirSync(coursesDir).sort()) {
  const dir = join(coursesDir, slug);
  if (!statSync(dir).isDirectory()) continue;
  const graphFile = join(dir, 'graph.json');
  if (!existsSync(graphFile)) {
    skipped.push(slug);
    continue;
  }
  const json = parseJson(readOrExit(graphFile));
  const graph = json.ok ? parseGraph(json.value) : json;
  if (!graph.ok) invalid(graphFile, graph.errors);
  const evidenceFile = join(dir, 'evidence.jsonl');
  const evidence = existsSync(evidenceFile) ? parseEvidenceFile(readOrExit(evidenceFile), graph.value) : { ok: true, value: [] };
  if (!evidence.ok) invalid(evidenceFile, evidence.errors);
  inputs.push({ slug, graph: graph.value, evidence: evidence.value });
}

const combined = combineGraphs(inputs);
const shared = join(dirname(fileURLToPath(import.meta.url)), '..', 'templates', 'shared', 'src');
const styles = { tokens: readOrExit(join(shared, 'styles', 'tokens.css')), components: readOrExit(join(shared, 'components.css')) };
const now = new Date();
const generated = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, '0')).join('-');

try {
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, 'learned.json'), `${JSON.stringify(combined, null, 2)}\n`);
  writeFileSync(join(out, 'learned.html'), renderLearned(combined, styles, generated));
} catch (err) {
  console.error(`ERROR: cannot write ${out}: ${err.message}`);
  process.exit(2);
}

const c = combined.counts;
console.log(`WROTE: ${join(out, 'learned.html')}`);
console.log(`  ${combined.nodes.length} ideas in ${combined.courses.length} courses: automatic ${c.automatic}, transferred ${c.transferred}, recalled ${c.recalled}, taught ${c.taught}`);
console.log(`  ${combined.links.length} links (${combined.links.filter((l) => l.crossCourse).length} across courses)${combined.missing.length ? `, ${combined.missing.length} pointing at ideas no course has recorded` : ''}`);
if (skipped.length) console.log(`  no graph yet: ${skipped.join(', ')}`);
