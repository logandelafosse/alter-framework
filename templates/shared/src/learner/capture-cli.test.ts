import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs scripts/capture-session.mjs as a user does, on the synthetic Claude Code fixture.
const claudeCodeFile = fileURLToPath(new URL('./fixtures/capture-claude-code.jsonl', import.meta.url));

describe('scripts/capture-session.mjs', () => {
  const root = fileURLToPath(new URL('../../../../', import.meta.url));
  const node = (script: string, ...args: string[]) => {
    const r = spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { cwd: root, encoding: 'utf8' });
    return { code: r.status, output: `${r.stdout}${r.stderr}` };
  };

  it('captures a Claude Code transcript into the course, the same bytes each run, and check-session accepts it', () => {
    const course = mkdtempSync(join(tmpdir(), 'alter-capture-'));
    try {
      const written = join(course, 'sessions', '00000000-0000-4000-8000-00000000c0de.json');
      const first = node('capture-session.mjs', '--claude-code', claudeCodeFile, '--course', course);
      expect(first.output).toContain('5 messages');
      expect(first.code).toBe(0);
      const bytes = readFileSync(written, 'utf8');

      expect(node('capture-session.mjs', '--claude-code', claudeCodeFile, '--course', course).code).toBe(0);
      expect(readFileSync(written, 'utf8')).toBe(bytes);

      const check = node('check-session.mjs', written);
      expect(check.output).toContain('VALID');
      expect(check.code).toBe(0);
    } finally {
      rmSync(course, { recursive: true, force: true });
    }
  });

  it('exits 2 on bad usage', () => {
    expect(node('capture-session.mjs').code).toBe(2);
    expect(node('capture-session.mjs', '--claude-code', claudeCodeFile).code).toBe(2);
    expect(node('capture-session.mjs', '--claude-code', claudeCodeFile, '--opencode', 'ses_1', '--course', '.').code).toBe(2);
  });

  it('exits 2 when the course folder does not exist', () => {
    expect(node('capture-session.mjs', '--claude-code', claudeCodeFile, '--course', join(tmpdir(), 'alter-no-such-course')).code).toBe(2);
  });
});
