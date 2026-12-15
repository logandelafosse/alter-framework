import { describe, expect, it } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './handle.ts';

const root = fileURLToPath(new URL('../../../../', import.meta.url));

function run(...args: string[]) {
  const r = spawnSync(process.execPath, [join(root, 'scripts', 'next-prompt.mjs'), ...args], {
    cwd: root,
    encoding: 'utf8',
  });
  return { code: r.status, stdout: r.stdout, output: `${r.stdout}${r.stderr}` };
}

const graph = {
  version: 1,
  nodes: [
    { id: 'hash-ring', kind: 'proposition', statement: 'A hash ring assigns each node an arc.', sources: [] },
    { id: 'key-movement', kind: 'skill', statement: 'Can say which keys move.', sources: [] },
  ],
  links: [],
  extracted: {},
};

function course(evidence = '') {
  const dir = mkdtempSync(join(tmpdir(), 'alter-practice-'));
  writeFileSync(join(dir, 'graph.json'), JSON.stringify(graph));
  if (evidence) writeFileSync(join(dir, 'evidence.jsonl'), evidence);
  return dir;
}

describe('scripts/next-prompt.mjs', () => {
  it('prints a practice tag that names nodes by handle, not by readable id', () => {
    const r = run(course(), '--today', '2026-12-10');
    expect(r.code).toBe(0);
    expect(r.stdout.trim()).toBe(`[practice nodes=${handle('hash-ring')} cue=familiar combined=1]`);
    expect(r.stdout).not.toContain('hash-ring');
  });

  it('hardens after three successes and eases after two failures', () => {
    const dir = course();
    const hard = run(dir, '--today', '2026-12-10', '--outcomes', 'success,success,success');
    expect(hard.stdout).toContain('combined=2');
    const easy = run(dir, '--today', '2026-12-10', '--outcomes', 'success,success,success,fail,fail');
    // Five prompts asked with two nodes due: the pool has turned to the other node.
    expect(easy.stdout.trim()).toBe(`[practice nodes=${handle('key-movement')} cue=familiar combined=1]`);
  });

  it('prints NOTHING DUE when every node is inside its interval', () => {
    const line = (node: string) =>
      JSON.stringify({
        node,
        date: '2026-12-10',
        source: { kind: 'session', ref: 'ses_a#msg_1' },
        outcome: 'success',
        cue: 'familiar',
        combined: 1,
        constraint: null,
        confidence: 70,
        hints: 0,
      });
    const dir = course(`${line('hash-ring')}\n${line('key-movement')}\n`);
    const r = run(dir, '--today', '2026-12-10');
    expect(r.code).toBe(0);
    expect(r.stdout.trim()).toBe('NOTHING DUE');
  });

  it('exits 2 on an unknown outcome', () => {
    const r = run(course(), '--outcomes', 'great');
    expect(r.code).toBe(2);
    expect(r.output).toContain('unknown outcome');
  });

  it('prints an author tag for a transferred node, then a critique tag with a separate FLAW line', () => {
    const line = (over: Record<string, unknown>) =>
      JSON.stringify({ node: 'hash-ring', date: '2026-12-01', source: { kind: 'session', ref: 'ses_a#msg_1' }, outcome: 'success', cue: 'new', combined: 1, constraint: null, confidence: 70, hints: 0, ...over });
    const seenToday = JSON.stringify({ node: 'key-movement', date: '2026-12-10', source: { kind: 'session', ref: 'ses_a#msg_2' }, outcome: 'success', cue: 'familiar', combined: 1, constraint: null, confidence: 70, hints: 0 });
    const transferred = `${line({})}\n${seenToday}\n`;
    expect(run(course(transferred), '--today', '2026-12-10').stdout).toBe(`[author nodes=${handle('hash-ring')}]\n`);

    const authored = `${transferred}${line({ task: 'author', date: '2026-12-02' })}\n`;
    const out = run(course(authored), '--today', '2026-12-10').stdout.split('\n');
    expect(out[0]).toBe(`[critique nodes=${handle('hash-ring')}]`);
    expect(out[1]).toBe('FLAW yes');
    expect(out[0]).not.toContain('FLAW');
  });
});

