import { Habit } from './habit';
import { isLocalDateKey } from './local-date';

export const STORAGE_KEY = 'habit-tracker';
export const STORAGE_VERSION = 2;
export const EXPIRY_DAYS = 365;

const LEGACY_VERSION = 1;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface StoredData {
  version: number;
  lastUsedAt: string;
  habits: Habit[];
}

type LegacyHabit = Omit<Habit, 'completedDates'>;

function hasHabitFields(value: unknown): value is LegacyHabit {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['id'] === 'string' &&
    typeof candidate['name'] === 'string' &&
    candidate['name'] !== '' &&
    typeof candidate['createdAt'] === 'string'
  );
}

function isHabit(value: unknown): value is Habit {
  if (!hasHabitFields(value)) {
    return false;
  }
  const dates = (value as unknown as Record<string, unknown>)['completedDates'];
  return Array.isArray(dates) && dates.every(isLocalDateKey);
}

function isStoredData(value: unknown): value is StoredData {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    candidate['version'] === STORAGE_VERSION &&
    typeof candidate['lastUsedAt'] === 'string' &&
    !Number.isNaN(Date.parse(candidate['lastUsedAt'])) &&
    Array.isArray(candidate['habits']) &&
    candidate['habits'].every(isHabit)
  );
}

/** Version 1 had no completed dates: keep every habit and start its history empty. */
function migrateLegacyData(value: unknown): StoredData | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const candidate = value as Record<string, unknown>;
  if (
    candidate['version'] !== LEGACY_VERSION ||
    typeof candidate['lastUsedAt'] !== 'string' ||
    Number.isNaN(Date.parse(candidate['lastUsedAt'])) ||
    !Array.isArray(candidate['habits']) ||
    !candidate['habits'].every(hasHabitFields)
  ) {
    return null;
  }
  return {
    version: STORAGE_VERSION,
    lastUsedAt: candidate['lastUsedAt'],
    habits: candidate['habits'].map((habit) => ({ ...habit, completedDates: [] })),
  };
}

function readStoredData(storage: Storage): StoredData | null {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (isStoredData(parsed)) {
      return parsed;
    }
    const migrated = migrateLegacyData(parsed);
    if (migrated !== null) {
      return migrated;
    }
  } catch {
    // Fall through: unreadable data is treated like a bad shape.
  }
  console.warn('Saved habit data was ignored');
  return null;
}

export function loadHabits(storage: Storage, now: Date): Habit[] {
  const data = readStoredData(storage);
  if (data === null) {
    return [];
  }
  const ageInMs = now.getTime() - Date.parse(data.lastUsedAt);
  if (ageInMs > EXPIRY_DAYS * MS_PER_DAY) {
    storage.removeItem(STORAGE_KEY);
    return [];
  }
  return data.habits;
}

export function saveHabits(storage: Storage, habits: readonly Habit[], now: Date): boolean {
  try {
    const data = { version: STORAGE_VERSION, lastUsedAt: now.toISOString(), habits };
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
