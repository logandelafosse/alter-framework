export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface Store {
  get<T>(key: string): T | null;
  set<T>(key: string, value: T): void;
  remove(key: string): void;
}

export function createStore(namespace: string, backend: StorageLike): Store {
  const ns = (key: string) => `${namespace}:${key}`;
  return {
    get<T>(key: string): T | null {
      const raw = backend.getItem(ns(key));
      if (raw === null) return null;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return null;
      }
    },
    set<T>(key: string, value: T): void {
      backend.setItem(ns(key), JSON.stringify(value));
    },
    remove(key: string): void {
      backend.removeItem(ns(key));
    },
  };
}

export function localStorageBackend(): StorageLike {
  return {
    getItem: (k) => (typeof localStorage === 'undefined' ? null : localStorage.getItem(k)),
    setItem: (k, v) => {
      if (typeof localStorage !== 'undefined') localStorage.setItem(k, v);
    },
    removeItem: (k) => {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(k);
    },
  };
}
