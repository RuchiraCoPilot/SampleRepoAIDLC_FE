export interface Habit {
  id: string;
  name: string;
  /** ISO 8601 timestamp of when the habit was added. */
  createdAt: string;
  /** Unique local "YYYY-MM-DD" dates the habit was checked off, in the order they were checked. */
  completedDates: string[];
}
