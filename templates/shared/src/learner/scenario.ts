import type { Evidence, Graph, Outcome, Result } from './types.ts';
import { SLUG, at, checkKeys, isNonEmptyString, isOneOf } from './shape.ts';

// A lab scenario is a break-it-then-fix-it ticket for a course's hands-on lab, aimed at
// nodes the learner missed. The build-lab-scenario skill writes
// courses/<slug>/scenarios/<id>.json; labs/fortinet/scenario.mjs applies it to the lab.
//
// The runner proves a scenario before the learner sees it: from the clean snapshot it
// applies `base` and every check must pass, applies `fault` and at least one must fail,
// applies `fix` and every check must pass again.

export const FORTIOS_VERSIONS = ['8.0', '7.6'] as const;
export const CHECK_TARGETS = ['fgt', 'client'] as const;
export const WANS = ['wan1', 'wan2'] as const;

export type Check = {
  id: string;
  on: (typeof CHECK_TARGETS)[number]; // FortiGate CLI over SSH, or a shell in the LAN client
  run: string;
  expect: string; // a regular expression the output matches when the lab works
};

export type Netem = { wan: (typeof WANS)[number]; args: string }; // args as `lab netem <wan> <args>`

export type Scenario = {
  version: 1;
  course: string;
  id: string;
  title: string;
  nodes: string[];
  fortios: (typeof FORTIOS_VERSIONS)[number];
  source: string; // a URL from the course's library.md or objectives.md
  ticket: string; // what the learner is told: symptoms only
  tools: string[]; // the diagnostics the learner may use
  base: string[]; // FortiOS CLI lines that build the working setup
  fault: string[]; // CLI lines that break it
  netem: Netem[]; // link conditions applied with the fault
  fix: string[]; // the reference fix
  checks: Check[];
  root_cause: string; // what the learner must name for a success
};

const SCENARIO_KEYS = [
  'version', 'course', 'id', 'title', 'nodes', 'fortios', 'source', 'ticket', 'tools',
  'base', 'fault', 'netem', 'fix', 'checks', 'root_cause',
];
const CHECK_KEYS = ['id', 'on', 'run', 'expect'];
const NETEM_KEYS = ['wan', 'args'];

// CLI the runner cannot recover from: it would lose the VM, its license or the runner's own access.
const FORBIDDEN_CLI: [RegExp, string][] = [
  [/^\s*execute\s+(factoryreset|reboot|shutdown|restore|formatlogdisk|erase-disk)/i, 'reboots, wipes or restores the VM'],
  [/^\s*config\s+system\s+(admin|accprofile)\b/i, 'changes admin accounts, which can lock the runner out'],
  [/^\s*config\s+system\s+(fortiguard|central-management)\b/i, 'changes licensing or management, which the trial needs'],
  [/^\s*set\s+allowaccess\b(?!.*\bssh\b)/i, 'sets allowaccess without ssh, which can lock the runner out'],
];

function stringList(x: unknown, path: string, errors: string[], min: number): string[] {
  if (!Array.isArray(x)) {
    errors.push(`${path}: expected an array`);
    return [];
  }
  if (x.length < min) errors.push(`${path}: needs at least ${min} item${min === 1 ? '' : 's'}`);
  x.forEach((v, i) => {
    if (!isNonEmptyString(v)) errors.push(`${at(path, i)}: expected a non-empty string`);
  });
  return x.filter(isNonEmptyString);
}

function cliList(x: unknown, path: string, errors: string[], min: number): string[] {
  const lines = stringList(x, path, errors, min);
  lines.forEach((line, i) => {
    for (const [rule, why] of FORBIDDEN_CLI) if (rule.test(line)) errors.push(`${at(path, i)}: ${why}`);
  });
  return lines;
}

