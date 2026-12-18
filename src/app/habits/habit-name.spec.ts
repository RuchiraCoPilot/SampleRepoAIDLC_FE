import { validateHabitName, MAX_HABIT_NAME_LENGTH } from './habit-name';

describe('validateHabitName', () => {
  it('returns the trimmed name when valid', () => {
    expect(validateHabitName('  Drink water ', [])).toEqual({ ok: true, name: 'Drink water' });
  });

  it.each(['', '   ', '\t\n', '\u00a0\u00a0'])('rejects %j as required', (raw) => {
    expect(validateHabitName(raw, [])).toEqual({ ok: false, error: 'required' });
  });

  it('allows exactly 100 characters after trimming, rejects 101', () => {
    expect(validateHabitName(` ${'a'.repeat(MAX_HABIT_NAME_LENGTH)} `, []).ok).toBe(true);
    expect(validateHabitName('a'.repeat(MAX_HABIT_NAME_LENGTH + 1), [])).toEqual({
      ok: false,
      error: 'too-long',
    });
  });

  it('rejects a duplicate ignoring case and surrounding spaces', () => {
    expect(validateHabitName('  drink WATER ', ['Drink water'])).toEqual({
      ok: false,
      error: 'duplicate',
    });
  });

  it('checks required before the other rules', () => {
    expect(validateHabitName('   ', [''])).toEqual({ ok: false, error: 'required' });
  });

  it('checks too-long before duplicate', () => {
    const longName = 'a'.repeat(MAX_HABIT_NAME_LENGTH + 1);
    expect(validateHabitName(longName, [longName])).toEqual({ ok: false, error: 'too-long' });
  });
});
