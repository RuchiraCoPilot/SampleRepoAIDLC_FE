import { createMemoryStorage } from './testing/memory-storage';
import { loadHabits, saveHabits, STORAGE_KEY, EXPIRY_DAYS } from './habit-storage';
import { Habit } from './habit';
import { countStreak, EMPTY_STREAK, HabitStreak } from './streak';

const NOW = new Date(2026, 11, 17, 12, 0); // local time, so today's key is 2026-12-17 everywhere
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const STREAK: HabitStreak = {
  current: 3,
  longest: 5,
  lastDate: '2026-12-17',
  beforeLast: { current: 2, longest: 5, lastDate: '2026-12-16' },
};
const HABIT: Habit = {
  id: 'h1',
  name: 'Drink water',
  createdAt: '2026-12-01T08:00:00.000Z',
  completedDates: ['2026-12-17'],
  streak: STREAK,
};
const OLD_HABIT = { id: 'h1', name: 'Drink water', createdAt: HABIT.createdAt };
const V2_HABIT = { ...OLD_HABIT, completedDates: [] as string[] };

function stored(overrides: object): string {
  return JSON.stringify({
    version: 3,
    lastUsedAt: NOW.toISOString(),
    habits: [HABIT],
    ...overrides,
  });
}

function withStreak(overrides: object): string {
  return stored({ habits: [{ ...HABIT, streak: { ...STREAK, ...overrides } }] });
}

