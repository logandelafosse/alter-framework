#!/usr/bin/env node
// Validate a library.md against the box schema (Seam 1).
// Usage: node scripts/check-library.mjs <path>
// Exit 0 if valid, 1 if invalid, 2 on usage error.

import { readFileSync } from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/check-library.mjs <path>');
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
  for (const key of ['topic', 'milestone']) {
    if (!new RegExp(`^${key}:\\s*\\S`, 'm').test(fm)) {
      errors.push(`frontmatter missing required key: ${key}`);
    }
  }
}

function section(name) {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.trim() === `## ${name}`);
  if (start === -1) return '';
  const end = lines.findIndex((l, i) => i > start && /^##\s/.test(l));
  const slice = end === -1 ? lines.slice(start + 1) : lines.slice(start + 1, end);
  return slice.join('\n');
}

for (const s of ['Sources', 'Ignore']) {
  if (section(s) === '') errors.push(`missing section: ## ${s}`);
}

const sources = section('Sources');
const entryCount = (sources.match(/^- title:\s*\S/gm) || []).length;
if (entryCount < 3) {
  errors.push(`expected at least 3 sources, found ${entryCount}`);
}

for (const key of ['kind', 'url', 'authority', 'use', 'ignore']) {
  if (!new RegExp(`^\\s+${key}:\\s*\\S`, 'm').test(sources)) {
    errors.push(`Sources missing field: ${key}`);
  }
}

if (errors.length) {
  console.error(`INVALID: ${file}`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`VALID: ${file}`);
