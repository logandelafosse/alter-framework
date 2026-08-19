#!/usr/bin/env node
// Validate a curriculum.md against the box schema (Seam 1).
// Usage: node scripts/check-curriculum.mjs <path>
// Exit 0 if valid, 1 if invalid, 2 on usage error.

import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/check-curriculum.mjs <path>');
  process.exit(2);
}

let text;
try {
  text = readFileSync(file, 'utf8');
} catch (err) {
  console.error(`ERROR: cannot read ${file}: ${err.message}`);
  process.exit(2);
}

const errors = [];

const fmMatch = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
if (!fmMatch) {
  errors.push('missing frontmatter (file must start with a --- block)');
} else {
  const fm = fmMatch[1];
  for (const key of ['topic', 'destination', 'baseline', 'time_budget']) {
    if (!new RegExp(`^${key}:\\s*\\S`, 'm').test(fm)) {
      errors.push(`frontmatter missing required key: ${key}`);
    }
  }
}

for (const section of ['Sequence', 'Cut list', 'Milestones']) {
  if (!new RegExp(`^## ${section}\\s*$`, 'm').test(text)) {
    errors.push(`missing section: ## ${section}`);
  }
}

if (errors.length) {
  console.error(`INVALID: ${file}`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`VALID: ${file}`);
