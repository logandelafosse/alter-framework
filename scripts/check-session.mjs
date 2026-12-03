#!/usr/bin/env node
// Validate a normalized session log (sessions/<id>.json) against the box schema.
// Usage: node scripts/check-session.mjs <session.json>
// Exit 0 if valid, 1 if invalid, 2 on usage or IO error.

import { parseSession } from '../templates/shared/src/learner/session.ts';
import { argsOrExit, parseJson, readOrExit, reportAndExit } from './lib/cli.mjs';

const [file] = argsOrExit(1, 'node scripts/check-session.mjs <session.json>');

const json = parseJson(readOrExit(file));
const session = json.ok ? parseSession(json.value) : json;
reportAndExit(file, session.ok ? [] : session.errors);
