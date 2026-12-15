#!/usr/bin/env node
// Check a lab scenario's shape against the course: its nodes, its source and its CLI.
// This does not touch the lab; labs/fortinet/scenario.mjs validate proves it on the FortiGate.
// Usage: node scripts/check-scenario.mjs <course-dir> <scenario.json>
// Exit 0 valid, 1 invalid, 2 usage or IO error.

import { argsOrExit, reportAndExit } from './lib/cli.mjs';
import { loadBox, readScenario } from './lib/scenario-box.mjs';

const [course, file] = argsOrExit(2, 'node scripts/check-scenario.mjs <course-dir> <scenario.json>');
const s = readScenario(file, loadBox(course));
reportAndExit(file, s.ok ? [] : s.errors);
