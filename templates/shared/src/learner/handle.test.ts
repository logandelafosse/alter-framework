import { describe, expect, it } from 'vitest';
import { HANDLE, handle, handleProblems, nodeResolver, resolveNodeTokens } from './handle.ts';

const nodes = (...ids: string[]) => ({ nodes: ids.map((id) => ({ id, kind: 'proposition' as const, statement: id, sources: [] })) });

describe('handle', () => {
  it('is stable, opaque and shaped like a handle', () => {
    const h = handle('ice-open-lattice');
    expect(h).toBe(handle('ice-open-lattice'));
    expect(h).toMatch(HANDLE);
    expect(h).not.toContain('ice');
  });

  it('differs between nearby ids', () => {
    const ids = ['hash-ring', 'hash-rings', 'node-owns-arc', 'key-movement', 'place-a-key'];
    expect(new Set(ids.map(handle)).size).toBe(ids.length);
  });
});

describe('handleProblems', () => {
  it('accepts ordinary slugs', () => {
    expect(handleProblems(nodes('hash-ring', 'node-owns-arc'))).toEqual([]);
  });

  it('rejects an id that looks like a handle', () => {
    expect(handleProblems(nodes('n0a1b2c'))).toEqual(['node id "n0a1b2c" looks like a handle; give the idea a descriptive slug']);
  });

  it('names both ids when two handles collide', () => {
    // Search a small space of slugs for a real collision so the test does not depend on a constant.
    const seen = new Map<string, string>();
    let pair: [string, string] | null = null;
    for (let i = 0; pair === null; i++) {
      const id = `idea-${i}`;
      const other = seen.get(handle(id));
      if (other) pair = [other, id];
      else seen.set(handle(id), id);
    }
    expect(handleProblems(nodes(...pair))).toEqual([`nodes "${pair[0]}" and "${pair[1]}" share handle ${handle(pair[0])}; rename one of them`]);
  });
});

describe('nodeResolver', () => {
  const resolve = nodeResolver(nodes('hash-ring'));

  it('maps a handle to its node id', () => {
    expect(resolve({ id: handle('hash-ring'), isNew: false })).toBe('hash-ring');
  });

  it('keeps a raw id from an older log', () => {
    expect(resolve({ id: 'hash-ring', isNew: false })).toBe('hash-ring');
  });

  it('keeps a new idea as new:<x>', () => {
    expect(resolve({ id: '1', isNew: true })).toBe('new:1');
  });
});

describe('resolveNodeTokens', () => {
  const graph = nodes('hash-ring', 'key-movement');

  it('accepts ids and handles together', () => {
    expect(resolveNodeTokens([handle('hash-ring'), 'key-movement'], graph)).toEqual({ ok: true, ids: ['hash-ring', 'key-movement'] });
  });

  it('lists the tokens that name no node', () => {
    expect(resolveNodeTokens(['ghost', handle('ghost')], graph)).toEqual({ ok: false, unknown: ['ghost', handle('ghost')] });
  });
});
