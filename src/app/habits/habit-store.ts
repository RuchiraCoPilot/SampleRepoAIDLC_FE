import { inject, Injectable, InjectionToken, signal, Signal } from '@angular/core';
import { Habit } from './habit';
import { HabitNameResult, validateHabitName } from './habit-name';
import { loadHabits, saveHabits } from './habit-storage';
import { toLocalDateKey } from './local-date';
import { checkToday, EMPTY_STREAK, refreshForToday, uncheckToday } from './streak';

function blockedStorage(): Storage {
  const blocked = (): never => {
    throw new Error('Browser storage is not available');
  };
  return {
    get length(): number {
      return blocked();
    },
    clear: blocked,
    getItem: blocked,
    key: blocked,
    removeItem: blocked,
    setItem: blocked,
  };
}

function browserStorage(): Storage {
  try {
    return localStorage;
  } catch {
    // Some browsers throw just for touching localStorage when site data is blocked.
    return blockedStorage();
  }
}

export const HABIT_STORAGE = new InjectionToken<Storage>('HABIT_STORAGE', {
  factory: browserStorage,
});

@Injectable({ providedIn: 'root' })
export class HabitStore {
  private readonly storage = inject(HABIT_STORAGE);
  private readonly habitList = signal<readonly Habit[]>([]);
  private readonly saveFailedFlag = signal(false);

  private readonly todayKey = signal(toLocalDateKey(new Date()));

  /** Local date key fixed when the store is created: the date the page was opened on. */
  readonly today: Signal<string> = this.todayKey.asReadonly();
  readonly habits: Signal<readonly Habit[]> = this.habitList.asReadonly();
  readonly saveFailed: Signal<boolean> = this.saveFailedFlag.asReadonly();

  constructor() {
    const today = this.today();
    const saved = loadHabits(this.storage, new Date()).map((habit) => ({
      ...habit,
      streak: refreshForToday(habit.streak, today),
    }));
    this.habitList.set(saved);
    if (saved.length > 0) {
      // Saving again moves "last used" to today, which restarts the 365-day expiry.
      this.save();
    }
  }

  add(rawName: string): HabitNameResult {
    const result = validateHabitName(
      rawName,
      this.habitList().map((habit) => habit.name),
    );
    if (result.ok) {
      const habit: Habit = {
        id: crypto.randomUUID(),
        name: result.name,
        createdAt: new Date().toISOString(),
        completedDates: [],
        streak: EMPTY_STREAK,
      };
      this.habitList.update((habits) => [...habits, habit]);
      this.save();
    }
    return result;
  }

  remove(id: string): void {
    this.habitList.update((habits) => habits.filter((habit) => habit.id !== id));
    this.save();
  }

  isDoneToday(habit: Habit): boolean {
    return habit.completedDates.includes(this.today());
  }

  setDoneToday(id: string, isDone: boolean): void {
    if (!this.habitList().some((habit) => habit.id === id)) {
      return;
    }
    const today = this.today();
    this.habitList.update((habits) =>
      habits.map((habit) => {
        if (habit.id !== id) {
          return habit;
        }
        const others = habit.completedDates.filter((date) => date !== today);
        return {
          ...habit,
          completedDates: isDone ? [...others, today] : others,
          streak: isDone ? checkToday(habit.streak, today) : uncheckToday(habit.streak, today),
        };
      }),
    );
    this.save();
  }

  private save(): void {
    const isSaved = saveHabits(this.storage, this.habitList(), new Date());
    this.saveFailedFlag.set(!isSaved);
  }
}
