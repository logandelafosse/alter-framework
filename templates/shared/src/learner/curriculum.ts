import type { Result } from './types.ts';

// The curriculum.md shape (docs/box.md): Sequence, Cut list, Unaided, Milestones. The milestone line
// both curriculum.md and progress.md use:
// "<outcome>. Level: <bloom>. Output: outputs/<file> (exercises: <skill>). Done when: ...".
// Level and Output come before "Done when:", which lesson.ts reads to the end of the line.

export const BLOOM_LEVELS = ['remember', 'understand', 'apply', 'analyze', 'evaluate', 'create'] as const;
export type BloomLevel = (typeof BLOOM_LEVELS)[number];

export type MilestoneOutput = { path: string; exercises: string };
export type MilestoneMeta = { level: BloomLevel; output: MilestoneOutput | null };

const FRONTMATTER_KEYS = ['topic', 'destination', 'baseline', 'time_budget'];
const SECTIONS = ['Sequence', 'Cut list', 'Unaided', 'Milestones'];
const ITEM = /^\s*(?:[-*]|\d+\.)\s+/;
const OUTPUT = /\bOutput:\s*(\S+)\s+\(exercises:\s*([^)]*?)\s*\)/;

export function bloomRank(level: BloomLevel): number {
  return BLOOM_LEVELS.indexOf(level);
}

/** Level and Output on one milestone line. */
export function parseMilestoneLine(line: string): Result<MilestoneMeta> {
  const errors: string[] = [];
  const doneAt = line.search(/\bDone when:/);
  const head = doneAt === -1 ? line : line.slice(0, doneAt);

  let level: BloomLevel | null = null;
  const lm = /\bLevel:\s*([A-Za-z]*)/.exec(line);
  if (!lm) errors.push(`missing Level: (one of ${BLOOM_LEVELS.join(', ')})`);
  else if (!(BLOOM_LEVELS as readonly string[]).includes(lm[1])) {
    errors.push(`Level: ${JSON.stringify(lm[1])} is not one of ${BLOOM_LEVELS.join(', ')}`);
  } else if (!/\bLevel:/.test(head)) errors.push('Level: must come before "Done when:"');
  else level = lm[1] as BloomLevel;

  let output: MilestoneOutput | null = null;
  if (/\bOutput:/.test(line)) {
    const om = OUTPUT.exec(line);
    if (!om) errors.push('Output: expected "Output: outputs/<file> (exercises: <skill>)"');
    else if (!/^outputs\/[^\s]+$/.test(om[1]) || om[1].split('/').includes('..')) {
      errors.push(`Output: ${JSON.stringify(om[1])} is not a path under outputs/`);
    } else if (om[2] === '') errors.push('Output: (exercises: ) names no skill');
    else if (!/\bOutput:/.test(head)) errors.push('Output: must come before "Done when:"');
    else output = { path: om[1], exercises: om[2] };
  }

  return errors.length || level === null ? { ok: false, errors } : { ok: true, value: { level, output } };
}

/** The list items under "## Milestones", up to the next "## " heading. */
export function milestoneLines(markdown: string): string[] {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((l) => /^## Milestones\s*$/.test(l));
  if (start === -1) return [];
  const items: string[] = [];
  for (let i = start + 1; i < lines.length && !/^##\s/.test(lines[i]); i++) {
    if (ITEM.test(lines[i])) items.push(lines[i].trim());
  }
  return items;
}

/** The lines of a "## <name>" section, up to the next "## " heading, with blank lines dropped. */
function sectionLines(markdown: string, name: string): string[] | null {
  const lines = markdown.split(/\r?\n/);
  const start = lines.findIndex((l) => new RegExp(`^## ${name}\\s*$`).test(l));
  if (start === -1) return null;
  const body: string[] = [];
  for (let i = start + 1; i < lines.length && !/^##\s/.test(lines[i]); i++) if (lines[i].trim() !== '') body.push(lines[i].trim());
  return body;
}

/** Problems with "## Unaided": the skills the learner will not delegate, each "- <skill>: <why>", or "None.". */
export function unaidedProblems(markdown: string): string[] {
  const body = sectionLines(markdown, 'Unaided');
  if (body === null) return [];
  if (body.length === 1 && body[0] === 'None.') return [];
  if (body.length === 0) return ['## Unaided: list the skills the learner will not delegate, or write "None."'];
  return body
    .filter((line) => !/^[-*]\s+[^:]+:\s+\S/.test(line))
    .map((line) => `## Unaided: "${line.slice(0, 60)}" is not "- <skill>: <why it must stay yours>"`);
}

/** Every problem with a curriculum.md, or none. */
export function checkCurriculum(markdown: string): string[] {
  const errors: string[] = [];
  const fm = /^---\r?\n([\s\S]*?)\r?\n---/.exec(markdown);
  if (!fm) errors.push('missing frontmatter (file must start with a --- block)');
  else {
    for (const key of FRONTMATTER_KEYS) {
      if (!new RegExp(`^${key}:\\s*\\S`, 'm').test(fm[1])) errors.push(`frontmatter missing required key: ${key}`);
    }
  }

  for (const section of SECTIONS) {
    if (!new RegExp(`^## ${section}\\s*$`, 'm').test(markdown)) errors.push(`missing section: ## ${section}`);
  }

  errors.push(...unaidedProblems(markdown));

  const items = milestoneLines(markdown);
  if (/^## Milestones\s*$/m.test(markdown) && items.length === 0) errors.push('## Milestones: no milestone lines');
  for (const line of items) {
    const parsed = parseMilestoneLine(line);
    if (!parsed.ok) for (const e of parsed.errors) errors.push(`milestone "${line.slice(0, 60)}": ${e}`);
  }
  return errors;
}
