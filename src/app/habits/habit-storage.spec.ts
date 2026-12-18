import { createMemoryStorage } from './testing/memory-storage';
import { loadHabits, saveHabits, STORAGE_KEY, EXPIRY_DAYS } from './habit-storage';
import { Habit } from './habit';

const NOW = new Date('2026-12-17T12:00:00.000Z');
const DAY_IN_MS = 24 * 60 * 60 * 1000;
const HABIT: Habit = { id: 'h1', name: 'Drink water', createdAt: '2026-12-01T08:00:00.000Z' };

function stored(overrides: object): string {
  return JSON.stringify({
    version: 1,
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
      version: 1,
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
    ['wrong version', stored({ version: 2 })],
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

  it('returns false instead of throwing when the write fails', () => {
    const storage = createMemoryStorage();
    storage.shouldFailWrites = true;
    expect(saveHabits(storage, [HABIT], NOW)).toBe(false);
  });
});
