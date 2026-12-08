import { describe, it, expect } from 'vitest';
import type { Session } from './types.ts';
import {
  IDLE_CAP_MINUTES,
  alreadyLogged,
  formatMinutes,
  isoWeek,
  latestByRef,
  lessonTimeLine,
  manualTime,
  parseTimeFile,
  serializeTimeEntry,
  sessionMode,
  sessionNodes,
  sessionTime,
  timeReport,
  type TimeEntry,
} from './clock.ts';

// Midday UTC keeps the local date the same in every time zone a test machine is likely to use.
const T0 = Date.parse('2026-12-09T12:00:00Z');
const at = (min: number) => new Date(T0 + min * 60000).toISOString();

function session(id: string, turns: [string, 'user' | 'assistant', number][]): Session {
  return {
    id,
    source: 'opencode',
    started: at(0),
    messages: turns.map(([text, role, min], i) => ({ id: `m${i}`, role, text, at: at(min) })),
  };
}

const answer = 'answer: x\nthinking: y\nconfidence: 70';

const tutor = session('ses_tutor', [
  ['teach me', 'user', 0],
  ['[predict nodes=ipsec-phase1]\nWhat happens first?', 'assistant', 1],
  [answer, 'user', 4],
  ['[explain nodes=ipsec-phase1]\nPhase 1 builds the IKE SA.', 'assistant', 5],
  ['[check nodes=ipsec-phase1,new:dpd cue=familiar combined=1]\nWhy?', 'assistant', 6],
  [answer, 'user', 40], // 34 minutes away: counts as the 10-minute cap
  ['[hint 1/4 nodes=ipsec-phase1]\nLook again.', 'assistant', 41],
]);

const practice = session('ses_practice', [
  ['[practice nodes=sdwan-sla cue=new combined=1]\nQ1', 'assistant', 0],
  [answer, 'user', 2],
  ['[hint 1/4 nodes=sdwan-sla]\nLook again.', 'assistant', 3],
  [answer, 'user', 5],
  ['[practice nodes=sdwan-rules,sdwan-sla cue=familiar combined=2]\nQ2', 'assistant', 6],
  [answer, 'user', 9],
]);

describe('sessionMode', () => {
  it('names the role from the tag lines', () => {
    expect(sessionMode(tutor)).toBe('tutor');
    expect(sessionMode(practice)).toBe('practice');
    expect(sessionMode(session('s', [['[probe nodes=new:vlan]\nQ', 'assistant', 0]]))).toBe('probe');
    expect(sessionMode(session('s', [['[locate]\nHere.', 'assistant', 0]]))).toBe('editor');
    expect(sessionMode(session('s', [['[map]\nMap it.', 'assistant', 0]]))).toBe('roommate');
  });

  it('is "other" when no turn is tagged, and hints alone do not decide', () => {
    expect(sessionMode(session('s', [['hello', 'user', 0], ['Hi.', 'assistant', 1]]))).toBe('other');
    expect(sessionMode(session('s', [['[hint 1/4 nodes=a]\nLook.', 'assistant', 0]]))).toBe('other');
  });
});

describe('sessionNodes', () => {
  it('lists graph nodes once, in first-seen order, without new: ideas', () => {
    expect(sessionNodes(tutor)).toEqual(['ipsec-phase1']);
    expect(sessionNodes(practice)).toEqual(['sdwan-sla', 'sdwan-rules']);
  });
});

describe('sessionTime', () => {
  it('counts wall time first to last message, and caps idle gaps in active time', () => {
    const t = sessionTime(tutor);
    expect(t.wallMinutes).toBe(41);
    // gaps 1,3,1,1,34→10,1
    expect(t.activeMinutes).toBe(17);
    expect(t).toMatchObject({ ref: 'ses_tutor', mode: 'tutor', date: '2026-12-09', start: at(0), note: null });
  });

  it('takes the cap as a parameter', () => {
    expect(sessionTime(tutor, 60).activeMinutes).toBe(41);
    expect(IDLE_CAP_MINUTES).toBe(10);
  });

  it('sorts timestamps, so out-of-order messages do not produce negative gaps', () => {
    const s = session('s', [['a', 'user', 5], ['b', 'assistant', 0], ['c', 'user', 2]]);
    expect(sessionTime(s)).toMatchObject({ wallMinutes: 5, activeMinutes: 5, start: at(0) });
  });

  it('is zero for a session with one message or none', () => {
    expect(sessionTime(session('s', [['a', 'user', 0]]))).toMatchObject({ wallMinutes: 0, activeMinutes: 0 });
    expect(sessionTime(session('s', []))).toMatchObject({ wallMinutes: 0, activeMinutes: 0, start: at(0) });
  });

  it('writes a line the parser accepts', () => {
    const parsed = parseTimeFile(serializeTimeEntry(sessionTime(practice)));
    expect(parsed.ok).toBe(true);
  });
});

describe('manualTime', () => {
  it('uses the minutes for both numbers and a unique manual ref', () => {
    const e = manualTime('lab', 45.04, '2026-12-09', '2026-12-09T20:00:00.000Z', ['ipsec-phase1'], 'IPsec lab');
    expect(e).toEqual({
      ref: 'manual:2026-12-09T20:00:00.000Z',
      mode: 'lab',
      date: '2026-12-09',
      start: null,
      activeMinutes: 45,
      wallMinutes: 45,
      nodes: ['ipsec-phase1'],
      note: 'IPsec lab',
    });
  });
});

