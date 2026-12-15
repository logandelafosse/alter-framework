import { describe, it, expect, beforeEach } from 'vitest';
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './handle.ts';

// Runs scripts/draft-proposal.mjs and scripts/merge-session.mjs as the Registrar does, on the
// synthetic tutor-loop session and its hand-written proposal.

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const ID = 'ses_sample_tutor_loop';
const proposalFixture = join(root, 'templates/shared/src/learner/fixtures/tutor-loop.proposal.json');

function run(script: string, ...args: string[]) {
  const r = spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { cwd: root, encoding: 'utf8' });
  return { code: r.status, stdout: r.stdout, output: `${r.stdout}${r.stderr}` };
}

let course: string;
const file = (...parts: string[]) => join(course, ...parts);
const read = (...parts: string[]) => readFileSync(file(...parts), 'utf8');

beforeEach(() => {
  // A course folder inside a courses folder, as check-graph expects for cross-course links.
  course = join(mkdtempSync(join(tmpdir(), 'alter-registrar-')), 'ice');
  mkdirSync(join(course, 'sessions'), { recursive: true });
  copyFileSync(join(root, 'scripts/fixtures/session-valid-tutor-loop.json'), file('sessions', `${ID}.json`));
});

describe('scripts/draft-proposal.mjs', () => {
  it('writes a draft with every answer pre-filled and says what is left to fill', () => {
    const r = run('draft-proposal.mjs', course, ID);
    expect(r.code).toBe(0);
    const draft = JSON.parse(read('sessions', `${ID}.proposal.draft.json`));
    expect(draft.session).toBe(ID);
    expect(draft.sha256).toBe('31414601c2c29ca2dbd3e1ece38a3929fa18ed20ecfcf4d278bf8cef16b81871');
    expect(draft.evidence).toHaveLength(11);
    expect(draft.evidence.every((e: { outcome: unknown }) => e.outcome === null)).toBe(true);
    expect(r.stdout).toContain('11 evidence entries need an outcome');
    expect(r.stdout).toContain('4 nodes need a kind and a statement');
    expect(r.stdout).toContain('new:ice-open-lattice');
  });

  it('leaves the box valid with a draft in sessions/', () => {
    run('draft-proposal.mjs', course, ID);
    const r = run('check-box.mjs', course);
    expect(r.output).not.toContain('INVALID');
    expect(r.code).toBe(0);
  });

  it('exits 2 without arguments or when the session is not captured', () => {
    expect(run('draft-proposal.mjs').code).toBe(2);
    expect(run('draft-proposal.mjs', course, 'ses_missing').code).toBe(2);
  });
});

describe('scripts/merge-session.mjs', () => {
  it('merges the proposal, writes graph and evidence, and passes check-box', () => {
    copyFileSync(proposalFixture, file('sessions', `${ID}.proposal.json`));
    const r = run('merge-session.mjs', course, ID);
    expect(r.output).not.toContain('INVALID');
    expect(r.code).toBe(0);
    const graph = JSON.parse(read('graph.json'));
    expect(graph.nodes.map((n: { id: string }) => n.id)).toEqual([
      'floats-if-less-dense',
      'ice-open-lattice',
      'lakes-freeze-top-down',
      'solids-pack-tighter',
    ]);
    expect(graph.links).toHaveLength(1);
    expect(graph.extracted[ID].sha256).toBe('31414601c2c29ca2dbd3e1ece38a3929fa18ed20ecfcf4d278bf8cef16b81871');
    expect(read('evidence.jsonl').trim().split('\n')).toHaveLength(11);

    // The statuses that follow: the ice idea only succeeded on a new cue after the ladder ended.
    expect(run('status.mjs', course).stdout.trim().split('\n')).toEqual(
      [
        'floats-if-less-dense transferred',
        'ice-open-lattice transferred',
        'lakes-freeze-top-down transferred',
        'solids-pack-tighter recalled',
      ].map((line) => `${handle(line.split(' ')[0])} ${line}`),
    );
  });

  it('changes nothing when run again, and the next draft reports UP-TO-DATE', () => {
    copyFileSync(proposalFixture, file('sessions', `${ID}.proposal.json`));
    run('merge-session.mjs', course, ID);
    const [graph, evidence] = [read('graph.json'), read('evidence.jsonl')];
    expect(run('merge-session.mjs', course, ID).code).toBe(0);
    expect(read('graph.json')).toBe(graph);
    expect(read('evidence.jsonl')).toBe(evidence);

    const draft = run('draft-proposal.mjs', course, ID);
    expect(draft.code).toBe(0);
    expect(draft.stdout).toContain('UP-TO-DATE');
    expect(existsSync(file('sessions', `${ID}.proposal.draft.json`))).toBe(false);
  });

  it('writes nothing and exits 1 when the proposal changes a pre-filled field', () => {
    const proposal = JSON.parse(readFileSync(proposalFixture, 'utf8'));
    proposal.evidence[4].hints = 0;
    writeFileSync(file('sessions', `${ID}.proposal.json`), JSON.stringify(proposal));
    const r = run('merge-session.mjs', course, ID);
    expect(r.code).toBe(1);
    expect(r.output).toContain('evidence[4]: msg_14 is a tagged answer');
    expect(existsSync(file('graph.json'))).toBe(false);
    expect(existsSync(file('evidence.jsonl'))).toBe(false);
  });

  it('writes nothing and exits 1 when the merged graph would not pass check-graph', () => {
    const proposal = JSON.parse(readFileSync(proposalFixture, 'utf8'));
    proposal.links.push({ from: ['lakes-freeze-top-down'], to: 'ice-open-lattice', messages: ['msg_25'] });
    writeFileSync(file('sessions', `${ID}.proposal.json`), JSON.stringify(proposal));
    const r = run('merge-session.mjs', course, ID);
    expect(r.code).toBe(1);
    expect(r.output).toContain('cycle');
    expect(existsSync(file('graph.json'))).toBe(false);
  });

  it('exits 1 on a draft that still has blanks', () => {
    run('draft-proposal.mjs', course, ID);
    copyFileSync(file('sessions', `${ID}.proposal.draft.json`), file('sessions', `${ID}.proposal.json`));
    const r = run('merge-session.mjs', course, ID);
    expect(r.code).toBe(1);
    expect(r.output).toContain('evidence[0].outcome');
  });

  it('exits 2 without arguments or without a proposal', () => {
    expect(run('merge-session.mjs').code).toBe(2);
    expect(run('merge-session.mjs', course, ID).code).toBe(2);
  });
});
