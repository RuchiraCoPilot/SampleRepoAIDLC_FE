import { Habit } from './habit';

/** How many habits are ticked on the given day (a local date key such as "2026-12-22"). */
export function countDoneToday(habits: readonly Habit[], today: string): number {
  return habits.filter((habit) => habit.completedDates.includes(today)).length;
}

export function describeProgress(done: number, total: number): string {
  return `${done} of ${total} done`;
}

export function isAllDone(done: number, total: number): boolean {
  return total > 0 && done >= total;
}
