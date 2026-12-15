import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { handle } from './handle.ts';
import { draftProposal, parseProposal, validateProposal, type SessionLog } from './proposal.ts';
import { parseSession } from './session.ts';
import type { Graph, Proposal, Session } from './types.ts';

const SHA = 'a'.repeat(64);
const EMPTY: Graph = { version: 1, nodes: [], links: [], extracted: {} };

function sessionOf(texts: [string, string][]): Session {
  return {
    id: 'ses_t',
    source: 'opencode',
    started: '2026-12-03T09:00:00.000Z',
    messages: texts.map(([role, text], i) => ({
      id: `m${i + 1}`,
      role: role as 'user' | 'assistant',
      text,
      at: `2026-12-03T09:${String(i).padStart(2, '0')}:00.000Z`,
    })),
  };
}
const logOf = (session: Session): SessionLog => ({ session, sha256: SHA });

const fixtureText = readFileSync(new URL('../../../../scripts/fixtures/session-valid-tutor-loop.json', import.meta.url), 'utf8');
const parsedFixture = parseSession(JSON.parse(fixtureText));
if (!parsedFixture.ok) throw new Error(parsedFixture.errors.join('\n'));
const tutorLoop: SessionLog = {
  session: parsedFixture.value,
  sha256: '31414601c2c29ca2dbd3e1ece38a3929fa18ed20ecfcf4d278bf8cef16b81871',
};
const tutorLoopProposal: unknown = JSON.parse(readFileSync(new URL('./fixtures/tutor-loop.proposal.json', import.meta.url), 'utf8'));

function proposalOf(input: unknown): Proposal {
  const r = parseProposal(input);
  if (!r.ok) throw new Error(r.errors.join('\n'));
  return r.value;
}

// A session with one check and its answer, and a proposal that records it.
const checked = sessionOf([
  ['assistant', '[check nodes=hash-ring cue=new combined=1 constraint=timed]\nWhere does key k go?'],
  ['user', 'answer: the next node clockwise\nthinking: walk the ring\nconfidence: 70'],
  ['assistant', 'Right.'],
]);
const baseProposal = (): Proposal => ({
  session: 'ses_t',
  sha256: SHA,
  at: '2026-12-04',
  nodes: [{ id: 'hash-ring', kind: 'proposition', statement: 'Keys and nodes share one hash ring.', messages: ['m1'] }],
  links: [],
  evidence: [
    { message: 'm2', node: 'hash-ring', outcome: 'success', date: '2026-12-03', cue: 'new', combined: 1, constraint: 'timed', confidence: 70, hints: 0 , task: 'recall'},
  ],
});

describe('parseProposal', () => {
  it('accepts a complete proposal', () => {
    expect(parseProposal(baseProposal())).toEqual({ ok: true, value: baseProposal() });
  });

  it('accepts the hand-written proposal for the tutor-loop sample', () => {
    expect(parseProposal(tutorLoopProposal).ok).toBe(true);
  });

  it('rejects a draft until the Registrar fills its blanks', () => {
    const r = parseProposal(draftProposal(tutorLoop, EMPTY, '2026-12-03'));
    expect(r.ok).toBe(false);
    const errors = r.ok ? '' : r.errors.join('\n');
    expect(errors).toContain('nodes[0].id: expected a node id slug, got "new:solids-pack-tighter"');
    expect(errors).toContain('nodes[0].kind');
    expect(errors).toContain('nodes[0].statement');
    expect(errors).toContain('evidence[0].outcome');
    expect(errors).toContain('evidence[0].node: expected a node id slug, got "new:solids-pack-tighter"');
  });

  it('rejects unknown keys, a bad hash, a bad date and empty message lists', () => {
    const r = parseProposal({
      ...baseProposal(),
      sha256: 'abc',
      at: '2026-13-01',
      nodes: [{ id: 'a', kind: 'proposition', statement: 'A.', messages: [] }],
      links: [{ from: [], to: 'Bad Id', messages: ['m1'] }],
      evidence: [{ ...baseProposal().evidence[0], confidance: 70 }],
    });
    expect(r.ok).toBe(false);
    const errors = r.ok ? '' : r.errors.join('\n');
    expect(errors).toContain('sha256: expected 64 lowercase hex characters');
    expect(errors).toContain('at: expected YYYY-MM-DD');
    expect(errors).toContain('nodes[0].messages: expected a non-empty array of message ids');
    expect(errors).toContain('links[0].from: expected a non-empty array');
    expect(errors).toContain('links[0].to');
    expect(errors).toContain('evidence[0].confidance: unknown key');
  });
});

