import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DOMAINS, parseCompletedWeeks, parseCourse } from './course';

const box = (file: string) =>
  readFileSync(new URL(`../../../courses/ccna-200-301-v2/${file}`, import.meta.url), 'utf8');

const curriculumMd = box('curriculum.md');
const progressMd = box('progress.md');

const BLUEPRINT_IDS = [
  '1.1', '1.2', '1.3', '1.4', '1.5', '1.6', '1.7',
  '2.1', '2.2', '2.3', '2.4', '2.5',
  '3.1', '3.2', '3.3', '3.4',
  '4.1', '4.2', '4.3', '4.4', '4.5', '4.6', '4.7',
  '5.1', '5.2', '5.3', '5.4', '5.5', '5.6',
];

describe('parseCourse on the real curriculum.md', () => {
  const course = parseCourse(curriculumMd);
  const topic = (id: string) => course.topics.find((t) => t.id === id)!;

  it('reads the frontmatter', () => {
    expect(course.topic).toBe('ccna-200-301-v2');
    expect(course.destination).toMatch(/^Pass Cisco CCNA 200-301 v2\.0/);
    expect(course.baseline).toMatch(/^Former network engineer/);
    expect(course.timeBudget).toBe('8 hours/week');
  });

  it('has 29 topics with IDs in blueprint order', () => {
    expect(course.topics.map((t) => t.id)).toEqual(BLUEPRINT_IDS);
  });

  it('has 30 subtopics in total', () => {
    const all = course.topics.flatMap((t) => t.subtopics);
    expect(all).toHaveLength(30);
    expect(topic('2.2').subtopics.map((s) => s.id)).toEqual(['2.2.a', '2.2.b', '2.2.c', '2.2.d', '2.2.e']);
    expect(topic('1.5').subtopics[0]).toEqual({ id: '1.5.a', title: 'Band and channel selection' });
  });

  it('has 26 milestones, weeks 0-25', () => {
    expect(course.milestones).toHaveLength(26);
    expect(course.milestones.map((m) => m.week)).toEqual(Array.from({ length: 26 }, (_, i) => i));
  });

  it('splits a milestone into start date, focus and done-when', () => {
    const w8 = course.milestones[8];
    expect(w8.start).toBe('2027-02-01');
    expect(w8.focus).toBe('Edge ports, PoE, voice; CDP/LLDP (v2.0 goes live Feb 3)');
    expect(w8.doneWhen).toMatch(/^2\.2: Given a host type/);
    expect(course.milestones[0].start).toBe('2026-12-07');
  });

  it('parses the topic header line', () => {
    expect(topic('3.3')).toMatchObject({
      title: 'Configure single-area OSPFv2 (IPv4) and OSPFv3 (IPv6)',
      verb: 'Configure',
      tier: 'learn',
      hours: 14,
      weeks: [12, 13],
      domain: '3.0',
    });
    expect(topic('1.3').weeks).toEqual([1]);
    expect(topic('1.1').title).toMatch(/^Diagnose copper and fiber interface .* cable types$/);
  });

  it('parses concepts, labs and the mastery check', () => {
    const t = topic('1.3');
    expect(t.concepts).toHaveLength(3);
    expect(t.concepts[0]).toBe('RFC 1918 ranges, APIPA 169.254.0.0/16, loopback, special-use ranges');
    expect(t.labs).toHaveLength(2);
    expect(t.mastery).toBe(
      '20 mixed subnetting problems in 20 minutes at 100% accuracy; resolve 5 addressing fault tickets without looking at configs.',
    );
  });

  it('splits backticked commands', () => {
    expect(topic('1.3').commands).toEqual([
      'show ip interface brief',
      'show ip interface',
      'show arp',
      'ping / extended ping',
    ]);
  });

  it("keeps 1.6's three client-OS command entries", () => {
    const cmds = topic('1.6').commands;
    expect(cmds).toHaveLength(3);
    expect(cmds[0]).toMatch(/^Windows: ipconfig \/all,/);
    expect(cmds[1]).toMatch(/^macOS: ifconfig,/);
    expect(cmds[2]).toMatch(/^Linux: ip addr,/);
  });

  it('gives topics without commands or subtopics empty lists', () => {
    expect(topic('1.2').commands).toEqual([]);
    expect(topic('1.2').subtopics).toEqual([]);
  });

  it('assigns every topic to a known domain', () => {
    const ids = new Set(DOMAINS.map((d) => d.id));
    for (const t of course.topics) expect(ids.has(t.domain)).toBe(true);
    expect(course.topics.every((t) => t.id.startsWith(t.domain[0] + '.'))).toBe(true);
  });
});

describe('DOMAINS', () => {
  it('has the five blueprint domains with weights summing to 100', () => {
    expect(DOMAINS.map((d) => d.id)).toEqual(['1.0', '2.0', '3.0', '4.0', '5.0']);
    expect(DOMAINS.reduce((s, d) => s + d.weight, 0)).toBe(100);
  });
});

describe('parseCourse on malformed input', () => {
  it('throws naming the missing Milestones section', () => {
    const broken = curriculumMd.slice(0, curriculumMd.indexOf('## Milestones'));
    expect(() => parseCourse(broken)).toThrow(/## Milestones/);
  });

  it('throws naming the missing Sequence section', () => {
    const broken = curriculumMd.replace('## Sequence', '## Steps');
    expect(() => parseCourse(broken)).toThrow(/## Sequence/);
  });

  it('throws on missing frontmatter', () => {
    expect(() => parseCourse(curriculumMd.replace(/^---[\s\S]*?\n---\n/, ''))).toThrow(/frontmatter/);
  });

  it('throws naming the line of a malformed topic header', () => {
    const broken = curriculumMd.replace('· learn · 14 h ·', '· learn ·');
    expect(() => parseCourse(broken)).toThrow(/3\.3/);
  });
});

describe('parseCompletedWeeks', () => {
  it('reads no completed weeks from the fresh progress.md', () => {
    expect(parseCompletedWeeks(progressMd)).toEqual(new Set());
  });

  it('collects ticked weeks only', () => {
    const md = progressMd
      .replace('- [ ] Week 0 (', '- [x] Week 0 (')
      .replace('- [ ] Week 13 (', '- [X] Week 13 (');
    expect(parseCompletedWeeks(md)).toEqual(new Set([0, 13]));
  });
});
