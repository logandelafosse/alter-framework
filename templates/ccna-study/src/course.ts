// Parses the course box (curriculum.md, progress.md) into a typed course model.
// Pure and framework-free: no React or DOM imports.

export type Tier = 'refresh' | 'learn' | 'leverage';

export interface Topic {
  id: string; // "1.1" ... "5.6"
  title: string; // full blueprint wording
  verb: string; // Diagnose, Configure, ...
  tier: Tier;
  hours: number;
  weeks: number[]; // "week 12-13" -> [12, 13]
  domain: string; // "1.0"
  subtopics: { id: string; title: string }[];
  concepts: string[];
  commands: string[];
  labs: string[];
  mastery: string;
}

export interface Milestone {
  week: number;
  start: string; // YYYY-MM-DD
  focus: string;
  doneWhen: string;
}

export interface Course {
  topic: string;
  destination: string;
  baseline: string;
  timeBudget: string;
  topics: Topic[];
  milestones: Milestone[];
}

export interface Domain {
  id: string;
  title: string;
  weight: number; // percent of the exam
}

// From the Cisco CCNA 200-301 v2.0 blueprint; the curriculum only states these in prose.
export const DOMAINS: Domain[] = [
  { id: '1.0', title: 'Network Infrastructure and Connectivity', weight: 25 },
  { id: '2.0', title: 'Switching and Network Access', weight: 25 },
  { id: '3.0', title: 'IP Routing', weight: 20 },
  { id: '4.0', title: 'Network Services and Security', weight: 20 },
  { id: '5.0', title: 'AI, and Network Operations and Management', weight: 10 },
];

const TIERS: readonly Tier[] = ['refresh', 'learn', 'leverage'];

function parseFrontmatter(md: string): Record<string, string> {
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!m) throw new Error('curriculum.md: missing YAML frontmatter');
  const out: Record<string, string> = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-z_]+):\s*(.*)$/);
    if (kv) out[kv[1]] = kv[2].trim();
  }
  return out;
}

