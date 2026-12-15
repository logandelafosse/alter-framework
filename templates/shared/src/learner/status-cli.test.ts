import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handle } from './handle.ts';

// Runs scripts/status.mjs as the Tutor does: `node scripts/status.mjs <course-dir>`.

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const box = join(root, 'scripts', 'fixtures', 'box');

function status(...args: string[]) {
  const r = spawnSync(process.execPath, [join(root, 'scripts', 'status.mjs'), ...args], { cwd: root, encoding: 'utf8' });
  return { code: r.status, stdout: r.stdout, output: `${r.stdout}${r.stderr}` };
}

describe('scripts/status.mjs', () => {
  it('prints each node of the graph with the status its evidence gives', () => {
    // scripts/fixtures/box/valid/evidence.jsonl, by node:
    // key-movement: one success from a new cue → transferred
    // place-a-key: only a partial → taught
    // hash-ring: one success from a new cue, under a constraint on one day → transferred
    // node-owns-arc: a success after the full answer (hints 4) is a fail → taught
    const r = status(join(box, 'valid'));
    expect(r.code).toBe(0);
    expect(r.stdout.trim().split('\n')).toEqual(
      [
        'hash-ring transferred',
        'node-owns-arc taught',
        'consistent-hashing-key-movement transferred',
        'place-a-key taught',
      ].map((line) => `${handle(line.split(' ')[0])} ${line}`),
    );
  });

  it('marks every node taught when the course has no evidence yet', () => {
    const r = status(join(box, 'valid-other'));
    expect(r.code).toBe(0);
    expect(r.stdout.trim()).toBe(`${handle('modulo-hashing')} modulo-hashing taught`);
  });

  it('says so and exits 0 when the course has no graph yet', () => {
    const dir = mkdtempSync(join(tmpdir(), 'alter-status-'));
    const r = status(dir);
    expect(r.code).toBe(0);
    expect(r.stdout).toContain('NO GRAPH');
  });

  it('exits 1 with the checker errors when the evidence is invalid', () => {
    const r = status(join(box, 'invalid'));
    expect(r.code).toBe(1);
    expect(r.output).toContain('line 2: outcome');
  });

  it('exits 1 when the graph is invalid', () => {
    const dir = mkdtempSync(join(tmpdir(), 'alter-status-'));
    writeFileSync(join(dir, 'graph.json'), '{"version": 2}');
    const r = status(dir);
    expect(r.code).toBe(1);
    expect(r.output).toContain('version');
  });

  it('exits 2 without arguments or on a missing folder', () => {
    expect(status().code).toBe(2);
    expect(status(join(box, 'no-such-course')).code).toBe(2);
  });
});
