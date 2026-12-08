import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseTimeFile } from './clock.ts';

// Runs scripts/log-time.mjs, time-report.mjs and capture-session.mjs as a user does,
// on a copy of the valid fixture course.

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const fixtureCourse = join(root, 'scripts', 'fixtures', 'box', 'valid');
const claudeCodeFile = fileURLToPath(new URL('./fixtures/capture-claude-code.jsonl', import.meta.url));

function node(script: string, ...args: string[]) {
  const r = spawnSync(process.execPath, [join(root, 'scripts', script), ...args], { cwd: root, encoding: 'utf8' });
  return { code: r.status, output: `${r.stdout}${r.stderr}` };
}

function withCourse(fn: (course: string) => void) {
  const dir = mkdtempSync(join(tmpdir(), 'alter-time-'));
  const course = join(dir, 'course');
  cpSync(fixtureCourse, course, { recursive: true });
  rmSync(join(course, 'time.jsonl'), { force: true });
  try {
    fn(course);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const entries = (course: string) => {
  const parsed = parseTimeFile(readFileSync(join(course, 'time.jsonl'), 'utf8'));
  if (!parsed.ok) throw new Error(parsed.errors.join('\n'));
  return parsed.value;
};

describe('scripts/log-time.mjs', () => {
  it('times a captured session, and skips it when nothing changed', () => {
    withCourse((course) => {
      const first = node('log-time.mjs', course, '--session', 'ses_fixture');
      expect(first.code).toBe(0);
      expect(first.output).toContain('LOGGED: ses_fixture mode=tutor');
      const again = node('log-time.mjs', course, '--session', 'ses_fixture');
      expect(again.output).toContain('SKIPPED: ses_fixture');
      expect(entries(course)).toHaveLength(1);
    });
  });

  it('imports a lesson export and logs manual time with its options', () => {
    withCourse((course) => {
      const exported = join(course, 'week-01.time.jsonl');
      writeFileSync(
        exported,
        '{"ref":"lesson:week-01","mode":"lesson","date":"2026-12-04","start":"2026-12-04T18:10:00.000Z","activeMinutes":15,"wallMinutes":30,"nodes":["hash-ring"],"note":null}\n',
      );
      expect(node('log-time.mjs', course, '--import', exported).code).toBe(0);
      const manual = node('log-time.mjs', course, '--manual', '--mode', 'lab', '--minutes', '40', '--date', '2026-12-05', '--nodes', 'hash-ring', '--note', 'IPsec lab');
      expect(manual.code).toBe(0);
      const [lesson, lab] = entries(course);
      expect(lesson.ref).toBe('lesson:week-01');
      expect(lab).toMatchObject({ mode: 'lab', date: '2026-12-05', activeMinutes: 40, wallMinutes: 40, nodes: ['hash-ring'], note: 'IPsec lab', start: null });
      expect(lab.ref).toMatch(/^manual:/);

      const report = node('time-report.mjs', course);
      expect(report.code).toBe(0);
      expect(report.output).toContain('TIME total active=55m wall=1h 10m entries=2');
      expect(report.output).toContain('MODE lesson active=15m');
      expect(report.output).toContain('MODE lab active=40m');
      expect(report.output).toContain('WEEK 2026-W49');
    });
  });

  it('rejects an invalid import or manual entry without writing', () => {
    withCourse((course) => {
      const bad = join(course, 'bad.jsonl');
      writeFileSync(bad, '{"ref":"x"}\n');
      expect(node('log-time.mjs', course, '--import', bad).code).toBe(1);
      const manual = node('log-time.mjs', course, '--manual', '--mode', 'nap', '--minutes', '0');
      expect(manual.code).toBe(1);
      expect(manual.output).toContain('--mode');
      expect(manual.output).toContain('--minutes');
      expect(existsSync(join(course, 'time.jsonl'))).toBe(false);
    });
  });

  it('refuses to append to an invalid time.jsonl', () => {
    withCourse((course) => {
      writeFileSync(join(course, 'time.jsonl'), 'not json\n');
      const r = node('log-time.mjs', course, '--session', 'ses_fixture');
      expect(r.code).toBe(1);
      expect(r.output).toContain('line 1: invalid JSON');
    });
  });

  it('exits 2 on bad usage', () => {
    withCourse((course) => {
      expect(node('log-time.mjs').code).toBe(2);
      expect(node('log-time.mjs', course).code).toBe(2);
      expect(node('log-time.mjs', course, '--session', 'a', '--manual').code).toBe(2);
      expect(node('log-time.mjs', course, '--session', 'a', '--minutes', '5').code).toBe(2);
      expect(node('log-time.mjs', join(course, 'nope'), '--session', 'a').code).toBe(2);
    });
  });
});

describe('scripts/time-report.mjs', () => {
  it('reports zeros for a course with no time log', () => {
    withCourse((course) => {
      const r = node('time-report.mjs', course);
      expect(r.code).toBe(0);
      expect(r.output.trim()).toBe('TIME total active=0m wall=0m entries=0');
    });
  });
});

describe('scripts/capture-session.mjs', () => {
  it('logs the captured session to time.jsonl', () => {
    withCourse((course) => {
      const r = node('capture-session.mjs', '--claude-code', claudeCodeFile, '--course', course);
      expect(r.code).toBe(0);
      expect(r.output).toContain('LOGGED: 00000000-0000-4000-8000-00000000c0de');
      expect(node('capture-session.mjs', '--claude-code', claudeCodeFile, '--course', course).output).toContain('SKIPPED');
      expect(entries(course)).toHaveLength(1);
    });
  });
});
