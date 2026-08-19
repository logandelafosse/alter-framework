import { describe, it, expect } from 'vitest';
import { createStore, type StorageLike } from './storage';

function mem(): StorageLike {
  const m = new Map<string, string>();
  return {
    getItem: (k) => (m.has(k) ? (m.get(k) as string) : null),
    setItem: (k, v) => {
      m.set(k, v);
    },
    removeItem: (k) => {
      m.delete(k);
    },
  };
}

describe('createStore', () => {
  it('round-trips values', () => {
    const s = createStore('test', mem());
    s.set('k', { a: 1, b: [2, 3] });
    expect(s.get('k')).toEqual({ a: 1, b: [2, 3] });
  });

  it('returns null for missing keys', () => {
    const s = createStore('test', mem());
    expect(s.get('nope')).toBeNull();
  });

  it('namespaces keys so two stores do not collide', () => {
    const backend = mem();
    const a = createStore('a', backend);
    const b = createStore('b', backend);
    a.set('k', 'a-value');
    b.set('k', 'b-value');
    expect(a.get('k')).toBe('a-value');
    expect(b.get('k')).toBe('b-value');
  });

  it('removes keys', () => {
    const s = createStore('test', mem());
    s.set('k', 1);
    s.remove('k');
    expect(s.get('k')).toBeNull();
  });

  it('returns null on corrupt JSON instead of throwing', () => {
    const backend = mem();
    backend.setItem('test:k', '{not json');
    const s = createStore('test', backend);
    expect(s.get('k')).toBeNull();
  });
});
