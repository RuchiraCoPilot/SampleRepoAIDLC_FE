import { TestBed, ComponentFixture } from '@angular/core/testing';
import { HabitsPage } from './habits-page';
import { HABIT_STORAGE } from './habit-store';
import { loadHabits, saveHabits } from './habit-storage';
import { createMemoryStorage, MemoryStorage } from './testing/memory-storage';

const NOW = new Date();

function habit(name: string): { id: string; name: string; createdAt: string } {
  return { id: `id-${name}`, name, createdAt: NOW.toISOString() };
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
  const buttons: HTMLButtonElement[] = Array.from(row.querySelectorAll('button'));
  return buttons.find((candidate) => candidate.textContent?.trim() === label)!;
}

describe('HabitsPage', () => {
  it('shows the empty state and no list when there are no habits', async () => {
    const { fixture } = await createPage([]);
    expect(fixture.nativeElement.textContent).toContain(
      'No habits yet. Add your first habit above to get started.',
    );
    expect(fixture.nativeElement.querySelector('ul')).toBeNull();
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
});
