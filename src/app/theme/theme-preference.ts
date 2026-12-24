import { EXPIRY_DAYS } from '../habits/habit-storage';

export type Theme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'habit-tracker-theme';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface StoredTheme {
  theme: Theme;
  savedAt: string;
}

function isStoredTheme(value: unknown): value is StoredTheme {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const { theme, savedAt } = value as Record<string, unknown>;
  return (
    (theme === 'light' || theme === 'dark') &&
    typeof savedAt === 'string' &&
    !Number.isNaN(Date.parse(savedAt))
  );
}

/** The remembered theme, or null when there is none, it can't be read, or it expired. Never throws. */
export function loadTheme(storage: Storage, now: Date): Theme | null {
  try {
    const raw = storage.getItem(THEME_STORAGE_KEY);
    if (raw === null) {
      return null;
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isStoredTheme(parsed)) {
      return null;
    }
    if (now.getTime() - Date.parse(parsed.savedAt) > EXPIRY_DAYS * MS_PER_DAY) {
      try {
        storage.removeItem(THEME_STORAGE_KEY);
      } catch {
        // Ignore: an expired value that can't be removed is simply ignored again next time.
      }
      return null;
    }
    return parsed.theme;
  } catch {
    return null;
  }
}

/** Remembers the theme; returns false (never throws) when the browser refuses the write. */
export function saveTheme(storage: Storage, theme: Theme, now: Date): boolean {
  try {
    const value: StoredTheme = { theme, savedAt: now.toISOString() };
    storage.setItem(THEME_STORAGE_KEY, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function nextTheme(theme: Theme): Theme {
  return theme === 'light' ? 'dark' : 'light';
}
