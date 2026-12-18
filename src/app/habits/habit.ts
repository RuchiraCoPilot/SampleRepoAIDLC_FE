export interface Habit {
  id: string;
  name: string;
  /** ISO 8601 timestamp of when the habit was added. */
  createdAt: string;
}
