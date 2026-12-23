const LOCAL_DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Local "YYYY-MM-DD". Never use toISOString() here: it gives the UTC date, which can be another day. */
export function toLocalDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Local midnight of the key's day. Built from parts because new Date("YYYY-MM-DD") parses as UTC. */
export function localDateKeyToDate(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function isLocalDateKey(value: unknown): value is string {
  return typeof value === 'string' && LOCAL_DATE_KEY_PATTERN.test(value);
}

/** The day before a key. Built from parts, which handles month and year ends, leap days and daylight-saving changes; new Date(key) (UTC) or subtracting 24 hours would not. */
export function previousDateKey(key: string): string {
  const date = localDateKeyToDate(key);
  return toLocalDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - 1));
}

/** The key `days` days after `key` (negative for before). Built from parts for the same reason as previousDateKey. */
export function shiftDateKey(key: string, days: number): string {
  const date = localDateKeyToDate(key);
  return toLocalDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + days));
}
