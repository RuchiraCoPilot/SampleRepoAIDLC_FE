import { TestBed } from '@angular/core/testing';
import { createMemoryStorage } from './testing/memory-storage';
import { Habit } from './habit';
import { HABIT_STORAGE, HabitStore } from './habit-store';
import { loadHabits, saveHabits, STORAGE_KEY } from './habit-storage';
import { EMPTY_STREAK, HabitStreak } from './streak';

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
    expect(habit.completedDates).toEqual([]);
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
      [
        {
          id: 'h1',
          name: 'Drink water',
          createdAt: '2026-05-01T00:00:00.000Z',
          completedDates: [],
          streak: EMPTY_STREAK,
        },
      ],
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

  describe('checking habits off for today', () => {
    const DAY_1 = new Date(2026, 11, 18, 9, 0);
    const DAY_2 = new Date(2026, 11, 19, 9, 0);

    function storeWith(storage: Storage, ...names: string[]): HabitStore {
      const store = createStore(storage);
      names.forEach((name) => store.add(name));
      return store;
    }

    beforeEach(() => vi.setSystemTime(DAY_1));

    it('sets today to the local date key when the store is created', () => {
      expect(createStore(createMemoryStorage()).today()).toBe('2026-12-18');
    });

    it('ticks a habit for today and saves it (AC1)', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      store.setDoneToday(store.habits()[0].id, true);
      expect(store.isDoneToday(store.habits()[0])).toBe(true);
      expect(loadHabits(storage, DAY_1)[0].completedDates).toEqual(['2026-12-18']);
    });

    it('unticks a habit for today and saves it (AC2)', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      const { id } = store.habits()[0];
      store.setDoneToday(id, true);
      store.setDoneToday(id, false);
      expect(store.isDoneToday(store.habits()[0])).toBe(false);
      expect(loadHabits(storage, DAY_1)[0].completedDates).toEqual([]);
    });

    it('stores the date once when a habit is ticked twice', () => {
      const store = storeWith(createMemoryStorage(), 'Drink water');
      const { id } = store.habits()[0];
      store.setDoneToday(id, true);
      store.setDoneToday(id, true);
      expect(store.habits()[0].completedDates).toEqual(['2026-12-18']);
    });

    it('leaves the other habits untouched when one is ticked (AC5)', () => {
      const store = storeWith(createMemoryStorage(), 'Drink water', 'Read');
      const [first, second] = store.habits();
      store.setDoneToday(first.id, true);
      expect(store.habits()[1]).toBe(second);
      expect(store.isDoneToday(store.habits()[1])).toBe(false);
    });

    it('still shows a habit as done after a reload (AC3)', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      store.setDoneToday(store.habits()[0].id, true);
      TestBed.resetTestingModule();
      const reloaded = createStore(storage);
      expect(reloaded.isDoneToday(reloaded.habits()[0])).toBe(true);
    });

    it('shows a new day as not done but keeps yesterday stored (AC4)', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      store.setDoneToday(store.habits()[0].id, true);
      TestBed.resetTestingModule();
      vi.setSystemTime(DAY_2);
      const nextDay = createStore(storage);
      expect(nextDay.today()).toBe('2026-12-19');
      expect(nextDay.isDoneToday(nextDay.habits()[0])).toBe(false);
      expect(loadHabits(storage, DAY_2)[0].completedDates).toEqual(['2026-12-18']);
    });

    it('keeps recording for the page-load date when the page stays open past midnight', () => {
      const store = storeWith(createMemoryStorage(), 'Drink water');
      vi.setSystemTime(DAY_2);
      expect(store.today()).toBe('2026-12-18');
      store.setDoneToday(store.habits()[0].id, true);
      expect(store.habits()[0].completedDates).toEqual(['2026-12-18']);
    });

    it('removes every trace of a deleted habit’s dates from storage (AC6)', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water', 'Read');
      store.setDoneToday(store.habits()[0].id, true);
      store.remove(store.habits()[0].id);
      const saved = JSON.parse(storage.getItem(STORAGE_KEY)!).habits as Habit[];
      expect(saved.map((habit) => habit.name)).toEqual(['Read']);
      expect(saved.flatMap((habit) => habit.completedDates)).toEqual([]);
    });

    it('does nothing for an unknown id', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      const before = { habits: store.habits(), raw: storage.getItem(STORAGE_KEY) };
      store.setDoneToday('missing', true);
      expect(store.habits()).toBe(before.habits);
      expect(storage.getItem(STORAGE_KEY)).toBe(before.raw);
    });

    it('unticks fully when today is listed twice in the saved data', () => {
      const storage = createMemoryStorage();
      const twice = { id: 'h1', name: 'Drink water', createdAt: DAY_1.toISOString() };
      saveHabits(
        storage,
        [{ ...twice, completedDates: ['2026-12-18', '2026-12-18'], streak: EMPTY_STREAK }],
        DAY_1,
      );
      const store = createStore(storage);
      store.setDoneToday('h1', false);
      expect(store.isDoneToday(store.habits()[0])).toBe(false);
    });

    it('keeps the tick on screen and reports a failed save', () => {
      const storage = createMemoryStorage();
      const store = storeWith(storage, 'Drink water');
      storage.shouldFailWrites = true;
      store.setDoneToday(store.habits()[0].id, true);
      expect(store.isDoneToday(store.habits()[0])).toBe(true);
      expect(store.saveFailed()).toBe(true);
    });

    it('migrates version-1 data at start-up and saves it back as version 3', () => {
      const storage = createMemoryStorage();
      const old = { id: 'h1', name: 'Drink water', createdAt: DAY_1.toISOString() };
      storage.setItem(
        STORAGE_KEY,
        JSON.stringify({ version: 1, lastUsedAt: DAY_1.toISOString(), habits: [old] }),
      );
      const store = createStore(storage);
      expect(store.habits()).toEqual([{ ...old, completedDates: [], streak: EMPTY_STREAK }]);
      expect(JSON.parse(storage.getItem(STORAGE_KEY)!).version).toBe(3);
    });
  });

  describe('streaks', () => {
    const day = (dayOfMonth: number): Date => new Date(2026, 11, dayOfMonth, 9, 0);

    function seed(storage: Storage, streak: HabitStreak, completedDates: string[] = []): void {
      saveHabits(
        storage,
        [
          {
            id: 'h1',
            name: 'Drink water',
            createdAt: day(1).toISOString(),
            completedDates,
            streak,
          },
        ],
        day(18),
      );
    }

    beforeEach(() => vi.setSystemTime(day(18)));

    it('sets a lapsed current streak to 0 at start-up, keeps the longest and saves it (AC3)', () => {
      const storage = createMemoryStorage();
      seed(storage, { current: 3, longest: 5, lastDate: '2026-12-15', beforeLast: null });
      const expected = { current: 0, longest: 5, lastDate: '2026-12-15', beforeLast: null };
      expect(createStore(storage).habits()[0].streak).toEqual(expected);
      expect(loadHabits(storage, day(18))[0].streak).toEqual(expected);
    });

    it('keeps a current streak whose last tick was yesterday (AC2)', () => {
      const storage = createMemoryStorage();
      const streak = { current: 2, longest: 2, lastDate: '2026-12-17', beforeLast: null };
      seed(storage, streak);
      expect(createStore(storage).habits()[0].streak).toEqual(streak);
    });

    it('shows 0 when the last tick is in the future, then starts again at 1 on a tick', () => {
      const storage = createMemoryStorage();
      seed(storage, { current: 3, longest: 3, lastDate: '2026-12-25', beforeLast: null });
      const store = createStore(storage);
      expect(store.habits()[0].streak.current).toBe(0);
      store.setDoneToday('h1', true);
      expect(store.habits()[0].streak).toMatchObject({
        current: 1,
        longest: 3,
        lastDate: '2026-12-18',
      });
    });

    it('raises the current and longest streak on a tick and saves it (AC5)', () => {
      const storage = createMemoryStorage();
      seed(storage, { current: 2, longest: 2, lastDate: '2026-12-17', beforeLast: null }, [
        '2026-12-16',
        '2026-12-17',
      ]);
      const store = createStore(storage);
      store.setDoneToday('h1', true);
      const expected = {
        current: 3,
        longest: 3,
        lastDate: '2026-12-18',
        beforeLast: { current: 2, longest: 2, lastDate: '2026-12-17' },
      };
      expect(store.habits()[0].streak).toEqual(expected);
      expect(loadHabits(storage, day(18))[0].streak).toEqual(expected);
    });

    it('restores the numbers from before today’s tick on an untick and saves them', () => {
      const storage = createMemoryStorage();
      const before = { current: 2, longest: 2, lastDate: '2026-12-17', beforeLast: null };
      seed(storage, before, ['2026-12-16', '2026-12-17']);
      const store = createStore(storage);
      store.setDoneToday('h1', true);
      store.setDoneToday('h1', false);
      expect(store.habits()[0].streak).toEqual(before);
      expect(loadHabits(storage, day(18))[0].streak).toEqual(before);
    });

    it('still restores the exact numbers when unticking after a reload on the same day', () => {
      const storage = createMemoryStorage();
      const before = { current: 4, longest: 4, lastDate: '2026-12-17', beforeLast: null };
      seed(storage, before);
      createStore(storage).setDoneToday('h1', true);
      TestBed.resetTestingModule();
      const reloaded = createStore(storage);
      reloaded.setDoneToday('h1', false);
      expect(reloaded.habits()[0].streak).toEqual(before);
    });

    it('gives a new habit 0 and 0 (AC4)', () => {
      const store = createStore(createMemoryStorage());
      store.add('Drink water');
      expect(store.habits()[0].streak).toEqual(EMPTY_STREAK);
    });

    it('counts three days in a row, restarts after a skipped day and keeps the longest (AC1, AC6)', () => {
      const storage = createMemoryStorage();
      createStore(storage).add('Drink water');
      const { id } = loadHabits(storage, day(18))[0];
      const currents: number[] = [];
      let streak: HabitStreak = EMPTY_STREAK;
      for (const date of [day(18), day(19), day(20), day(22)]) {
        TestBed.resetTestingModule();
        vi.setSystemTime(date);
        const store = createStore(storage);
        store.setDoneToday(id, true);
        streak = store.habits()[0].streak;
        currents.push(streak.current);
      }
      expect(currents).toEqual([1, 2, 3, 1]);
      expect(streak.longest).toBe(3);
    });

    it('leaves the other habits’ streaks untouched when one is ticked', () => {
      const store = createStore(createMemoryStorage());
      store.add('Drink water');
      store.add('Read');
      const [first, second] = store.habits();
      store.setDoneToday(first.id, true);
      expect(store.habits()[1]).toBe(second);
    });

    it('removes a habit’s streak from storage with the habit', () => {
      const storage = createMemoryStorage();
      const store = createStore(storage);
      store.add('Drink water');
      store.add('Read');
      store.setDoneToday(store.habits()[0].id, true);
      store.remove(store.habits()[0].id);
      const saved = JSON.parse(storage.getItem(STORAGE_KEY)!).habits as Habit[];
      expect(saved.map((habit) => habit.name)).toEqual(['Read']);
      expect(saved[0].streak).toEqual(EMPTY_STREAK);
    });

    it('keeps the new streak on screen and reports a failed save', () => {
      const storage = createMemoryStorage();
      const store = createStore(storage);
      store.add('Drink water');
      storage.shouldFailWrites = true;
      store.setDoneToday(store.habits()[0].id, true);
      expect(store.habits()[0].streak.current).toBe(1);
      expect(store.saveFailed()).toBe(true);
    });

    it('ticks with the page-load date when the page stays open past midnight', () => {
      const store = createStore(createMemoryStorage());
      store.add('Drink water');
      vi.setSystemTime(day(19));
      store.setDoneToday(store.habits()[0].id, true);
      expect(store.habits()[0].streak.lastDate).toBe('2026-12-18');
    });

    it('upgrades version-2 data at start-up and saves it back as version 3', () => {
      const storage = createMemoryStorage();
      const old = { id: 'h1', name: 'Drink water', createdAt: day(1).toISOString() };
      storage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          version: 2,
          lastUsedAt: day(18).toISOString(),
          habits: [{ ...old, completedDates: ['2026-12-16', '2026-12-17'] }],
        }),
      );
      const store = createStore(storage);
      expect(store.habits()[0].streak).toMatchObject({
        current: 2,
        longest: 2,
        lastDate: '2026-12-17',
      });
      expect(JSON.parse(storage.getItem(STORAGE_KEY)!).version).toBe(3);
    });
  });
});