describe('validateProposal', () => {
  it('passes a proposal that matches its session', () => {
    expect(validateProposal(baseProposal(), logOf(checked), EMPTY)).toEqual([]);
  });

  it('passes the hand-written proposal for the tutor-loop sample', () => {
    expect(validateProposal(proposalOf(tutorLoopProposal), tutorLoop, EMPTY)).toEqual([]);
  });

  it('rejects a proposal for another session or another version of the log', () => {
    const errors = validateProposal({ ...baseProposal(), session: 'ses_x', sha256: 'b'.repeat(64) }, logOf(checked), EMPTY);
    expect(errors).toContain('session: expected "ses_t", got "ses_x"');
    expect(errors.join('\n')).toContain('sha256: does not match');
  });

  it('rejects a message id that is not in the session', () => {
    const p = baseProposal();
    p.nodes[0].messages = ['m9'];
    expect(validateProposal(p, logOf(checked), EMPTY)).toContain('nodes[0].messages: no message "m9" in session ses_t');
  });

  it('rejects evidence that cites a tutor turn', () => {
    const p = baseProposal();
    p.evidence[0].message = 'm1';
    expect(validateProposal(p, logOf(checked), EMPTY).join('\n')).toContain('evidence[0].message: "m1" is an assistant turn');
  });

  it('rejects evidence about a node that neither the proposal nor the graph has', () => {
    const p = baseProposal();
    p.evidence[0].node = 'ghost';
    expect(validateProposal(p, logOf(checked), EMPTY).join('\n')).toContain('evidence[0].node: no node "ghost"');
  });

  it('accepts a link to a node already in the graph or in another course', () => {
    const graph: Graph = {
      ...EMPTY,
      nodes: [{ id: 'node-owns-arc', kind: 'proposition', statement: 'A node owns an arc.', sources: [{ session: 'ses_old', message: 'x' }] }],
    };
    const p = baseProposal();
    p.links = [{ from: ['hash-ring', 'node-owns-arc', 'networking:hashing'], to: 'hash-ring-2', messages: ['m3'] }];
    p.nodes.push({ id: 'hash-ring-2', kind: 'skill', statement: 'Can place a key.', messages: ['m3'] });
    expect(validateProposal(p, logOf(checked), graph)).toEqual([]);
  });

  it('rejects a link to an unknown local node, and a link that concludes one of its premises', () => {
    const p = baseProposal();
    p.links = [
      { from: ['ghost'], to: 'hash-ring', messages: ['m3'] },
      { from: ['hash-ring'], to: 'hash-ring', messages: ['m3'] },
    ];
    const errors = validateProposal(p, logOf(checked), EMPTY).join('\n');
    expect(errors).toContain('links[0]: no node "ghost"');
    expect(errors).toContain('links[1]: "hash-ring" is both a premise and the conclusion');
  });

  it('does not count a node that only this session put in the graph, since merging removes it first', () => {
    const graph: Graph = {
      ...EMPTY,
      nodes: [{ id: 'old-idea', kind: 'proposition', statement: 'Old.', sources: [{ session: 'ses_t', message: 'm1' }] }],
    };
    const p = baseProposal();
    p.links = [{ from: ['old-idea'], to: 'hash-ring', messages: ['m3'] }];
    expect(validateProposal(p, logOf(checked), graph).join('\n')).toContain('links[0]: no node "old-idea"');
  });

  it('rejects duplicate nodes, links and evidence', () => {
    const p = baseProposal();
    p.nodes.push({ ...p.nodes[0] });
    p.links = [
      { from: ['hash-ring'], to: 'x', messages: ['m1'] },
      { from: ['hash-ring'], to: 'x', messages: ['m3'] },
    ];
    p.nodes.push({ id: 'x', kind: 'skill', statement: 'X.', messages: ['m1'] });
    p.evidence.push({ ...p.evidence[0] });
    const errors = validateProposal(p, logOf(checked), EMPTY).join('\n');
    expect(errors).toContain('nodes[1]: duplicate node id "hash-ring"');
    expect(errors).toContain('links[1]: duplicate link');
    expect(errors).toContain('evidence[1]: duplicate evidence for "hash-ring" from m2');
  });

  it.each([
    ['cue', 'familiar'],
    ['combined', 2],
    ['constraint', null],
    ['confidence', 50],
    ['hints', 1],
    ['date', '2026-12-04'],
    ['node', 'other-node'],
  ])('rejects a changed pre-filled %s on a tagged answer', (field, value) => {
    const p = baseProposal();
    p.nodes.push({ id: 'other-node', kind: 'skill', statement: 'Other.', messages: ['m1'] });
    p.evidence[0] = { ...p.evidence[0], [field]: value };
    expect(validateProposal(p, logOf(checked), EMPTY).join('\n')).toContain('evidence[0]: m2 is a tagged answer');
  });

  it('lets the Registrar choose the node for a new:<slug> ref', () => {
    const session = sessionOf([
      ['assistant', '[check nodes=new:ring-walk cue=familiar combined=1]\nWhere?'],
      ['user', 'answer: clockwise\nthinking: ring\nconfidence: 40'],
    ]);
    const p: Proposal = {
      ...baseProposal(),
      evidence: [{ message: 'm2', node: 'hash-ring', outcome: 'partial', date: '2026-12-03', cue: 'familiar', combined: 1, constraint: null, confidence: 40, hints: 0 , task: 'recall'}],
    };
    expect(validateProposal(p, logOf(session), EMPTY)).toEqual([]);
  });

  it('holds evidence from an untagged answer to the weakest reading: familiar, alone, unconstrained, no hints, no confidence', () => {
    const session = sessionOf([
      ['assistant', 'So where does key k go?'],
      ['user', 'the next node clockwise'],
    ]);
    const p = baseProposal();
    p.evidence = [{ message: 'm2', node: 'hash-ring', outcome: 'success', date: '2026-12-03', cue: 'familiar', combined: 1, constraint: null, confidence: null, hints: 0 , task: 'recall'}];
    expect(validateProposal(p, logOf(session), EMPTY)).toEqual([]);

    p.evidence[0] = { ...p.evidence[0], cue: 'new', confidence: 80 };
    expect(validateProposal(p, logOf(session), EMPTY).join('\n')).toContain(
      'evidence[0]: m2 is not a tagged answer, so it takes date 2026-12-03, cue familiar, combined 1, constraint null, confidence null and hints 0',
    );
  });
});

