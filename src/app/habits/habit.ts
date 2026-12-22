import { HabitStreak } from './streak';

export interface Habit {
  id: string;
  name: string;
  /** ISO 8601 timestamp of when the habit was added. */
  createdAt: string;
  /** Unique local "YYYY-MM-DD" dates the habit was checked off, in the order they were checked. */
  completedDates: string[];
  /** Current and longest streak, saved with the habit and updated on every tick and untick. */
  streak: HabitStreak;
}
