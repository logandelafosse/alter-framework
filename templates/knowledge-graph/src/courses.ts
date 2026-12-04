import validGraph from '../../../scripts/fixtures/box/valid/graph.json?raw';
import otherGraph from '../../../scripts/fixtures/box/valid-other/graph.json?raw';
import { parseGraph } from '../../shared/src/learner/graph.ts';
import type { Graph } from '../../shared/src/learner/types.ts';

export interface LoadedCourse {
  slug: string;
  graph: Graph;
}

function load(slug: string, raw: string): LoadedCourse {
  const parsed = parseGraph(JSON.parse(raw));
  if (!parsed.ok) throw new Error(`${slug}: ${parsed.errors.join('; ')}`);
  return { slug, graph: parsed.value };
}

export const FIXTURES: LoadedCourse[] = [
  load('box/valid', validGraph),
  load('box/valid-other', otherGraph),
];