describe('validateProposal: what the Registrar may not drop or blur', () => {
  // Found by the end-to-end smoke test: a Registrar run kept 3 of 11 entries, wrote the
  // Tutor's questions as statements, and left two nodes for one idea. The merge accepted it.
  const full = () => proposalOf(tutorLoopProposal);

  it('refuses a proposal that deletes an answered entry, naming the message', () => {
    const p = full();
    p.evidence = p.evidence.filter((e) => e.message !== 'msg_14');
    expect(validateProposal(p, tutorLoop, EMPTY).join('\n')).toContain('evidence: msg_14 has an answer: line, so its 1 drafted entry stays');
  });

  it('still lets the Registrar delete an entry whose reply did not answer', () => {
    const session = sessionOf([
      ['assistant', '[check nodes=new:ring-walk cue=familiar combined=1]\nWhere?'],
      ['user', 'wait, what is a ring?'],
    ]);
    expect(validateProposal({ ...baseProposal(), evidence: [] }, logOf(session), EMPTY)).toEqual([]);
  });

  it('refuses a statement that is a question', () => {
    const p = full();
    p.nodes[0] = { ...p.nodes[0], statement: 'Predict: does solid wax sink in liquid wax?' };
    expect(validateProposal(p, tutorLoop, EMPTY).join('\n')).toContain('nodes[0].statement: a statement is a claim, not a question');
  });

  it('refuses two nodes with the same statement', () => {
    const p = full();
    p.nodes.push({ ...p.nodes[1], id: 'new-copy-of-it' });
    expect(validateProposal(p, tutorLoop, EMPTY).join('\n')).toContain(`same statement as nodes[1] ("${p.nodes[1].id}")`);
  });
});