// `sources` is the text of library.md and objectives.md; the scenario's source must be one of their URLs.
export function parseScenario(input: unknown, graph: Graph, sources: string): Result<Scenario> {
  const errors: string[] = [];
  if (!checkKeys(input, SCENARIO_KEYS, '', errors)) return { ok: false, errors };
  const x = input;

  if (x.version !== 1) errors.push('version: must be 1');
  for (const k of ['course', 'title', 'ticket', 'root_cause'] as const) {
    if (!isNonEmptyString(x[k])) errors.push(`${k}: expected a non-empty string`);
  }
  if (typeof x.id !== 'string' || !SLUG.test(x.id)) errors.push('id: expected a slug');
  if (!isOneOf(x.fortios, FORTIOS_VERSIONS)) errors.push(`fortios: expected one of ${FORTIOS_VERSIONS.join(', ')}`);

  const known = new Set(graph.nodes.map((n) => n.id));
  stringList(x.nodes, 'nodes', errors, 1).forEach((id, i) => {
    if (!known.has(id)) errors.push(`${at('nodes', i)}: ${id} is not a node in graph.json`);
  });

  if (!isNonEmptyString(x.source) || !/^https?:\/\//.test(x.source)) errors.push('source: expected a URL');
  else if (!sources.includes(x.source)) errors.push('source: not a URL listed in library.md or objectives.md');

  stringList(x.tools, 'tools', errors, 1);
  cliList(x.base, 'base', errors, 0);
  cliList(x.fault, 'fault', errors, 1);
  cliList(x.fix, 'fix', errors, 1);

  if (!Array.isArray(x.netem)) errors.push('netem: expected an array');
  else
    x.netem.forEach((n, i) => {
      const path = at('netem', i);
      if (!checkKeys(n, NETEM_KEYS, path, errors)) return;
      if (!isOneOf(n.wan, WANS)) errors.push(`${at(path, 'wan')}: expected wan1 or wan2`);
      if (!isNonEmptyString(n.args) || !/^(down|clear|\d+ms( \d+(\.\d+)?%)?)$/.test(n.args)) {
        errors.push(`${at(path, 'args')}: expected "down", "clear" or "<n>ms [<loss>%]"`);
      }
    });

  if (!Array.isArray(x.checks) || x.checks.length === 0) errors.push('checks: needs at least 1 item');
  else {
    const ids = new Set<string>();
    x.checks.forEach((c, i) => {
      const path = at('checks', i);
      if (!checkKeys(c, CHECK_KEYS, path, errors)) return;
      if (typeof c.id !== 'string' || !SLUG.test(c.id)) errors.push(`${at(path, 'id')}: expected a slug`);
      else if (ids.has(c.id)) errors.push(`${at(path, 'id')}: duplicate ${c.id}`);
      else ids.add(c.id);
      if (!isOneOf(c.on, CHECK_TARGETS)) errors.push(`${at(path, 'on')}: expected fgt or client`);
      if (!isNonEmptyString(c.run)) errors.push(`${at(path, 'run')}: expected a non-empty string`);
      if (!isNonEmptyString(c.expect)) errors.push(`${at(path, 'expect')}: expected a non-empty string`);
      else {
        try {
          // FortiOS echoes the command, so a pattern the command itself matches would always pass.
          if (isNonEmptyString(c.run) && new RegExp(c.expect, 'm').test(c.run)) {
            errors.push(`${at(path, 'expect')}: matches the command text, so the echo alone would pass`);
          }
        } catch (err) {
          errors.push(`${at(path, 'expect')}: not a regular expression (${(err as Error).message})`);
        }
      }
    });
  }

  if (isNonEmptyString(x.ticket) && isNonEmptyString(x.root_cause) && x.ticket.includes(x.root_cause)) {
    errors.push('ticket: gives away the root cause');
  }

  return errors.length ? { ok: false, errors } : { ok: true, value: x as unknown as Scenario };
}

export type Target = { node: string; outcome: Exclude<Outcome, 'success'>; date: string };

// Nodes to drill next: those whose latest recall answer was a fail or a partial and that no
// scenario covers yet. Author and critique answers measure other work, so they never pick a
// target. Fails come before partials; older misses come first.
export function scenarioTargets(graph: Graph, evidence: readonly Evidence[], covered: ReadonlySet<string>): Target[] {
  const latest = new Map<string, Evidence>();
  for (const e of evidence) {
    if (e.task !== 'recall') continue;
    const prev = latest.get(e.node);
    if (!prev || e.date >= prev.date) latest.set(e.node, e);
  }
  const targets: Target[] = [];
  for (const node of graph.nodes) {
    const e = latest.get(node.id);
    if (!e || e.outcome === 'success' || covered.has(node.id)) continue;
    targets.push({ node: node.id, outcome: e.outcome, date: e.date });
  }
  const rank = { fail: 0, partial: 1 } as const;
  return targets.sort((a, b) => rank[a.outcome] - rank[b.outcome] || a.date.localeCompare(b.date));
}

// Whether a check's output shows a working lab.
export function checkPasses(check: Check, output: string): boolean {
  return new RegExp(check.expect, 'm').test(output);
}

// FortiOS prints these when a CLI line is rejected.
export function cliRejected(output: string): string | null {
  const m = output.match(/^.*(Command fail|command parse error|Unknown action|entry not found|value parse error).*$/im);
  return m ? m[0].trim() : null;
}
