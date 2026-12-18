import { TestBed } from '@angular/core/testing';
import { createMemoryStorage } from './testing/memory-storage';
import { HABIT_STORAGE, HabitStore } from './habit-store';
import { loadHabits, saveHabits, STORAGE_KEY } from './habit-storage';

const START = new Date('2026-12-17T12:00:00.000Z');

function createStore(storage: Storage): HabitStore {
  TestBed.configureTestingModule({ providers: [{ provide: HABIT_STORAGE, useValue: storage }] });
  return TestBed.inject(HabitStore);
}

describe('HabitStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(START);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('adds a trimmed habit, exposes it and saves it', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    expect(store.add('  Drink water ')).toEqual({ ok: true, name: 'Drink water' });
    expect(store.habits().length).toBe(1);
    const [habit] = store.habits();
    expect(habit.name).toBe('Drink water');
    expect(habit.id).not.toBe('');
    expect(habit.createdAt).toBe(START.toISOString());
    expect(loadHabits(storage, START)).toEqual([habit]);
  });

  it('rejects empty and duplicate names and leaves the list unchanged', () => {
    const store = createStore(createMemoryStorage());
    store.add('Drink water');
    const before = store.habits();
    expect(store.add('')).toEqual({ ok: false, error: 'required' });
    expect(store.add('drink WATER')).toEqual({ ok: false, error: 'duplicate' });
    expect(store.habits()).toEqual(before);
  });

  it('adds the same name once when added twice in a row', () => {
    const store = createStore(createMemoryStorage());
    expect(store.add('Drink water').ok).toBe(true);
    expect(store.add('Drink water')).toEqual({ ok: false, error: 'duplicate' });
    expect(store.habits().length).toBe(1);
  });

  it('removes a habit from the list and from storage', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    store.add('Drink water');
    store.add('Read');
    const [first, second] = store.habits();
    store.remove(first.id);
    expect(store.habits()).toEqual([second]);
    expect(loadHabits(storage, START)).toEqual([second]);
  });

  it('keeps habits after a reload and keeps a deleted habit gone', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    store.add('Drink water');
    store.add('Read');
    TestBed.resetTestingModule();
    const reloaded = createStore(storage);
    expect(reloaded.habits().map((habit) => habit.name)).toEqual(['Drink water', 'Read']);
    reloaded.remove(reloaded.habits()[0].id);
    TestBed.resetTestingModule();
    expect(
      createStore(storage)
        .habits()
        .map((habit) => habit.name),
    ).toEqual(['Read']);
  });

  it('re-saves at start-up so the 365-day clock restarts', () => {
    const storage = createMemoryStorage();
    saveHabits(
      storage,
      [{ id: 'h1', name: 'Drink water', createdAt: '2026-05-01T00:00:00.000Z' }],
      new Date('2026-06-01T00:00:00.000Z'),
    );
    createStore(storage);
    expect(JSON.parse(storage.getItem(STORAGE_KEY)!).lastUsedAt).toBe(START.toISOString());
  });

  it('writes nothing at start-up when there are no habits', () => {
    const storage = createMemoryStorage();
    createStore(storage);
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });

  it('keeps the habit in memory and reports a failed save, then recovers', () => {
    const storage = createMemoryStorage();
    const store = createStore(storage);
    storage.shouldFailWrites = true;
    expect(store.add('Drink water').ok).toBe(true);
    expect(store.habits().length).toBe(1);
    expect(store.saveFailed()).toBe(true);
    storage.shouldFailWrites = false;
    store.add('Read');
    expect(store.saveFailed()).toBe(false);
  });

  it('starts empty and reports a failed save when the browser blocks storage access', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access is denied', 'SecurityError');
    });
    const store = TestBed.inject(HabitStore);
    expect(store.habits()).toEqual([]);
    expect(store.add('Drink water').ok).toBe(true);
    expect(store.habits().length).toBe(1);
    expect(store.saveFailed()).toBe(true);
  });

  it('starts empty when the saved data is unreadable', () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const storage = createMemoryStorage();
    storage.setItem(STORAGE_KEY, '{nope');
    expect(createStore(storage).habits()).toEqual([]);
  });
});
