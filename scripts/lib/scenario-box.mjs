// Reads what the scenario scripts share: the graph, the evidence, the source text
// (library.md + objectives.md) and the scenarios already written.

import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseEvidenceFile } from '../../templates/shared/src/learner/evidence.ts';
import { parseGraph } from '../../templates/shared/src/learner/graph.ts';
import { parseScenario } from '../../templates/shared/src/learner/scenario.ts';
import { parseJson, readOrExit } from './cli.mjs';

function invalid(file, errors) {
  console.error(`INVALID: ${file}`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

export function loadBox(course) {
  const graphFile = join(course, 'graph.json');
  if (!existsSync(graphFile)) {
    console.log(`BLOCKED: ${graphFile} does not exist yet. Run a Probe or Tutor session first.`);
    process.exit(1);
  }
  const json = parseJson(readOrExit(graphFile));
  const graph = json.ok ? parseGraph(json.value) : json;
  if (!graph.ok) invalid(graphFile, graph.errors);

  const evidenceFile = join(course, 'evidence.jsonl');
  const evidence = existsSync(evidenceFile) ? parseEvidenceFile(readOrExit(evidenceFile), graph.value) : { ok: true, value: [] };
  if (!evidence.ok) invalid(evidenceFile, evidence.errors);

  const sources = ['library.md', 'objectives.md']
    .map((f) => join(course, f))
    .filter(existsSync)
    .map(readOrExit)
    .join('\n');

  const dir = join(course, 'scenarios');
  const files = existsSync(dir) ? readdirSync(dir).filter((n) => n.endsWith('.json')).sort().map((n) => join(dir, n)) : [];
  return { graph: graph.value, evidence: evidence.value, sources, files };
}

export function readScenario(file, box) {
  const json = parseJson(readOrExit(file));
  return json.ok ? parseScenario(json.value, box.graph, box.sources) : json;
}