/** Lines of a `## <name>` section, up to the next `## ` heading. Throws if absent. */
function section(md: string, name: string, file = 'curriculum.md'): string[] {
  const lines = md.split(/\r?\n/);
  const start = lines.findIndex((l) => l.trim() === `## ${name}`);
  if (start === -1) throw new Error(`${file}: missing "## ${name}" section`);
  const out: string[] = [];
  for (let i = start + 1; i < lines.length && !/^##\s/.test(lines[i]); i++) out.push(lines[i]);
  return out;
}

/** Split on `;` outside backticks, then strip the backticks from each entry. */
export function splitCommands(text: string): string[] {
  const parts: string[] = [];
  let buf = '';
  let inTick = false;
  for (const ch of text) {
    if (ch === '`') inTick = !inTick;
    if (ch === ';' && !inTick) {
      parts.push(buf);
      buf = '';
    } else buf += ch;
  }
  parts.push(buf);
  return parts.map((p) => p.trim().replace(/^`(.*)`$/, '$1').trim()).filter(Boolean);
}

function parseWeeks(text: string, where: string): number[] {
  const m = text.match(/^week (\d+)(?:-(\d+))?$/);
  if (!m) throw new Error(`${where}: can't read weeks from "${text}"`);
  const from = Number(m[1]);
  const to = m[2] ? Number(m[2]) : from;
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

// "N. **<id> <title>** — <Verb> · <tier> · <hours> h · week <W or W1-W2> · domain <D>"
const TOPIC_HEADER = /^\d+\.\s+\*\*(\d\.\d)\s+(.+?)\*\*\s+—\s+(.+)$/;
const STEP_START = /^\d+\.\s/;

function parseTopicHeader(line: string): Topic {
  const m = line.match(TOPIC_HEADER)!;
  const [, id, title, meta] = m;
  const where = `curriculum.md topic ${id}`;
  const parts = meta.split(' · ').map((s) => s.trim());
  if (parts.length !== 5) {
    throw new Error(`${where}: expected "Verb · tier · N h · week W · domain D", got "${meta}"`);
  }
  const [verb, tier, hoursText, weeksText, domainText] = parts;
  if (!TIERS.includes(tier as Tier)) throw new Error(`${where}: unknown tier "${tier}"`);
  const hours = hoursText.match(/^(\d+(?:\.\d+)?) h$/);
  if (!hours) throw new Error(`${where}: can't read hours from "${hoursText}"`);
  const domain = domainText.match(/^domain (\d\.0)$/);
  if (!domain) throw new Error(`${where}: can't read domain from "${domainText}"`);
  return {
    id,
    title,
    verb,
    tier: tier as Tier,
    hours: Number(hours[1]),
    weeks: parseWeeks(weeksText, where),
    domain: domain[1],
    subtopics: [],
    concepts: [],
    commands: [],
    labs: [],
    mastery: '',
  };
}

function parseSequence(lines: string[]): Topic[] {
  const topics: Topic[] = [];
  let current: Topic | null = null;
  let list: string[] | null = null; // the checklist that `- [ ]` items currently append to

  for (const raw of lines) {
    if (STEP_START.test(raw)) {
      list = null;
      current = TOPIC_HEADER.test(raw) ? parseTopicHeader(raw) : null;
      if (current) topics.push(current);
      continue;
    }
    if (!current) continue;
    const line = raw.trim();
    if (!line.startsWith('- ')) continue;

    const item = line.match(/^- \[[ xX]\] (.+)$/);
    if (item) {
      if (!list) throw new Error(`curriculum.md topic ${current.id}: checklist item outside a list: "${line}"`);
      list.push(item[1].trim());
      continue;
    }

    const field = line.match(/^- ([A-Za-z ]+):\s*(.*)$/);
    if (!field) continue;
    const [, name, value] = field;
    list = null;
    switch (name) {
      case 'Subtopics':
        current.subtopics = value.split(';').map((s) => {
          const sm = s.trim().match(/^(\d\.\d\.[a-z])\s+(.+)$/);
          if (!sm) throw new Error(`curriculum.md topic ${current!.id}: can't read subtopic "${s.trim()}"`);
          return { id: sm[1], title: sm[2] };
        });
        break;
      case 'Key concepts':
        list = current.concepts;
        break;
      case 'Labs':
        list = current.labs;
        break;
      case 'Commands':
        current.commands = splitCommands(value);
        break;
      case 'Mastery check':
        current.mastery = value.trim();
        break;
    }
  }

  for (const t of topics) {
    if (!t.mastery) throw new Error(`curriculum.md topic ${t.id}: missing "Mastery check"`);
  }
  return topics;
}

// "- Week <n> (<YYYY-MM-DD>) — <focus>. Level: <level>. [Output: <path> (exercises: <skill>).] Done when: <text>"
// Level and Output are box metadata (docs/box.md), not part of the focus the app shows.
const MILESTONE = /^- Week (\d+) \((\d{4}-\d{2}-\d{2})\) — (.+?)\.?\s+Done when:\s+(.+)$/;
const META = /\.?\s+(?:Level:|Output:).*$/;

function parseMilestones(lines: string[]): Milestone[] {
  return lines
    .filter((l) => l.startsWith('- '))
    .map((l) => {
      const m = l.match(MILESTONE);
      if (!m) throw new Error(`curriculum.md "## Milestones": can't read line "${l}"`);
      return { week: Number(m[1]), start: m[2], focus: m[3].replace(META, '').trim(), doneWhen: m[4].trim() };
    });
}

function compareTopicIds(a: string, b: string): number {
  const [a1, a2] = a.split('.').map(Number);
  const [b1, b2] = b.split('.').map(Number);
  return a1 - b1 || a2 - b2;
}

/** Parse curriculum.md. Topics come back in blueprint order (1.1, 1.2, ... 5.6). */
export function parseCourse(curriculumMd: string): Course {
  const fm = parseFrontmatter(curriculumMd);
  const topics = parseSequence(section(curriculumMd, 'Sequence')).sort((a, b) => compareTopicIds(a.id, b.id));
  const milestones = parseMilestones(section(curriculumMd, 'Milestones'));
  return {
    topic: fm.topic ?? '',
    destination: fm.destination ?? '',
    baseline: fm.baseline ?? '',
    timeBudget: fm.time_budget ?? '',
    topics,
    milestones,
  };
}

/** Weeks ticked off (`- [x] Week <n> ...`) in progress.md's milestone list. */
export function parseCompletedWeeks(progressMd: string): Set<number> {
  const done = new Set<number>();
  for (const line of progressMd.split(/\r?\n/)) {
    const m = line.match(/^- \[[xX]\] Week (\d+)\b/);
    if (m) done.add(Number(m[1]));
  }
  return done;
}
