// Shape checks shared by the boundary parsers. Each one reports into an
// errors array so a parser can list every problem in a file at once.

export const SLUG_PATTERN = '[a-z0-9]+(?:-[a-z0-9]+)*';
export const SLUG = new RegExp(`^${SLUG_PATTERN}$`);

export function isRecord(x: unknown): x is Record<string, unknown> {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

export function isNonEmptyString(x: unknown): x is string {
  return typeof x === 'string' && x.trim() !== '';
}

export function isOneOf<T extends string>(x: unknown, values: readonly T[]): x is T {
  return typeof x === 'string' && (values as readonly string[]).includes(x);
}

export function isCalendarDate(x: unknown): x is string {
  if (typeof x !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(x)) return false;
  const d = new Date(`${x}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === x;
}

export function isIsoTimestamp(x: unknown): x is string {
  return typeof x === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(x) && !Number.isNaN(Date.parse(x));
}

export function at(path: string, key: string | number): string {
  if (typeof key === 'number') return `${path}[${key}]`;
  return path === '' ? key : `${path}.${key}`;
}

// Reports a non-object, every missing key and every unknown key.
export function checkKeys(
  x: unknown,
  keys: readonly string[],
  path: string,
  errors: string[],
): x is Record<string, unknown> {
  if (!isRecord(x)) {
    errors.push(`${path || 'value'}: expected an object`);
    return false;
  }
  for (const k of keys) if (!(k in x)) errors.push(`${at(path, k)}: missing`);
  for (const k of Object.keys(x)) if (!keys.includes(k)) errors.push(`${at(path, k)}: unknown key`);
  return true;
}
