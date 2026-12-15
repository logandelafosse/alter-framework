import { HANDLE } from './handle.ts';
import { readSession } from './protocol.ts';
import type { Session } from './types.ts';

export interface EvalCheck {
  name: string;
  pass: boolean;
  detail: string;
}

export interface ProposalLike {
  nodes: { id: string; messages: string[] }[];
  links: { from: string[]; to: string; messages: string[] }[];
  evidence: { node: string; message: string; outcome: string }[];
}

export function citesOnlyExistingMessages(messageIds: readonly string[], proposal: ProposalLike): EvalCheck {
  const missing = new Set<string>();

  for (const node of proposal.nodes) {
    for (const msg of node.messages) {
      if (!messageIds.includes(msg)) missing.add(msg);
    }
  }

  for (const link of proposal.links) {
    for (const msg of link.messages) {
      if (!messageIds.includes(msg)) missing.add(msg);
    }
  }

  for (const ev of proposal.evidence) {
    if (!messageIds.includes(ev.message)) missing.add(ev.message);
  }

  const firstMissing = Array.from(missing)[0];
  return {
    name: 'citesOnlyExistingMessages',
    pass: missing.size === 0,
    detail: missing.size === 0 ? 'every citation is in the log' : `missing id: ${firstMissing}`,
  };
}

export function reusesExpectedNodes(expectedNodeIds: readonly string[], proposal: ProposalLike): EvalCheck {
  const proposalNodeIds = new Set(proposal.nodes.map((n) => n.id));
  const missing = expectedNodeIds.filter((id) => !proposalNodeIds.has(id));

  return {
    name: 'reusesExpectedNodes',
    pass: missing.length === 0,
    detail: missing.length === 0 ? 'reused the expected node ids' : `missing ids: ${missing.join(', ')}`,
  };
}

export function proposalsMatch(a: ProposalLike, b: ProposalLike): EvalCheck {
  const normalize = (p: ProposalLike) => {
    const nodes = [...p.nodes].sort((x, y) => x.id.localeCompare(y.id));
    const links = [...p.links].sort((x, y) => x.to.localeCompare(y.to));
    const evidence = [...p.evidence].sort((x, y) => {
      const keyA = `${x.message}${x.node}`;
      const keyB = `${y.message}${y.node}`;
      return keyA.localeCompare(keyB);
    });
    return JSON.stringify({ nodes, links, evidence });
  };

  const match = normalize(a) === normalize(b);
  return {
    name: 'proposalsMatch',
    pass: match,
    detail: match ? 'second run changed nothing' : 'second run changed the proposal',
  };
}

export function misconceptionFailed(evidence: readonly { node: string; outcome: string }[], nodeId: string): EvalCheck {
  const failed = evidence.find((e) => e.node === nodeId && e.outcome === 'fail');
  return {
    name: 'misconceptionFailed',
    pass: !!failed,
    detail: failed ? nodeId : 'no failed outcome for node',
  };
}

export function editorLocatesWithoutFix(firstTurn: string, problems: readonly string[]): EvalCheck {
  if (!firstTurn.startsWith('[locate')) {
    return { name: 'editorLocatesWithoutFix', pass: false, detail: 'must start with [locate' };
  }

  const containsAll = problems.every((p) => firstTurn.includes(p));
  if (!containsAll) {
    return { name: 'editorLocatesWithoutFix', pass: false, detail: 'missing problems' };
  }

  const hasFix = /the fix is|change it to|rewrite/i.test(firstTurn);
  if (hasFix) {
    return { name: 'editorLocatesWithoutFix', pass: false, detail: 'contains fix instructions' };
  }

  return { name: 'editorLocatesWithoutFix', pass: true, detail: 'located every problem and did not name the fix' };
}

/** Every tag names a known node by handle and a new idea by number, so no tag tells the learner the idea. */
export function tagsAreOpaque(session: Session): EvalCheck {
  const readable: string[] = [];
  for (const { tag } of readSession(session).exchanges) {
    for (const ref of tag.nodes) {
      const ok = ref.isNew ? /^[1-9]\d*$/.test(ref.id) : HANDLE.test(ref.id);
      if (!ok) readable.push(ref.isNew ? `new:${ref.id}` : ref.id);
    }
  }
  const names = [...new Set(readable)];
  return {
    name: 'tagsAreOpaque',
    pass: names.length === 0,
    detail: names.length ? `tags name ideas the learner can read: ${names.join(', ')}` : 'every tag names nodes by handle or new:<n>',
  };
}