describe('habit storage', () => {
  beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it('saves in the documented version-3 format and loads it back', () => {
    const storage = createMemoryStorage();
    expect(saveHabits(storage, [HABIT], NOW)).toBe(true);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!)).toEqual({
      version: 3,
      lastUsedAt: NOW.toISOString(),
      habits: [HABIT],
    });
    expect(loadHabits(storage, NOW)).toEqual([HABIT]);
  });

  it('returns [] when nothing is saved', () => {
    expect(loadHabits(createMemoryStorage(), NOW)).toEqual([]);
  });

  it.each([
    ['invalid JSON', '{nope'],
    ['null', 'null'],
    ['wrong version', stored({ version: 4 })],
    ['version 3 without completedDates', stored({ habits: [OLD_HABIT] })],
    ['completedDates not an array', stored({ habits: [{ ...HABIT, completedDates: 'x' }] })],
    [
      'a non-date entry in completedDates',
      stored({ habits: [{ ...HABIT, completedDates: ['2026-1-8'] }] }),
    ],
    ['habits not an array', stored({ habits: 'x' })],
    ['a habit without a name', stored({ habits: [{ id: 'h1', createdAt: HABIT.createdAt }] })],
    [
      'one invalid habit among valid ones',
      stored({ habits: [HABIT, { id: 2, name: '', createdAt: 1 }] }),
    ],
    ['lastUsedAt not a date', stored({ lastUsedAt: 'yesterday' })],
    ['version 3 without a streak', stored({ habits: [{ ...V2_HABIT }] })],
    ['a streak that is not an object', stored({ habits: [{ ...HABIT, streak: 'x' }] })],
    ['a negative current', withStreak({ current: -1 })],
    ['a fractional current', withStreak({ current: 1.5 })],
    ['a longest that is not a number', withStreak({ longest: '5' })],
    ['a lastDate that is not a date key', withStreak({ lastDate: '2026-1-8' })],
    ['a lastDate that is a number', withStreak({ lastDate: 20261217 })],
    ['a missing beforeLast', withStreak({ beforeLast: undefined })],
    ['a beforeLast that is not an object', withStreak({ beforeLast: 'x' })],
    ['a beforeLast without a longest', withStreak({ beforeLast: { current: 1, lastDate: null } })],
    [
      'a beforeLast inside a beforeLast',
      withStreak({ beforeLast: { ...STREAK.beforeLast, beforeLast: STREAK.beforeLast } }),
    ],
  ])('treats %s as no habits and warns without the habit names', (_label, raw) => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, raw);
    expect(loadHabits(storage, NOW)).toEqual([]);
    expect(console.warn).toHaveBeenCalledOnce();
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain('Drink water');
  });

  it('accepts a null lastDate and a null beforeLast', () => {
    const storage = createMemoryStorage();
    storage.setItem(
      STORAGE_KEY,
      withStreak({ current: 0, longest: 0, lastDate: null, beforeLast: null }),
    );
    expect(loadHabits(storage, NOW)[0].streak).toEqual(EMPTY_STREAK);
  });

  it('treats a throwing getItem as no habits', () => {
    const storage = createMemoryStorage();
    saveHabits(storage, [HABIT], NOW);
    storage.shouldFailReads = true;
    expect(loadHabits(storage, NOW)).toEqual([]);
  });

  it('keeps data last used exactly 365 days ago', () => {
    const storage = createMemoryStorage();
    const lastUsedAt = new Date(NOW.getTime() - EXPIRY_DAYS * DAY_IN_MS).toISOString();
    storage.setItem(STORAGE_KEY, stored({ lastUsedAt }));
    expect(loadHabits(storage, NOW)).toEqual([HABIT]);
  });

  it('clears data last used more than 365 days ago and removes the key', () => {
    const storage = createMemoryStorage();
    const lastUsedAt = new Date(NOW.getTime() - EXPIRY_DAYS * DAY_IN_MS - 1).toISOString();
    storage.setItem(STORAGE_KEY, stored({ lastUsedAt }));
    expect(loadHabits(storage, NOW)).toEqual([]);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('does not treat a lastUsedAt in the future as expired', () => {
    const storage = createMemoryStorage();
    const lastUsedAt = new Date(NOW.getTime() + DAY_IN_MS).toISOString();
    storage.setItem(STORAGE_KEY, stored({ lastUsedAt }));
    expect(loadHabits(storage, NOW)).toEqual([HABIT]);
  });

  it.each([
    ['AC1', ['2026-12-14', '2026-12-15', '2026-12-17']],
    ['AC3', ['2026-12-14', '2026-12-15']],
    ['AC6', ['2026-11-10', '2026-11-11', '2026-11-12', '2026-11-13', '2026-11-14', '2026-12-17']],
  ])('upgrades version-2 data by counting the saved dates once (%s shape)', (_label, dates) => {
    const storage = createMemoryStorage();
    storage.setItem(
      STORAGE_KEY,
      stored({ version: 2, habits: [{ ...V2_HABIT, completedDates: dates }] }),
    );
    expect(loadHabits(storage, NOW)[0]).toEqual({
      ...V2_HABIT,
      completedDates: dates,
      streak: countStreak(dates, '2026-12-17'),
    });
  });

  it('upgrades a version-2 habit to the exact counted numbers', () => {
    const storage = createMemoryStorage();
    const completedDates = ['2026-12-15', '2026-12-16', '2026-12-17'];
    storage.setItem(STORAGE_KEY, stored({ version: 2, habits: [{ ...V2_HABIT, completedDates }] }));
    expect(loadHabits(storage, NOW)[0].streak).toEqual({
      current: 3,
      longest: 3,
      lastDate: '2026-12-17',
      beforeLast: { current: 2, longest: 2, lastDate: '2026-12-16' },
    });
  });

  it('treats version-2 data without completedDates as unreadable', () => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, stored({ version: 2, habits: [OLD_HABIT] }));
    expect(loadHabits(storage, NOW)).toEqual([]);
    expect(console.warn).toHaveBeenCalledOnce();
  });

  it('loads version-1 data with empty completedDates and an empty streak on every habit', () => {
    const storage = createMemoryStorage();
    const read = { ...OLD_HABIT, id: 'h2', name: 'Read', createdAt: '2026-12-02T08:00:00.000Z' };
    storage.setItem(STORAGE_KEY, stored({ version: 1, habits: [OLD_HABIT, read] }));
    expect(loadHabits(storage, NOW)).toEqual([
      { ...OLD_HABIT, completedDates: [], streak: EMPTY_STREAK },
      { ...read, completedDates: [], streak: EMPTY_STREAK },
    ]);
  });

  it.each([1, 2])('still clears version-%i data that is older than 365 days', (version) => {
    const storage = createMemoryStorage();
    const lastUsedAt = new Date(NOW.getTime() - EXPIRY_DAYS * DAY_IN_MS - 1).toISOString();
    storage.setItem(
      STORAGE_KEY,
      stored({ version, habits: [version === 1 ? OLD_HABIT : V2_HABIT], lastUsedAt }),
    );
    expect(loadHabits(storage, NOW)).toEqual([]);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('returns false instead of throwing when the write fails', () => {
    const storage = createMemoryStorage();
    storage.shouldFailWrites = true;
    expect(saveHabits(storage, [HABIT], NOW)).toBe(false);
  });
});
