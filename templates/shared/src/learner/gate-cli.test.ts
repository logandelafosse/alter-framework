import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs scripts/milestone-gate.mjs as the Orchestrator does: `node scripts/milestone-gate.mjs <course-dir> "<line>"`.

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const valid = join(root, 'scripts', 'fixtures', 'box', 'valid');

function gate(dir: string, line: string) {
  const r = spawnSync(process.execPath, [join(root, 'scripts', 'milestone-gate.mjs'), dir, line], { cwd: root, encoding: 'utf8' });
  return { code: r.status, stdout: r.stdout.trim() };
}

function course(): string {
  const dir = mkdtempSync(join(tmpdir(), 'alter-gate-'));
  cpSync(valid, dir, { recursive: true });
  return dir;
}

// In the fixture, key-movement and hash-ring are transferred.
describe('scripts/milestone-gate.mjs', () => {
  it('allows a line with a level whose gate the evidence meets', () => {
    expect(gate(course(), '- [ ] Week 1 — Rings. Level: apply. Gate: hash-ring transferred')).toEqual({ code: 0, stdout: 'ALLOWED' });
  });

  it('blocks a line with no level', () => {
    const r = gate(course(), '- [ ] Week 1 — Rings. Gate: hash-ring transferred');
    expect(r.code).toBe(1);
    expect(r.stdout).toContain('BLOCKED missing Level:');
  });

  it('blocks a line whose output file is missing, and allows it once the file exists', () => {
    const dir = course();
    const line = '- [ ] Week 1 — Rings. Level: apply. Output: outputs/ring.md (exercises: placing keys). Gate: hash-ring transferred';
    expect(gate(dir, line)).toEqual({ code: 1, stdout: 'BLOCKED outputs/ring.md does not exist' });
    mkdirSync(join(dir, 'outputs'));
    writeFileSync(join(dir, 'outputs', 'ring.md'), '# Ring\n');
    expect(gate(dir, line)).toEqual({ code: 0, stdout: 'ALLOWED' });
  });

  it('blocks a gate that does not test the milestone level, then reads the authored need from evidence', () => {
    const dir = course();
    const analyze = '- [ ] Week 1 — Rings. Level: analyze. Gate: hash-ring transferred';
    expect(gate(dir, analyze)).toEqual({ code: 1, stdout: 'BLOCKED gate does not test level analyze: add "<node> authored"' });
    expect(gate(dir, `${analyze}, hash-ring authored`)).toEqual({ code: 1, stdout: 'BLOCKED hash-ring need authored have none' });
  });
});
