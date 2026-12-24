export function describeCount(done: number, total: number): string {
  return `${done} of ${total} ${total === 1 ? 'habit' : 'habits'} done`;
}

export function describeHabitDay(name: string, isDone: boolean): string {
  return `${name} ${isDone ? 'done' : 'not done'}`;
}

export const NO_DAYS_DONE_TEXT = 'No habits done in the last 12 weeks yet.';

export function describeActiveDays(activeDays: number, totalDays: number): string {
  return `Days with a habit done: ${activeDays} of ${totalDays}`;
}

export function describeDaysDone(daysDone: number, totalDays: number): string {
  return `Days done: ${daysDone} of ${totalDays}`;
}

export function describeBestDay(day: string, done: number, total: number): string {
  return `Best day: ${day} (${done} of ${total})`;
}
