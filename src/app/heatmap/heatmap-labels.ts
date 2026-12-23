export function describeCount(done: number, total: number): string {
  return `${done} of ${total} ${total === 1 ? 'habit' : 'habits'} done`;
}

export function describeHabitDay(name: string, isDone: boolean): string {
  return `${name} ${isDone ? 'done' : 'not done'}`;
}
