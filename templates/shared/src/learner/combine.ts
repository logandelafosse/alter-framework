import type { Evidence, Graph, Kind, Status } from './types.ts';
import { status } from './status.ts';

export interface CourseInput {
  slug: string;           // the course folder name
  graph: Graph;
  evidence: Evidence[];   // [] when the course has no evidence.jsonl
}

export interface CombinedNode {
  id: string;             // "<slug>:<node-id>"
  course: string;
  node: string;           // the local node id
  kind: Kind;
  statement: string;
  status: Status;         // status(node, that course's evidence)
  evidence: Evidence[];   // that course's evidence for this node, sorted by date ascending
}

export interface CombinedLink {
  from: string[];         // qualified "<slug>:<node-id>"
  to: string;             // qualified
  crossCourse: boolean;   // true when any endpoint's course differs from the link's own course
}

export interface CombinedGraph {
  courses: string[];      // slugs, sorted
  nodes: CombinedNode[];  // sorted by course, then by the node's order in its graph
  links: CombinedLink[];
  missing: string[];      // qualified endpoints a link names that no course provides, sorted, unique
  counts: Record<Status, number>;
}

export function qualify(course: string, endpoint: string): string {
  if (endpoint.includes(':')) {
    return endpoint;
  }
  return `${course}:${endpoint}`;
}

export function combineGraphs(courses: CourseInput[]): CombinedGraph {
  const slugs = new Set<string>();
  const nodes: CombinedNode[] = [];
  const links: CombinedLink[] = [];
  const missing = new Set<string>();
  const allQualifiedIds = new Set<string>();

  // Pass 1: Collect all nodes and their qualified IDs
  for (const { slug, graph, evidence } of courses) {
    if (slugs.has(slug)) {
      throw new Error(`duplicate course "${slug}"`);
    }
    slugs.add(slug);

    for (const node of graph.nodes) {
      const qualifiedId = qualify(slug, node.id);
      allQualifiedIds.add(qualifiedId);
      // This node's evidence only, oldest first. Status reads the same lines.
      const mine = evidence.filter((e) => e.node === node.id).sort((a, b) => a.date.localeCompare(b.date));

      nodes.push({
        id: qualifiedId,
        course: slug,
        node: node.id,
        kind: node.kind,
        statement: node.statement,
        status: status(node.id, mine),
        evidence: mine,
      });
    }
  }

  // Pass 2: Process links
  for (const { slug, graph } of courses) {
    for (const link of graph.links) {
      const qualifiedFrom = link.from.map((id) => qualify(slug, id));
      const qualifiedTo = qualify(slug, link.to);

      const isCrossCourse =
        qualifiedFrom.some((id) => !id.startsWith(`${slug}:`)) ||
        !qualifiedTo.startsWith(`${slug}:`);

      links.push({
        from: qualifiedFrom,
        to: qualifiedTo,
        crossCourse: isCrossCourse,
      });

      for (const id of qualifiedFrom) {
        if (!allQualifiedIds.has(id)) {
          missing.add(id);
        }
      }
      if (!allQualifiedIds.has(qualifiedTo)) {
        missing.add(qualifiedTo);
      }
    }
  }

  // Stable sort: within a course, nodes keep their graph order.
  nodes.sort((a, b) => a.course.localeCompare(b.course));

  const counts: Record<Status, number> = {
    taught: 0,
    recalled: 0,
    transferred: 0,
    automatic: 0,
  };

  for (const node of nodes) {
    counts[node.status]++;
  }

  return {
    courses: Array.from(slugs).sort(),
    nodes,
    links,
    missing: Array.from(missing).sort(),
    counts,
  };
}

