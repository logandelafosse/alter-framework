import { describe, it, expect } from 'vitest';
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Runs the box checkers (scripts/check-*.mjs) as a user does: `node <checker> <files>`.
// Fixture names say what to expect: "<kind>-valid*" exits 0, "<kind>-invalid*" exits 1.

const root = fileURLToPath(new URL('../../../../', import.meta.url));
const scripts = join(root, 'scripts');
const fixtures = join(scripts, 'fixtures');

function run(cmd: string, args: string[]) {
  const r = spawnSync(cmd, args, { cwd: root, encoding: 'utf8' });
  return { code: r.status, output: `${r.stdout}${r.stderr}` };
}
const check = (script: string, ...args: string[]) => run(process.execPath, [join(scripts, script), ...args]);

// Each invalid fixture must fail for its own reason, not an incidental one.
const reasons: Record<string, string> = {
  'curriculum-invalid.md': 'missing section: ## Milestones',
  'library-invalid.md': 'expected at least 3 sources',
  'session-invalid.json': 'duplicate message id',
  'evidence-invalid-unknown-node.jsonl': 'unknown node "ghost"',
  'evidence-invalid-outcome.jsonl': 'line 2: outcome',
  'evidence-invalid-confidence.jsonl': 'confidence',
  'time-invalid.jsonl': 'line 2: activeMinutes: more than wallMinutes',
  'graph/invalid-dangling': 'no node "ghost"',
  'graph/invalid-cross-course': 'no node "valid-other:missing-node"',
  'graph/invalid-node-no-sources': 'node "b" has no sources',
  'graph/invalid-link-no-sources': 'link 0 (a -> b) has no sources',
  'graph/invalid-duplicate': 'duplicate node id "a"',
  'graph/invalid-cycle': 'cycle: a -> b -> c -> a',
  'graph/invalid-handle-collision': 'nodes "idea-6309" and "idea-24228" share handle n1f8443',
  'graph/invalid-shape': 'nodes[0].kind',
  'box/invalid': 'line 2: outcome',
  'box/invalid-evidence-without-graph': 'needs a graph.json',
};

type Case = { name: string; script: string; args: string[]; valid: boolean };

const graphFixture = join(fixtures, 'graph', 'valid', 'graph.json');
const fileCases: Case[] = readdirSync(fixtures)
  .map((name) => ({ name, m: name.match(/^(curriculum|library|evidence|session|time)-(valid|invalid)/) }))
  .filter(({ m }) => m !== null)
  .map(({ name, m }) => {
    const kind = m![1];
    const file = join(fixtures, name);
    return {
      name,
      script: `check-${kind}.mjs`,
      args: kind === 'evidence' ? [file, graphFixture] : [file],
      valid: m![2] === 'valid',
    };
  });

const dirCases = (sub: string, script: string, file: (dir: string) => string): Case[] =>
  readdirSync(join(fixtures, sub)).map((d) => ({
    name: `${sub}/${d}`,
    script,
    args: [file(join(fixtures, sub, d))],
    valid: d.startsWith('valid'),
  }));

const cases = [
  ...fileCases,
  ...dirCases('graph', 'check-graph.mjs', (d) => join(d, 'graph.json')),
  ...dirCases('box', 'check-box.mjs', (d) => d),
];

const checkers = ['check-curriculum.mjs', 'check-library.mjs', 'check-graph.mjs', 'check-evidence.mjs', 'check-session.mjs', 'check-box.mjs'];

describe('box checkers on their fixtures', () => {
  it.each(checkers)('%s has at least one valid and one invalid fixture', (script) => {
    const mine = cases.filter((c) => c.script === script);
    expect(mine.some((c) => c.valid)).toBe(true);
    expect(mine.some((c) => !c.valid)).toBe(true);
  });

  it.each(cases.filter((c) => c.valid))('$script accepts $name', ({ script, args }) => {
    const r = check(script, ...args);
    expect(r.output).not.toContain('INVALID');
    expect(r.code).toBe(0);
  });

  it.each(cases.filter((c) => !c.valid))('$script rejects $name', ({ name, script, args }) => {
    const r = check(script, ...args);
    expect(r.code).toBe(1);
    expect(reasons[name], `add a reason for ${name}`).toBeDefined();
    expect(r.output).toContain(reasons[name]);
  });

  it.each(checkers)('%s exits 2 without arguments', (script) => {
    expect(check(script).code).toBe(2);
  });
});

describe('committed courses', () => {
  const tracked = run('git', ['ls-files', 'courses']).output.split('\n');
  const courses = [...new Set(tracked.map((p) => p.split('/')).filter((p) => p.length > 2).map((p) => p[1]))];

  it('finds at least one committed course', () => {
    expect(courses.length).toBeGreaterThan(0);
  });

  it.each(courses)('check-box passes on courses/%s', (course) => {
    const r = check('check-box.mjs', join(root, 'courses', course));
    expect(r.output).not.toContain('INVALID');
    expect(r.code).toBe(0);
  });
});

describe('personal data stays out of git', () => {
  const ignored = (path: string) => run('git', ['check-ignore', '--quiet', '--no-index', path]).code === 0;

  it.each(['courses/any-course/sessions/ses_1.json', 'courses/any-course/sessions/ses_1.proposal.json', 'courses/any-course/sessions/ses_1.proposal.draft.json', 'courses/any-course/evidence.jsonl', 'courses/any-course/time.jsonl', 'courses/any-course/week-01.time.jsonl'])(
    'ignores %s',
    (path) => {
      expect(ignored(path)).toBe(true);
    },
  );

  it('still commits the graph', () => {
    expect(ignored('courses/any-course/graph.json')).toBe(false);
  });
});
