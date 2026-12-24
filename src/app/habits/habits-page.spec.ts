import { TestBed, ComponentFixture } from '@angular/core/testing';
import { Habit } from './habit';
import { EMPTY_STREAK, HabitStreak } from './streak';
import { HabitsPage } from './habits-page';
import { HABIT_STORAGE } from './habit-store';
import { loadHabits, saveHabits } from './habit-storage';
import { createMemoryStorage, MemoryStorage } from './testing/memory-storage';

const NOW = new Date();

function habit(name: string): Habit {
  return {
    id: `id-${name}`,
    name,
    createdAt: NOW.toISOString(),
    completedDates: [],
    streak: EMPTY_STREAK,
  };
}

async function createPage(
  names: string[],
  prepare: (storage: MemoryStorage) => void = () => undefined,
): Promise<{ fixture: ComponentFixture<HabitsPage>; storage: MemoryStorage }> {
  const storage = createMemoryStorage();
  if (names.length > 0) {
    saveHabits(storage, names.map(habit), NOW);
  }
  prepare(storage);
  TestBed.configureTestingModule({ providers: [{ provide: HABIT_STORAGE, useValue: storage }] });
  const fixture = TestBed.createComponent(HabitsPage);
  await fixture.whenStable();
  return { fixture, storage };
}

function rowButton(
  fixture: ComponentFixture<HabitsPage>,
  habitName: string,
  label: string,
): HTMLButtonElement {
  const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('li'));
  const row = rows.find((candidate) => candidate.textContent?.includes(habitName))!;
  if (label === 'Delete') {
    return row.querySelector<HTMLButtonElement>(`button[aria-label="Delete ${habitName}"]`)!;
  }
  const buttons: HTMLButtonElement[] = Array.from(row.querySelectorAll('button'));
  return buttons.find((candidate) => candidate.textContent?.trim() === label)!;
}

function rowCheckbox(fixture: ComponentFixture<HabitsPage>, habitName: string): HTMLInputElement {
  const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('li'));
  const row = rows.find((candidate) => candidate.textContent?.includes(habitName))!;
  return row.querySelector('input[type="checkbox"]')!;
}