describe('draftProposal', () => {
  const draft = draftProposal(tutorLoop, EMPTY, '2026-12-05');
  const fixed = { date: '2026-12-03', constraint: null, outcome: null, task: 'recall' };

  it('copies the session, its hash and the extraction date', () => {
    expect(draft.session).toBe('ses_sample_tutor_loop');
    expect(draft.sha256).toBe(tutorLoop.sha256);
    expect(draft.at).toBe('2026-12-05');
    expect(draft.links).toEqual([]);
  });

  it('pre-fills one evidence entry per answered exchange and node, leaving only the outcome', () => {
    expect(draft.evidence).toEqual([
      { message: 'msg_02', node: 'new:solids-pack-tighter', ...fixed, cue: 'familiar', combined: 1, confidence: 70, hints: 0 },
      { message: 'msg_06', node: 'new:solids-pack-tighter', ...fixed, cue: 'familiar', combined: 1, confidence: 85, hints: 0 },
      { message: 'msg_08', node: 'new:ice-open-lattice', ...fixed, cue: 'familiar', combined: 1, confidence: 90, hints: 0 },
      { message: 'msg_12', node: 'new:ice-open-lattice', ...fixed, cue: 'new', combined: 1, confidence: 60, hints: 0 },
      // After [hint n/4]: hints n, and the cue, combined and constraint of the check the ladder follows.
      { message: 'msg_14', node: 'new:ice-open-lattice', ...fixed, cue: 'new', combined: 1, confidence: 30, hints: 1 },
      { message: 'msg_16', node: 'new:ice-open-lattice', ...fixed, cue: 'new', combined: 1, confidence: 40, hints: 2 },
      { message: 'msg_18', node: 'new:ice-open-lattice', ...fixed, cue: 'new', combined: 1, confidence: 20, hints: 3 },
      // msg_20 replies to hint 4/4, which asks for nothing.
      { message: 'msg_22', node: 'new:ice-open-lattice', ...fixed, cue: 'new', combined: 1, confidence: 75, hints: 0 },
      { message: 'msg_24', node: 'new:lakes-freeze-top-down', ...fixed, cue: 'familiar', combined: 1, confidence: 80, hints: 0 },
      { message: 'msg_28', node: 'new:lakes-freeze-top-down', ...fixed, cue: 'new', combined: 2, confidence: 65, hints: 0 },
      { message: 'msg_28', node: 'floats-if-less-dense', ...fixed, cue: 'new', combined: 2, confidence: 65, hints: 0 },
    ]);
  });

  it('lists every node the tags name, with the turns that name it, and blanks for what the graph does not know', () => {
    expect(draft.nodes).toEqual([
      { id: 'new:solids-pack-tighter', kind: null, statement: null, messages: ['msg_01', 'msg_03', 'msg_05'] },
      {
        id: 'new:ice-open-lattice',
        kind: null,
        statement: null,
        messages: ['msg_07', 'msg_09', 'msg_11', 'msg_13', 'msg_15', 'msg_17', 'msg_19', 'msg_21'],
      },
      { id: 'new:lakes-freeze-top-down', kind: null, statement: null, messages: ['msg_23', 'msg_25', 'msg_27'] },
      { id: 'floats-if-less-dense', kind: null, statement: null, messages: ['msg_27'] },
    ]);
  });

  it('fills kind and statement for a node the graph already has', () => {
    const graph: Graph = {
      ...EMPTY,
      nodes: [{ id: 'floats-if-less-dense', kind: 'proposition', statement: 'Less dense things float.', sources: [{ session: 'ses_old', message: 'x' }] }],
    };
    const node = draftProposal(tutorLoop, graph, '2026-12-05').nodes.find((n) => n.id === 'floats-if-less-dense');
    expect(node).toEqual({ id: 'floats-if-less-dense', kind: 'proposition', statement: 'Less dense things float.', messages: ['msg_27'] });
  });

  it('gives a predict or probe answer the weakest reading: cue familiar, combined 1, no constraint', () => {
    const session = sessionOf([
      ['assistant', '[probe nodes=a,b]\nWhat happens?'],
      ['user', 'answer: x\nthinking: y\nconfidence: 10'],
    ]);
    expect(draftProposal(logOf(session), EMPTY, '2026-12-03').evidence).toEqual([
      { message: 'm2', node: 'a', date: '2026-12-03', outcome: null, cue: 'familiar', combined: 1, constraint: null, confidence: 10, hints: 0, task: 'recall' },
      { message: 'm2', node: 'b', date: '2026-12-03', outcome: null, cue: 'familiar', combined: 1, constraint: null, confidence: 10, hints: 0, task: 'recall' },
    ]);
  });

  it('carries a practice constraint through its hint ladder', () => {
    const session = sessionOf([
      ['assistant', '[practice nodes=a cue=new combined=2 constraint=timed]\nGo.'],
      ['user', 'answer: x\nthinking: y\nconfidence: 10'],
      ['assistant', '[hint 1/4 nodes=a]\nLook again.'],
      ['user', 'answer: z\nthinking: y\nconfidence: 30'],
    ]);
    expect(draftProposal(logOf(session), EMPTY, '2026-12-03').evidence[1]).toMatchObject({
      message: 'm4',
      cue: 'new',
      combined: 2,
      constraint: 'timed',
      hints: 1,
    });
  });

  it('records a reply whose answer lines did not parse, with no confidence', () => {
    const session = sessionOf([
      ['assistant', '[check nodes=a cue=familiar combined=1]\nWhere?'],
      ['user', 'answer: x\nthinking: y\nconfidence: 70%'],
    ]);
    expect(draftProposal(logOf(session), EMPTY, '2026-12-03').evidence).toEqual([
      { message: 'm2', node: 'a', date: '2026-12-03', outcome: null, cue: 'familiar', combined: 1, constraint: null, confidence: null, hints: 0, task: 'recall' },
    ]);
  });

  it('writes nothing for an untagged log, which the Registrar reads by hand', () => {
    const session = sessionOf([
      ['assistant', 'What is a hash ring?'],
      ['user', 'a circle of hashes'],
    ]);
    const d = draftProposal(logOf(session), EMPTY, '2026-12-03');
    expect(d.nodes).toEqual([]);
    expect(d.evidence).toEqual([]);
  });

  it('gives the same draft every time', () => {
    expect(draftProposal(tutorLoop, EMPTY, '2026-12-05')).toEqual(draft);
  });
});

