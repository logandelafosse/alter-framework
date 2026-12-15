import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs scripts/session-report.mjs as the Orchestrator does.

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const valid = join(root, 'scripts', 'fixtures', 'box', 'valid');

function report(...args: string[]) {
  const r = spawnSync(process.execPath, [join(root, 'scripts', 'session-report.mjs'), ...args], { cwd: root, encoding: 'utf8' });
  return { code: r.status, lines: r.stdout.trim().split('\n') };
}

describe('scripts/session-report.mjs', () => {
  it('ends with the reliance line for the last seven days', () => {
    // The fixture's three answers: ses_fixture#msg_3 (two nodes, hints 1 and 2, counted once),
    // causer (no hints), and outputs/essay.md (hints 4, the full answer).
    const r = report(valid, '--today', '2026-12-05');
    expect(r.code).toBe(0);
    expect(r.lines.at(-1)).toBe('RELIANCE answers=3 hinted=2 given=1 HEAVY');
  });

  it('counts nothing once the answers are older than seven days', () => {
    expect(report(valid, '--today', '2026-12-20').lines.at(-1)).toBe('RELIANCE answers=0 hinted=0 given=0');
  });

  it('rejects a malformed --today', () => {
    expect(report(valid, '--today', 'tomorrow').code).toBe(2);
  });
});
