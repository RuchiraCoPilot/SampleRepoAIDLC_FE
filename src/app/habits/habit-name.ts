export const MAX_HABIT_NAME_LENGTH = 100;

export type HabitNameError = 'required' | 'duplicate' | 'too-long';

export type HabitNameResult = { ok: true; name: string } | { ok: false; error: HabitNameError };

function normalize(name: string): string {
  return name.trim().toLowerCase();
}

export function validateHabitName(
  rawName: string,
  existingNames: readonly string[],
): HabitNameResult {
  const name = rawName.trim();
  if (name === '') {
    return { ok: false, error: 'required' };
  }
  if (name.length > MAX_HABIT_NAME_LENGTH) {
    return { ok: false, error: 'too-long' };
  }
  const isDuplicate = existingNames.some((existing) => normalize(existing) === normalize(name));
  if (isDuplicate) {
    return { ok: false, error: 'duplicate' };
  }
  return { ok: true, name };
}