describe('lessonTimeLine', () => {
  it('builds a lesson entry the parser accepts', () => {
    const line = lessonTimeLine(3, at(0), 23 * 60000, 31 * 60000 + 30000, '2026-12-09', ['a', 'b']);
    expect(line).toMatchObject({ ref: 'lesson:week-03', mode: 'lesson', activeMinutes: 23, wallMinutes: 31.5, nodes: ['a', 'b'] });
    expect(parseTimeFile(JSON.stringify(line)).ok).toBe(true);
  });

  it('never reports more active than wall time', () => {
    expect(lessonTimeLine(1, at(0), 60000, 0, '2026-12-09', []).wallMinutes).toBe(1);
  });

  it('runs the same when inlined into a page', () => {
    const inlined = new Function(`${lessonTimeLine.toString()}; return lessonTimeLine;`)();
    expect(inlined(2, at(0), 600000, 900000, '2026-12-09', ['a'])).toEqual(lessonTimeLine(2, at(0), 600000, 900000, '2026-12-09', ['a']));
  });
});

describe('parseTimeFile', () => {
  const good = (over: Partial<TimeEntry> = {}) =>
    JSON.stringify({ ...manualTime('video', 30, '2026-12-09', '2026-12-09T20:00:00.000Z'), ...over });

  it('accepts valid lines and skips blank ones', () => {
    const parsed = parseTimeFile(`${good()}\n\n${good({ ref: 'x' })}\n`);
    expect(parsed.ok && parsed.value.length).toBe(2);
  });

  it('names the line and the field of every problem', () => {
    const parsed = parseTimeFile([good(), good({ mode: 'nap' as never }), '{', good({ activeMinutes: 40 })].join('\n'));
    expect(parsed.ok).toBe(false);
    if (parsed.ok) return;
    expect(parsed.errors.some((e) => e.startsWith('line 2: mode'))).toBe(true);
    expect(parsed.errors).toContain('line 3: invalid JSON');
    expect(parsed.errors).toContain('line 4: activeMinutes: more than wallMinutes');
  });

  it('rejects unknown keys, bad dates, negative minutes and bad node ids', () => {
    const bad = parseTimeFile(
      [
        JSON.stringify({ ...JSON.parse(good()), extra: 1 }),
        good({ date: '2026-13-01' }),
        good({ activeMinutes: -1 }),
        good({ nodes: ['Not A Slug'] }),
      ].join('\n'),
    );
    expect(bad.ok).toBe(false);
    if (bad.ok) return;
    expect(bad.errors.join('\n')).toMatch(/line 1: extra: unknown key/);
    expect(bad.errors.join('\n')).toMatch(/line 2: date/);
    expect(bad.errors.join('\n')).toMatch(/line 3: activeMinutes/);
    expect(bad.errors.join('\n')).toMatch(/line 4: nodes/);
  });
});

describe('latestByRef and alreadyLogged', () => {
  const a1 = manualTime('lab', 10, '2026-12-09', 'a');
  const b = manualTime('lab', 20, '2026-12-09', 'b');
  const a2 = { ...a1, activeMinutes: 15, wallMinutes: 15 };

  it('keeps the last line for each ref', () => {
    expect(latestByRef([a1, b, a2])).toEqual([b, a2]);
  });

  it('says a line is already logged only when the latest line for its ref is identical', () => {
    expect(alreadyLogged([a1, b], a1)).toBe(true);
    expect(alreadyLogged([a1, b], a2)).toBe(false);
    expect(alreadyLogged([a1, a2], a1)).toBe(false);
    expect(alreadyLogged([], a1)).toBe(false);
  });
});

describe('isoWeek', () => {
  it('follows ISO 8601, including the turn of the year', () => {
    expect(isoWeek('2026-12-07')).toBe('2026-W50'); // Monday
    expect(isoWeek('2026-12-13')).toBe('2026-W50'); // Sunday
    expect(isoWeek('2026-12-14')).toBe('2026-W51');
    expect(isoWeek('2027-01-01')).toBe('2026-W53'); // a Friday in the last week of 2026
    expect(isoWeek('2027-01-04')).toBe('2027-W01');
  });
});

describe('timeReport', () => {
  it('totals the latest entry per ref, by mode and by week', () => {
    const lab = manualTime('lab', 40, '2026-12-14', 'l');
    const t1 = sessionTime(tutor);
    const t1again = { ...t1, activeMinutes: 20, wallMinutes: 41 };
    const report = timeReport([t1, sessionTime(practice), lab, t1again]);
    expect(report.total).toEqual({ activeMinutes: 69, wallMinutes: 90, entries: 3 });
    expect(report.byMode).toEqual([
      ['tutor', { activeMinutes: 20, wallMinutes: 41, entries: 1 }],
      ['practice', { activeMinutes: 9, wallMinutes: 9, entries: 1 }],
      ['lab', { activeMinutes: 40, wallMinutes: 40, entries: 1 }],
    ]);
    expect(report.byWeek).toEqual([
      ['2026-W50', { activeMinutes: 29, wallMinutes: 50, entries: 2 }],
      ['2026-W51', { activeMinutes: 40, wallMinutes: 40, entries: 1 }],
    ]);
  });

  it('is all zeros for an empty log', () => {
    expect(timeReport([])).toEqual({ total: { activeMinutes: 0, wallMinutes: 0, entries: 0 }, byMode: [], byWeek: [] });
  });
});

describe('formatMinutes', () => {
  it('shows minutes under an hour and hours with padded minutes above', () => {
    expect(formatMinutes(0)).toBe('0m');
    expect(formatMinutes(44.6)).toBe('45m');
    expect(formatMinutes(125)).toBe('2h 05m');
  });
});
