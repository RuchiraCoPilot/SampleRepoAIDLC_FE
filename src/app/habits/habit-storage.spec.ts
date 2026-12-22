import { createMemoryStorage } from './testing/memory-storage';
import { loadHabits, saveHabits, STORAGE_KEY, EXPIRY_DAYS } from './habit-storage';
import { Habit } from './habit';

const NOW = new Date('2026-12-17T12:00:00.000Z');
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const HABIT: Habit = {
  id: 'h1',
  name: 'Drink water',
  createdAt: '2026-12-01T08:00:00.000Z',
  completedDates: ['2026-12-17'],
};
const OLD_HABIT = { id: 'h1', name: 'Drink water', createdAt: HABIT.createdAt };

function stored(overrides: object): string {
  return JSON.stringify({
    version: 2,
    lastUsedAt: NOW.toISOString(),
    habits: [HABIT],
    ...overrides,
  });
}

describe('habit storage', () => {
  beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it('saves in the documented format and loads it back', () => {
    const storage = createMemoryStorage();
    expect(saveHabits(storage, [HABIT], NOW)).toBe(true);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!)).toEqual({
      version: 2,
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
    ['wrong version', stored({ version: 3 })],
    ['version 2 without completedDates', stored({ habits: [OLD_HABIT] })],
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
  ])('treats %s as no habits and warns without the habit names', (_label, raw) => {
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, raw);
    expect(loadHabits(storage, NOW)).toEqual([]);
    expect(console.warn).toHaveBeenCalledOnce();
    expect(JSON.stringify(vi.mocked(console.warn).mock.calls)).not.toContain('Drink water');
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

  it('loads version-1 data with an empty completedDates on every habit', () => {
    const storage = createMemoryStorage();
    const read = { ...OLD_HABIT, id: 'h2', name: 'Read', createdAt: '2026-12-02T08:00:00.000Z' };
    storage.setItem(STORAGE_KEY, stored({ version: 1, habits: [OLD_HABIT, read] }));
    expect(loadHabits(storage, NOW)).toEqual([
      { ...OLD_HABIT, completedDates: [] },
      { ...read, completedDates: [] },
    ]);
  });

  it('still clears version-1 data that is older than 365 days', () => {
    const storage = createMemoryStorage();
    const lastUsedAt = new Date(NOW.getTime() - EXPIRY_DAYS * DAY_IN_MS - 1).toISOString();
    storage.setItem(STORAGE_KEY, stored({ version: 1, habits: [OLD_HABIT], lastUsedAt }));
    expect(loadHabits(storage, NOW)).toEqual([]);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('returns false instead of throwing when the write fails', () => {
    const storage = createMemoryStorage();
    storage.shouldFailWrites = true;
    expect(saveHabits(storage, [HABIT], NOW)).toBe(false);
  });
});
