import { EXPIRY_DAYS } from '../habits/habit-storage';
import { createMemoryStorage } from '../habits/testing/memory-storage';
import { loadTheme, nextTheme, saveTheme, THEME_STORAGE_KEY } from './theme-preference';

const NOW = new Date(2026, 11, 22, 9, 0);
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function saved(theme: unknown, savedAt: unknown): string {
  return JSON.stringify({ theme, savedAt });
}

describe('loadTheme', () => {
  it('returns null when nothing is saved', () => {
    expect(loadTheme(createMemoryStorage(), NOW)).toBeNull();
  });

  it.each(['light', 'dark'] as const)('returns a saved %s', (theme) => {
    const storage = createMemoryStorage();
    storage.setItem(THEME_STORAGE_KEY, saved(theme, NOW.toISOString()));
    expect(loadTheme(storage, NOW)).toBe(theme);
  });

  it.each([
    ['not json', 'not json'],
    ['an unknown theme', saved('blue', NOW.toISOString())],
    ['a missing savedAt', JSON.stringify({ theme: 'dark' })],
    ['an unparseable savedAt', saved('dark', 'yesterday')],
    ['a non-object', '"dark"'],
  ])('ignores %s', (_name, raw) => {
    const storage = createMemoryStorage();
    storage.setItem(THEME_STORAGE_KEY, raw);
    expect(loadTheme(storage, NOW)).toBeNull();
  });

  it('keeps a choice saved exactly EXPIRY_DAYS days ago', () => {
    const storage = createMemoryStorage();
    const savedAt = new Date(NOW.getTime() - EXPIRY_DAYS * MS_PER_DAY).toISOString();
    storage.setItem(THEME_STORAGE_KEY, saved('dark', savedAt));
    expect(loadTheme(storage, NOW)).toBe('dark');
  });

  it('drops and removes a choice older than EXPIRY_DAYS days', () => {
    const storage = createMemoryStorage();
    const savedAt = new Date(NOW.getTime() - (EXPIRY_DAYS * MS_PER_DAY + 1)).toISOString();
    storage.setItem(THEME_STORAGE_KEY, saved('dark', savedAt));
    expect(loadTheme(storage, NOW)).toBeNull();
    expect(storage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('returns null without throwing when reading fails', () => {
    const storage = createMemoryStorage();
    storage.shouldFailReads = true;
    expect(loadTheme(storage, NOW)).toBeNull();
  });
});

describe('saveTheme', () => {
  it('writes the theme and when it was saved', () => {
    const storage = createMemoryStorage();
    expect(saveTheme(storage, 'dark', NOW)).toBe(true);
    expect(JSON.parse(storage.getItem(THEME_STORAGE_KEY) ?? '')).toEqual({
      theme: 'dark',
      savedAt: NOW.toISOString(),
    });
  });

  it('returns false without throwing when writing fails', () => {
    const storage = createMemoryStorage();
    storage.shouldFailWrites = true;
    expect(saveTheme(storage, 'dark', NOW)).toBe(false);
  });
});

describe('nextTheme', () => {
  it('flips both ways', () => {
    expect(nextTheme('light')).toBe('dark');
    expect(nextTheme('dark')).toBe('light');
  });
});