describe('handles in tags', () => {
  const graph: Graph = {
    version: 1,
    nodes: [{ id: 'hash-ring', kind: 'proposition', statement: 'Keys and nodes share one hash ring.', sources: [{ session: 'ses_old', message: 'm1' }] }],
    links: [],
    extracted: {},
  };
  const withIds = sessionOf([
    ['assistant', '[predict nodes=hash-ring,new:arc-owner]\nWhich node owns key k?'],
    ['user', 'answer: the next one\nthinking: clockwise\nconfidence: 60'],
    ['assistant', '[check nodes=hash-ring cue=new combined=1 constraint=timed]\nWhere does key k go?'],
    ['user', 'answer: the next node clockwise\nthinking: walk the ring\nconfidence: 70'],
  ]);
  const withHandles = sessionOf(
    withIds.messages.map((m) => [m.role, m.text.split('hash-ring').join(handle('hash-ring')).replace('new:arc-owner', 'new:1')]),
  );

  it('drafts the same proposal from handles as from readable ids, apart from the new idea\'s placeholder', () => {
    const fromIds = JSON.stringify(draftProposal(logOf(withIds), graph, '2026-12-04'));
    const fromHandles = JSON.stringify(draftProposal(logOf(withHandles), graph, '2026-12-04'));
    expect(withHandles.messages[2].text).not.toContain('hash-ring');
    expect(fromHandles).toBe(fromIds.split('new:arc-owner').join('new:1'));
  });

  it('fills kind and statement for a node the tag names by handle', () => {
    const draft = draftProposal(logOf(withHandles), graph, '2026-12-04');
    expect(draft.nodes.find((n) => n.id === 'hash-ring')).toMatchObject({ kind: 'proposition', statement: 'Keys and nodes share one hash ring.' });
  });

  it('accepts evidence for the node a handle names', () => {
    const checkedByHandle = sessionOf(checked.messages.map((m) => [m.role, m.text.replace('hash-ring', handle('hash-ring'))]));
    expect(validateProposal(baseProposal(), logOf(checkedByHandle), graph)).toEqual([]);
  });

  it('refuses a placeholder number or a handle as a node id', () => {
    const p = baseProposal();
    p.nodes.push({ id: '1', kind: 'skill', statement: 'One.', messages: ['m1'] });
    p.nodes.push({ id: handle('hash-ring'), kind: 'skill', statement: 'Two.', messages: ['m1'] });
    const errors = validateProposal(p, logOf(checked), EMPTY).join('\n');
    expect(errors).toContain('nodes[1].id: "1" is the session\'s placeholder number');
    expect(errors).toContain(`nodes[2].id: "${handle('hash-ring')}" is a handle`);
  });
});