describe('HabitsPage', () => {
  it('shows the friendly empty state and no list or progress card when there are no habits (AC5)', async () => {
    const { fixture } = await createPage([]);
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('No habits yet');
    expect(text).toContain('Add your first habit above to get started.');
    expect(fixture.nativeElement.querySelector('ul')).toBeNull();
    expect(fixture.nativeElement.querySelector('app-today-progress-card')).toBeNull();
  });

  it('shows the Today progress card when there are habits (AC3)', async () => {
    const { fixture } = await createPage(['Drink water', 'Read']);
    const card = fixture.nativeElement.querySelector('app-today-progress-card');
    expect(card).not.toBeNull();
    expect(card.textContent).toContain('0 of 2 done');
  });

  it('lists the saved habits in order without the empty state', async () => {
    const { fixture } = await createPage(['Drink water', 'Read']);
    const items: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('li'));
    expect(items.length).toBe(2);
    expect(items[0].textContent).toContain('Drink water');
    expect(items[1].textContent).toContain('Read');
    expect(fixture.nativeElement.textContent).not.toContain('No habits yet.');
  });

  it('shows a message when saving fails', async () => {
    const { fixture } = await createPage(['Drink water'], (storage) => {
      storage.shouldFailWrites = true;
    });
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain(
      "Couldn't save your habits in this browser — changes will be lost on reload.",
    );
  });

  it('does not show the save message when saving works', async () => {
    const { fixture } = await createPage(['Drink water']);
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });

  it('deletes a habit after Yes and keeps it deleted', async () => {
    const { fixture, storage } = await createPage(['Drink water']);
    rowButton(fixture, 'Drink water', 'Delete').click();
    await fixture.whenStable();
    rowButton(fixture, 'Drink water', 'Yes').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).not.toContain('Drink water');
    expect(loadHabits(storage, new Date())).toEqual([]);
  });

  it('moves focus to the habit name box after Yes removes a habit', async () => {
    const { fixture } = await createPage(['Drink water']);
    document.body.appendChild(fixture.nativeElement);
    rowButton(fixture, 'Drink water', 'Delete').click();
    await fixture.whenStable();
    rowButton(fixture, 'Drink water', 'Yes').click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('#habit-name'));
    fixture.nativeElement.remove();
  });

  it('keeps the habit after No', async () => {
    const { fixture } = await createPage(['Drink water']);
    rowButton(fixture, 'Drink water', 'Delete').click();
    await fixture.whenStable();
    rowButton(fixture, 'Drink water', 'No').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Drink water');
  });

  it('keeps a row waiting for Yes or No with its own habit when another row is deleted', async () => {
    const { fixture } = await createPage(['A', 'B']);
    rowButton(fixture, 'B', 'Delete').click();
    await fixture.whenStable();
    rowButton(fixture, 'A', 'Delete').click();
    await fixture.whenStable();
    rowButton(fixture, 'A', 'Yes').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('li').length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Delete "B"?');
    expect(rowButton(fixture, 'B', 'Yes')).toBeDefined();
    expect(rowButton(fixture, 'B', 'No')).toBeDefined();
  });

  it('has a Habits heading', async () => {
    const { fixture } = await createPage([]);
    expect(fixture.nativeElement.querySelector('h1').textContent.trim()).toBe('Habits');
  });

  describe('checking off habits', () => {
    const TODAY_KEY = '2026-12-18';

    function seedDone(storage: MemoryStorage): void {
      saveHabits(
        storage,
        [{ ...habit('Drink water'), completedDates: [TODAY_KEY] }, habit('Read')],
        new Date(),
      );
    }

    beforeEach(() => vi.setSystemTime(new Date(2026, 11, 18, 9, 0)));
    afterEach(() => vi.useRealTimers());

    it('shows today’s date in full under the heading', async () => {
      const { fixture } = await createPage([]);
      expect(fixture.nativeElement.textContent).toContain('Today: Friday, December 18, 2026');
    });

    it('ticks only the clicked habit and saves it (AC1, AC5)', async () => {
      const { fixture, storage } = await createPage(['Drink water', 'Read']);
      rowCheckbox(fixture, 'Drink water').click();
      await fixture.whenStable();
      expect(rowCheckbox(fixture, 'Drink water').checked).toBe(true);
      expect(rowCheckbox(fixture, 'Read').checked).toBe(false);
      expect(loadHabits(storage, new Date())[0].completedDates).toEqual([TODAY_KEY]);
    });

    it('unticks a habit when its box is clicked again (AC2)', async () => {
      const { fixture, storage } = await createPage([], seedDone);
      rowCheckbox(fixture, 'Drink water').click();
      await fixture.whenStable();
      expect(rowCheckbox(fixture, 'Drink water').checked).toBe(false);
      expect(loadHabits(storage, new Date())[0].completedDates).toEqual([]);
    });

    it('opens with a habit saved for today already ticked (AC3)', async () => {
      const { fixture } = await createPage([], seedDone);
      expect(rowCheckbox(fixture, 'Drink water').checked).toBe(true);
      expect(rowCheckbox(fixture, 'Read').checked).toBe(false);
    });

    it('moves the progress count when a habit is ticked (AC3)', async () => {
      const { fixture } = await createPage(['Drink water', 'Read']);
      const card = (): string =>
        fixture.nativeElement.querySelector('app-today-progress-card').textContent;
      expect(card()).toContain('0 of 2 done');
      rowCheckbox(fixture, 'Drink water').click();
      await fixture.whenStable();
      expect(card()).toContain('1 of 2 done');
    });

    it('keeps the tick and shows the save-failed message when saving fails', async () => {
      const { fixture, storage } = await createPage(['Drink water']);
      storage.shouldFailWrites = true;
      rowCheckbox(fixture, 'Drink water').click();
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
      expect(rowCheckbox(fixture, 'Drink water').checked).toBe(true);
    });

    it('keeps focus on the checkbox after ticking', async () => {
      const { fixture } = await createPage(['Drink water']);
      document.body.appendChild(fixture.nativeElement);
      try {
        const box = rowCheckbox(fixture, 'Drink water');
        box.focus();
        box.click();
        await fixture.whenStable();
        expect(document.activeElement).toBe(box);
      } finally {
        fixture.nativeElement.remove();
      }
    });
  });

  describe('showing streaks', () => {
    beforeEach(() => vi.setSystemTime(new Date(2026, 11, 18, 9, 0)));
    afterEach(() => vi.useRealTimers());

    function rowText(fixture: ComponentFixture<HabitsPage>, habitName: string): string {
      const rows: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('li'));
      return rows
        .find((candidate) => candidate.textContent?.includes(habitName))!
        .textContent!.replace(/\s+/g, ' ');
    }

    function seedRun(storage: MemoryStorage): void {
      const streak: HabitStreak = {
        current: 2,
        longest: 2,
        lastDate: '2026-12-17',
        beforeLast: null,
      };
      saveHabits(
        storage,
        [
          { ...habit('Drink water'), completedDates: ['2026-12-16', '2026-12-17'], streak },
          habit('Read'),
        ],
        new Date(),
      );
    }

    it('updates the clicked habit’s streak line at once and leaves the others (AC5)', async () => {
      const { fixture } = await createPage([], seedRun);
      expect(rowText(fixture, 'Drink water')).toContain('Current streak: 2 days');
      expect(rowText(fixture, 'Drink water')).toContain('Longest: 2 days');
      rowCheckbox(fixture, 'Drink water').click();
      await fixture.whenStable();
      expect(rowText(fixture, 'Drink water')).toContain('Current streak: 3 days');
      expect(rowText(fixture, 'Drink water')).toContain('Longest: 3 days');
      expect(rowText(fixture, 'Read')).toContain('Current streak: 0 days');
      expect(rowText(fixture, 'Read')).toContain('Longest: 0 days');
    });

    it('puts the streak line back when the box is unticked', async () => {
      const { fixture } = await createPage([], seedRun);
      rowCheckbox(fixture, 'Drink water').click();
      await fixture.whenStable();
      rowCheckbox(fixture, 'Drink water').click();
      await fixture.whenStable();
      expect(rowText(fixture, 'Drink water')).toContain('Current streak: 2 days');
      expect(rowText(fixture, 'Drink water')).toContain('Longest: 2 days');
    });
  });
});
