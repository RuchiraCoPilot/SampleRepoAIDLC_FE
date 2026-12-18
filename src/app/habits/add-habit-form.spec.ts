import { TestBed, ComponentFixture } from '@angular/core/testing';
import { AddHabitForm } from './add-habit-form';
import { HABIT_STORAGE, HabitStore } from './habit-store';
import { createMemoryStorage } from './testing/memory-storage';

function setup(): { fixture: ComponentFixture<AddHabitForm>; store: HabitStore } {
  TestBed.configureTestingModule({
    providers: [{ provide: HABIT_STORAGE, useValue: createMemoryStorage() }],
  });
  const store = TestBed.inject(HabitStore);
  const fixture = TestBed.createComponent(AddHabitForm);
  return { fixture, store };
}

function input(fixture: ComponentFixture<AddHabitForm>): HTMLInputElement {
  return fixture.nativeElement.querySelector('input');
}

async function typeName(fixture: ComponentFixture<AddHabitForm>, value: string): Promise<void> {
  input(fixture).value = value;
  input(fixture).dispatchEvent(new Event('input'));
  await fixture.whenStable();
}

async function submit(fixture: ComponentFixture<AddHabitForm>): Promise<void> {
  fixture.nativeElement
    .querySelector('form')
    .dispatchEvent(new Event('submit', { cancelable: true }));
  await fixture.whenStable();
}

function message(fixture: ComponentFixture<AddHabitForm>): string {
  return fixture.nativeElement.querySelector('[aria-live]').textContent.trim();
}

describe('AddHabitForm', () => {
  it('adds the habit, clears the input and keeps focus in it', async () => {
    const { fixture, store } = setup();
    await fixture.whenStable();
    await typeName(fixture, 'Drink water');
    await submit(fixture);
    expect(store.habits().map((habit) => habit.name)).toEqual(['Drink water']);
    expect(input(fixture).value).toBe('');
    expect(document.activeElement).toBe(input(fixture));
  });

  it.each(['', '   ', '\t\n'])('shows a required message for %j and adds nothing', async (raw) => {
    const { fixture, store } = setup();
    await fixture.whenStable();
    await typeName(fixture, raw);
    await submit(fixture);
    expect(message(fixture)).toBe('Please enter a habit name.');
    expect(store.habits()).toEqual([]);
  });

  it('shows a duplicate message and keeps one habit', async () => {
    const { fixture, store } = setup();
    await fixture.whenStable();
    await typeName(fixture, 'Drink water');
    await submit(fixture);
    await typeName(fixture, ' Drink water ');
    await submit(fixture);
    expect(message(fixture)).toBe('You\'re already tracking "Drink water".');
    expect(store.habits().length).toBe(1);
  });

  it('shows a too-long message for 101 characters', async () => {
    const { fixture } = setup();
    await fixture.whenStable();
    await typeName(fixture, 'a'.repeat(101));
    await submit(fixture);
    expect(message(fixture)).toBe('Habit names can be at most 100 characters.');
  });

  it('removes the message when typing again', async () => {
    const { fixture } = setup();
    await fixture.whenStable();
    await submit(fixture);
    expect(message(fixture)).not.toBe('');
    await typeName(fixture, 'D');
    expect(message(fixture)).toBe('');
  });

  it('labels the input', async () => {
    const { fixture } = setup();
    await fixture.whenStable();
    const label: HTMLLabelElement = fixture.nativeElement.querySelector('label');
    expect(label.htmlFor).not.toBe('');
    expect(label.htmlFor).toBe(input(fixture).id);
  });
});