describe('draftProposal: author and critique', () => {
  it('records the task of an author or critique prompt, and carries it through a hint ladder', () => {
    const session = sessionOf([
      ['assistant', '[author nodes=a]\nWrite a question.'],
      ['user', 'answer: Q and key\nthinking: y\nconfidence: 60'],
      ['assistant', '[critique nodes=b]\nHere is a worked answer.'],
      ['user', 'answer: no flaw\nthinking: y\nconfidence: 50'],
      ['assistant', '[hint 1/4 nodes=b]\nLook at step two.'],
      ['user', 'answer: step two divides by zero\nthinking: y\nconfidence: 80'],
    ]);
    const reading = { date: '2026-12-03', outcome: null, cue: 'new', combined: 1, constraint: null };
    expect(draftProposal(logOf(session), EMPTY, '2026-12-03').evidence).toEqual([
      { message: 'm2', node: 'a', ...reading, confidence: 60, hints: 0, task: 'author' },
      { message: 'm4', node: 'b', ...reading, confidence: 50, hints: 0, task: 'critique' },
      { message: 'm6', node: 'b', ...reading, confidence: 80, hints: 1, task: 'critique' },
    ]);
  });

  it('refuses a proposal that changes a drafted task', () => {
    const session = sessionOf([
      ['assistant', '[author nodes=hash-ring]\nWrite a question.'],
      ['user', 'answer: Q\nthinking: y\nconfidence: 60'],
    ]);
    const p = baseProposal();
    p.evidence = [{ message: 'm2', node: 'hash-ring', outcome: 'success', date: '2026-12-03', cue: 'new', combined: 1, constraint: null, confidence: 60, hints: 0, task: 'recall' }];
    expect(validateProposal(p, logOf(session), EMPTY).join('\n')).toContain('m2 is a tagged answer');
    p.evidence[0].task = 'author';
    expect(validateProposal(p, logOf(session), EMPTY)).toEqual([]);
  });
});
