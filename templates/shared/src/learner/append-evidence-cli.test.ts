import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs scripts/append-evidence.mjs as the Orchestrator does after a lesson quiz export.

const root = fileURLToPath(new URL('../../../../', import.meta.url));

function run(...args: string[]) {
  const r = spawnSync(process.execPath, [join(root, 'scripts', 'append-evidence.mjs'), ...args], { cwd: root, encoding: 'utf8' });
  return { code: r.status, stdout: r.stdout, output: `${r.stdout}${r.stderr}` };
}

const GRAPH = {
  version: 1,
  nodes: [{ id: 'hash-ring', kind: 'proposition', statement: 'Keys and nodes sit on one ring.', sources: [{ session: 'ses_a', message: 'msg_1' }] }],
  links: [],
  extracted: {},
};

const line = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    node: 'hash-ring',
    date: '2026-12-03',
    source: { kind: 'external', ref: 'lesson:week-00#q1' },
    outcome: 'success',
    cue: 'familiar',
    combined: 1,
    constraint: null,
    confidence: 70,
    hints: 0,
    ...over,
  });

function course(withGraph = true) {
  const dir = mkdtempSync(join(tmpdir(), 'alter-append-'));
  if (withGraph) writeFileSync(join(dir, 'graph.json'), JSON.stringify(GRAPH));
  return dir;
}
function exported(dir: string, text: string) {
  const file = join(dir, 'week-00.evidence.jsonl');
  writeFileSync(file, text);
  return file;
}
const lines = (dir: string) => readFileSync(join(dir, 'evidence.jsonl'), 'utf8').trim().split('\n');

describe('scripts/append-evidence.mjs', () => {
  it('appends a multi-line export, including two answers on the same node and day', () => {
    const dir = course();
    const q2 = line({ source: { kind: 'external', ref: 'lesson:week-00#q2' }, outcome: 'partial' });
    const r = run(dir, exported(dir, `${line()}\n${q2}\n`));
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('APPENDED: 2 lines');
    expect(lines(dir)).toHaveLength(2);
  });

  it('skips lines already present, so importing the same export twice changes nothing', () => {
    const dir = course();
    const file = exported(dir, `${line()}\n`);
    expect(run(dir, file).code).toBe(0);
    const again = run(dir, file);
    expect(again.code).toBe(0);
    expect(again.stdout).toContain('APPENDED: 0 lines');
    expect(again.stdout).toContain('(1 already present)');
    expect(lines(dir)).toHaveLength(1);
  });

  it('adds a newline before appending when the existing file lacks one', () => {
    const dir = course();
    writeFileSync(join(dir, 'evidence.jsonl'), line({ source: { kind: 'external', ref: 'x#1' } }));
    expect(run(dir, exported(dir, `${line()}\n`)).code).toBe(0);
    expect(lines(dir)).toHaveLength(2);
  });

  it('refuses session evidence and writes nothing', () => {
    const dir = course();
    const r = run(dir, exported(dir, `${line()}\n${line({ source: { kind: 'session', ref: 'ses_a#msg_2' } })}\n`));
    expect(r.code).toBe(1);
    expect(r.output).toContain('line 2: source.kind "session"');
    expect(existsSync(join(dir, 'evidence.jsonl'))).toBe(false);
  });

  it('refuses a node that is not in the graph', () => {
    const dir = course();
    const r = run(dir, exported(dir, `${line({ node: 'ghost' })}\n`));
    expect(r.code).toBe(1);
    expect(r.output).toContain('unknown node "ghost"');
  });

  it('exits 1 without a graph and 2 on bad usage', () => {
    const dir = course(false);
    expect(run(dir, exported(dir, `${line()}\n`)).code).toBe(1);
    expect(run().code).toBe(2);
  });
});
