import { Habit } from './habit';
import { isLocalDateKey, toLocalDateKey } from './local-date';
import { countStreak, EMPTY_STREAK, HabitStreak, StreakSnapshot } from './streak';

export const STORAGE_KEY = 'habit-tracker';
export const STORAGE_VERSION = 3;
export const EXPIRY_DAYS = 365;

const LEGACY_VERSION = 1;
const PREVIOUS_VERSION = 2;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface StoredData {
  version: number;
  lastUsedAt: string;
  habits: Habit[];
}

type LegacyHabit = Omit<Habit, 'completedDates' | 'streak'>;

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

function hasCompletedDates(value: unknown): value is { completedDates: string[] } {
  const dates = (value as Record<string, unknown>)['completedDates'];
  return Array.isArray(dates) && dates.every(isLocalDateKey);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isStreakSnapshot(value: unknown): value is StreakSnapshot {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    isCount(candidate['current']) &&
    isCount(candidate['longest']) &&
    (candidate['lastDate'] === null || isLocalDateKey(candidate['lastDate']))
  );
}

function isHabitStreak(value: unknown): value is HabitStreak {
  if (!isStreakSnapshot(value)) {
    return false;
  }
  const beforeLast = (value as unknown as Record<string, unknown>)['beforeLast'];
  return beforeLast === null || (isStreakSnapshot(beforeLast) && !('beforeLast' in beforeLast));
}

function isHabit(value: unknown): value is Habit {
  return (
    hasHabitFields(value) &&
    hasCompletedDates(value) &&
    isHabitStreak((value as unknown as Record<string, unknown>)['streak'])
  );
}

function hasValidLastUsedAt(candidate: Record<string, unknown>): candidate is Record<
  string,
  unknown
> & {
  lastUsedAt: string;
} {
  return (
    typeof candidate['lastUsedAt'] === 'string' &&
    !Number.isNaN(Date.parse(candidate['lastUsedAt']))
  );
}

function isStoredData(value: unknown): value is StoredData {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    candidate['version'] === STORAGE_VERSION &&
    hasValidLastUsedAt(candidate) &&
    Array.isArray(candidate['habits']) &&
    candidate['habits'].every(isHabit)
  );
}

function upgradeHabit(habit: LegacyHabit, version: number, todayKey: string): Habit {
  if (version === LEGACY_VERSION) {
    return { ...habit, completedDates: [], streak: EMPTY_STREAK };
  }
  const { completedDates } = habit as LegacyHabit & { completedDates: string[] };
  return { ...habit, completedDates, streak: countStreak(completedDates, todayKey) };
}

function isUpgradableHabit(version: number): (value: unknown) => boolean {
  return (value) =>
    hasHabitFields(value) && (version === LEGACY_VERSION || hasCompletedDates(value));
}

/**
 * Older saved formats: version 1 had no completed dates (start empty); version 2 had no streak
 * numbers (count them once from the saved dates). Anything else is unreadable.
 */
function upgradeOlderData(value: unknown, now: Date): StoredData | null {
  if (typeof value !== 'object' || value === null) {
    return null;
  }
  const candidate = value as Record<string, unknown>;
  const version = candidate['version'];
  if (
    (version !== LEGACY_VERSION && version !== PREVIOUS_VERSION) ||
    !hasValidLastUsedAt(candidate) ||
    !Array.isArray(candidate['habits']) ||
    !candidate['habits'].every(isUpgradableHabit(version))
  ) {
    return null;
  }
  const todayKey = toLocalDateKey(now);
  return {
    version: STORAGE_VERSION,
    lastUsedAt: candidate.lastUsedAt,
    habits: (candidate['habits'] as LegacyHabit[]).map((habit) =>
      upgradeHabit(habit, version, todayKey),
    ),
  };
}

function readStoredData(storage: Storage, now: Date): StoredData | null {
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (raw === null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (isStoredData(parsed)) {
      return parsed;
    }
    const upgraded = upgradeOlderData(parsed, now);
    if (upgraded !== null) {
      return upgraded;
    }
  } catch {
    // Fall through: unreadable data is treated like a bad shape.
  }
  console.warn('Saved habit data was ignored');
  return null;
}

export function loadHabits(storage: Storage, now: Date): Habit[] {
  const data = readStoredData(storage, now);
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
