#!/usr/bin/env node
// Apply a lab scenario (courses/<slug>/scenarios/<id>.json) to the FortiGate lab.
//
//   validate  prove it: from the snapshot, base passes every check, fault fails one, fix passes all
//   run       reset, build base, break it, print the ticket for the learner
//   check     run the checks now: FIXED or STILL BROKEN (never shows the root cause)
//
// Usage: node labs/fortinet/scenario.mjs <validate|run|check> <course-dir> <scenario.json> [--vm fgt80] [--snapshot clean]
// Needs: the VM's admin account to accept ~/.ssh/alter-lab.pub (see README). It starts the isp and, when a check runs
// on the client, the lan-client VM itself.
// Exit 0 on VALID / ran / FIXED, 1 on a failed validation or STILL BROKEN, 2 on usage, IO or lab errors.

import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkPasses, cliRejected } from '../../templates/shared/src/learner/scenario.ts';
import { loadBox, readScenario } from '../../scripts/lib/scenario-box.mjs';

const LAB = join(dirname(fileURLToPath(import.meta.url)), 'lab');
const USAGE = 'node labs/fortinet/scenario.mjs <validate|run|check> <course-dir> <scenario.json> [--vm fgt80] [--snapshot clean]';
const SSH_KEY = process.env.FGT_SSH_KEY ?? join(process.env.HOME, '.ssh', 'alter-lab');
const SSH_OPTS = ['-T', '-i', SSH_KEY, '-o', 'IdentitiesOnly=yes', '-o', 'BatchMode=yes', '-o', 'StrictHostKeyChecking=no', '-o', 'UserKnownHostsFile=/dev/null', '-o', 'LogLevel=ERROR', '-o', 'ConnectTimeout=5'];

const args = process.argv.slice(2);
function flag(name, fallback) {
  const i = args.indexOf(name);
  if (i === -1) return fallback;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
}
const vm = flag('--vm', process.env.FGT_VM ?? 'fgt80');
const snapshot = flag('--snapshot', 'clean');
const [mode, course, file] = args;
if (!['validate', 'run', 'check'].includes(mode) || !course || !file) {
  console.error(`Usage: ${USAGE}`);
  process.exit(2);
}

const parsed = readScenario(file, loadBox(course));
if (!parsed.ok) {
  console.error(`INVALID: ${file}`);
  for (const e of parsed.errors) console.error(`  - ${e}`);
  process.exit(1);
}
const s = parsed.value;

function fail(message) {
  console.error(`ERROR: ${message}`);
  process.exit(2);
}

function lab(...labArgs) {
  const r = spawnSync(LAB, labArgs, { encoding: 'utf8' });
  if (r.status !== 0) fail(`lab ${labArgs.join(' ')} failed: ${(r.stderr || r.stdout).trim()}`);
  return r.stdout.trim();
}

function sleep(seconds) {
  spawnSync('sleep', [String(seconds)]);
}

// The VM's port1 address, waiting for DHCP and SSH after a reset.
function waitForFortiGate(timeoutSeconds = 240) {
  const deadline = Date.now() + timeoutSeconds * 1000;
  while (Date.now() < deadline) {
    const r = spawnSync(LAB, ['ip', vm], { encoding: 'utf8' });
    const ip = r.status === 0 ? r.stdout.trim() : '';
    if (ip && spawnSync('ssh', [...SSH_OPTS, `admin@${ip}`], { input: 'get system status\n', encoding: 'utf8' }).status === 0) return ip;
    sleep(5);
  }
  fail(`${vm} did not answer SSH within ${timeoutSeconds}s; check 'lab console ${vm}' and its ssh-public-key1`);
}

let ip = null;
function fortigate(lines) {
  ip ??= waitForFortiGate(15);
  const r = spawnSync('ssh', [...SSH_OPTS, `admin@${ip}`], { input: `${lines.join('\n')}\n`, encoding: 'utf8' });
  return `${r.stdout}${r.stderr}`;
}

function apply(lines, label) {
  if (lines.length === 0) return;
  const rejected = cliRejected(fortigate(lines));
  if (rejected) {
    console.log(`INVALID: the FortiGate rejected ${label}: ${rejected}`);
    process.exit(1);
  }
}

// Runs on the lan-client VM. A failing command is a result for the check, not a lab error.
function client(command) {
  const r = spawnSync(LAB, ['client', 'sh', command], { encoding: 'utf8' });
  return `${r.stdout}${r.stderr}`;
}

const usesClient = s.checks.some((c) => c.on === 'client');

function reset() {
  console.log(`Resetting ${vm} to snapshot ${snapshot}...`);
  lab('isp', 'up');
  if (usesClient) lab('client', 'up');
  lab('reset', vm, snapshot);
  lab('netem', 'wan1', 'clear');
  lab('netem', 'wan2', 'clear');
  ip = waitForFortiGate();
}

// A new lease after each config stage, so DHCP and gateway changes reach the client. No lease is a check result.
function renewClient() {
  if (usesClient) client('renew-lan');
}

// Runs every check and prints one line each. Returns how many passed.
function runChecks(label) {
  let passed = 0;
  for (const c of s.checks) {
    const ok = checkPasses(c, c.on === 'fgt' ? fortigate([c.run]) : client(c.run));
    if (ok) passed++;
    console.log(`  ${ok ? 'PASS' : 'FAIL'} ${c.id}${label ? ` (${label})` : ''}`);
  }
  return passed;
}

if (mode === 'validate') {
  reset();
  apply(s.base, 'base');
  renewClient();
  if (runChecks('base') !== s.checks.length) {
    console.log('INVALID: the base setup does not pass every check, so the checks cannot tell broken from fixed');
    process.exit(1);
  }
  apply(s.fault, 'fault');
  for (const n of s.netem) lab('netem', n.wan, ...n.args.split(' '));
  renewClient();
  if (runChecks('fault') === s.checks.length) {
    console.log('INVALID: every check still passes after the fault, so the fault breaks nothing the checks see');
    process.exit(1);
  }
  apply(s.fix, 'fix');
  renewClient();
  if (runChecks('fix') !== s.checks.length) {
    console.log('INVALID: the reference fix does not pass every check');
    process.exit(1);
  }
  console.log(`VALID: ${file} on ${vm} (FortiOS ${s.fortios})`);
} else if (mode === 'run') {
  reset();
  apply(s.base, 'base');
  apply(s.fault, 'fault');
  for (const n of s.netem) lab('netem', n.wan, ...n.args.split(' '));
  renewClient();
  console.log(`\nTICKET: ${s.title}\n\n${s.ticket}\n\nUse: ${s.tools.join(' · ')}`);
  console.log(`When you think it's fixed: node labs/fortinet/scenario.mjs check ${course} ${file} --vm ${vm}`);
} else {
  renewClient();
  const passed = runChecks('');
  console.log(passed === s.checks.length ? 'FIXED' : 'STILL BROKEN');
  process.exit(passed === s.checks.length ? 0 : 1);
}
