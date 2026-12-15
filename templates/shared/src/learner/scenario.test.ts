import { describe, expect, it } from 'vitest';
import { checkPasses, cliRejected, parseScenario, scenarioTargets } from './scenario.ts';
import type { Evidence, Graph } from './types.ts';

const node = (id: string) => ({ id, kind: 'proposition' as const, statement: `${id}.`, sources: [] });
const graph: Graph = {
  version: 1,
  nodes: [node('policy-route-vs-sdwan-rule'), node('rpf-check'), node('sdwan-implicit-rule'), node('static-route-distance-vs-priority')],
  links: [],
  extracted: {},
};
const SOURCE = 'https://docs.fortinet.com/document/fortigate/8.0.3/administration-guide/123/policy-routes';
const sources = `- url: ${SOURCE}\n`;

const scenario = () => ({
  version: 1,
  course: 'fortinet-sdwan-nse4-nse5',
  id: 'pbr-shadows-sdwan',
  title: 'Traffic ignores the SD-WAN rule',
  nodes: ['policy-route-vs-sdwan-rule'],
  fortios: '8.0',
  source: SOURCE,
  ticket: 'Users on the LAN say web traffic leaves on WAN2 even though SD-WAN should prefer WAN1.',
  tools: ['diagnose firewall proute list', 'diagnose debug flow'],
  base: ['config router static', 'end'],
  fault: ['config router policy', 'edit 1', 'set input-device "port3"', 'set output-device "port2"', 'next', 'end'],
  netem: [{ wan: 'wan2', args: '40ms 1%' }],
  fix: ['config router policy', 'delete 1', 'end'],
  checks: [{ id: 'egress-wan1', on: 'fgt' as const, run: 'diagnose firewall proute list', expect: 'oif=port1' }],
  root_cause: 'Policy route 1 matches LAN traffic before the SD-WAN rule is evaluated.',
});

function errorsOf(input: unknown): string {
  const r = parseScenario(input, graph, sources);
  if (r.ok) throw new Error('expected the scenario to be rejected');
  return r.errors.join('\n');
}

describe('parseScenario', () => {
  it('accepts a complete scenario', () => {
    expect(parseScenario(scenario(), graph, sources).ok).toBe(true);
  });

  it('rejects unknown keys and nodes outside the graph', () => {
    const s = { ...scenario(), extra: 1, nodes: ['nope'] };
    const errors = errorsOf(s);
    expect(errors).toContain('extra: unknown key');
    expect(errors).toContain('nope is not a node in graph.json');
  });

  it('requires a source listed in the course', () => {
    expect(errorsOf({ ...scenario(), source: 'https://example.com/blog' })).toContain('not a URL listed');
  });

  it('refuses CLI that would cost the runner the VM or its access', () => {
    const errors = errorsOf({ ...scenario(), fault: ['execute factoryreset'], fix: ['config system admin'] });
    expect(errors).toContain('fault[0]: reboots, wipes or restores the VM');
    expect(errors).toContain('fix[0]: changes admin accounts');
  });

  it('refuses a fault or fix with no lines, and a check with a bad pattern', () => {
    const s = { ...scenario(), fault: [], checks: [{ id: 'x', on: 'fgt', run: 'get system status', expect: '(' }] };
    const errors = errorsOf(s);
    expect(errors).toContain('fault: needs at least 1 item');
    expect(errors).toContain('checks[0].expect: not a regular expression');
  });

  it('refuses a check whose pattern matches its own command', () => {
    const s = { ...scenario(), checks: [{ id: 'x', on: 'fgt', run: 'get router info routing-table all', expect: 'routing-table' }] };
    expect(errorsOf(s)).toContain('matches the command text');
  });

  it('refuses a ticket that states the root cause', () => {
    const s = scenario();
    expect(errorsOf({ ...s, ticket: `${s.ticket} ${s.root_cause}` })).toContain('gives away the root cause');
  });

  it('accepts only lab netem arguments', () => {
    expect(errorsOf({ ...scenario(), netem: [{ wan: 'wan3', args: 'slow' }] })).toMatch(/wan1 or wan2[\s\S]*"down", "clear"/);
  });
});

const ev = (node: string, outcome: Evidence['outcome'], date: string): Evidence => ({
  node, date, outcome, source: { kind: 'session', ref: 's#m' }, cue: 'familiar', combined: 1, constraint: null, confidence: null, hints: 0, task: 'recall',
});

describe('scenarioTargets', () => {
  it('picks latest misses, fails first, and skips covered nodes', () => {
    const evidence = [
      ev('rpf-check', 'partial', '2026-12-08'),
      ev('policy-route-vs-sdwan-rule', 'fail', '2026-12-08'),
      ev('sdwan-implicit-rule', 'fail', '2026-12-08'),
      ev('static-route-distance-vs-priority', 'fail', '2026-12-01'),
      ev('static-route-distance-vs-priority', 'success', '2026-12-08'),
    ];
    const targets = scenarioTargets(graph, evidence, new Set(['sdwan-implicit-rule']));
    expect(targets.map((t) => `${t.node}:${t.outcome}`)).toEqual(['policy-route-vs-sdwan-rule:fail', 'rpf-check:partial']);
  });
});

describe('check output', () => {
  it('matches the expect pattern per line', () => {
    const check = scenario().checks[0];
    expect(checkPasses(check, 'id=1 ...\n  oif=port1 gwy=10.101.0.1')).toBe(true);
    expect(checkPasses(check, 'oif=port2')).toBe(false);
  });

  it('finds the line FortiOS rejected', () => {
    expect(cliRejected('FGT # set foo bar\ncommand parse error before \'foo\'\nCommand fail. Return code -61')).toBe("command parse error before 'foo'");
    expect(cliRejected('FGT (static) # end\nFGT #')).toBeNull();
  });
});

describe('scenarioTargets and higher-order tasks', () => {
  it('picks targets from recall answers only', () => {
    const graph = { version: 1 as const, nodes: [{ id: 'rpf-check', kind: 'proposition' as const, statement: 'RPF.', sources: [] }], links: [], extracted: {} };
    const recalled = { ...ev('rpf-check', 'success', '2026-12-01') };
    const failedAuthor = { ...ev('rpf-check', 'fail', '2026-12-02'), task: 'author' as const };
    expect(scenarioTargets(graph, [recalled, failedAuthor], new Set())).toEqual([]);
    expect(scenarioTargets(graph, [failedAuthor, { ...ev('rpf-check', 'fail', '2026-12-03') }], new Set())).toEqual([
      { node: 'rpf-check', outcome: 'fail', date: '2026-12-03' },
    ]);
  });
});

