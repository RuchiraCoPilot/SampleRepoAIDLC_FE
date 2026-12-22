import { TestBed, ComponentFixture } from '@angular/core/testing';
import { HabitRow } from './habit-row';
import { Habit } from './habit';
import { EMPTY_STREAK, HabitStreak } from './streak';

const HABIT: Habit = {
  id: 'h1',
  name: 'Drink water',
  createdAt: '2026-12-01T08:00:00.000Z',
  completedDates: [],
  streak: EMPTY_STREAK,
};

async function createRow(
  habit: Habit = HABIT,
  isDone = false,
): Promise<ComponentFixture<HabitRow>> {
  const fixture = TestBed.createComponent(HabitRow);
  fixture.componentRef.setInput('habit', habit);
  fixture.componentRef.setInput('isDone', isDone);
  await fixture.whenStable();
  return fixture;
}

function button(fixture: ComponentFixture<HabitRow>, label: string): HTMLButtonElement | undefined {
  const buttons: HTMLButtonElement[] = Array.from(fixture.nativeElement.querySelectorAll('button'));
  return buttons.find((candidate) => candidate.textContent?.trim() === label);
}

function checkbox(fixture: ComponentFixture<HabitRow>): HTMLInputElement {
  return fixture.nativeElement.querySelector('input[type="checkbox"]');
}

function nameElement(fixture: ComponentFixture<HabitRow>): HTMLElement {
  const spans: HTMLElement[] = Array.from(fixture.nativeElement.querySelectorAll('span'));
  return spans.find((candidate) => candidate.textContent?.trim() === 'Drink water')!;
}

describe('HabitRow', () => {
  it('has a checkbox named "Done today: <name>" that is unticked when not done', async () => {
    const checkboxEl = checkbox(await createRow());
    expect(checkboxEl.getAttribute('aria-label')).toBe('Done today: Drink water');
    expect(checkboxEl.checked).toBe(false);
  });

  it('shows the checkbox ticked when the habit is done', async () => {
    expect(checkbox(await createRow(HABIT, true)).checked).toBe(true);
  });

  it('emits doneChange true and then false as the box is clicked', async () => {
    const fixture = await createRow();
    const emitted = vi.fn();
    fixture.componentInstance.doneChange.subscribe(emitted);
    checkbox(fixture).click();
    checkbox(fixture).click();
    expect(emitted).toHaveBeenNthCalledWith(1, true);
    expect(emitted).toHaveBeenNthCalledWith(2, false);
  });

  it('greys the name with a line through it only when done', async () => {
    const notDone = nameElement(await createRow());
    expect(notDone.classList.contains('line-through')).toBe(false);
    const done = nameElement(await createRow(HABIT, true));
    expect(done.classList.contains('line-through')).toBe(true);
    expect(done.classList.contains('text-gray-500')).toBe(true);
  });

  it('shows the name and a Delete button, with no prompt', async () => {
    const fixture = await createRow();
    expect(fixture.nativeElement.textContent).toContain('Drink water');
    expect(button(fixture, 'Delete')).toBeDefined();
    expect(button(fixture, 'Yes')).toBeUndefined();
  });

  it('asks for confirmation after Delete', async () => {
    const fixture = await createRow();
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Delete "Drink water"?');
    expect(button(fixture, 'Yes')).toBeDefined();
    expect(button(fixture, 'No')).toBeDefined();
    expect(button(fixture, 'Delete')).toBeUndefined();
  });

  it('moves focus to No when the prompt appears', async () => {
    const fixture = await createRow();
    document.body.appendChild(fixture.nativeElement);
    button(fixture, 'Delete')!.focus();
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(button(fixture, 'No'));
  });

  it('emits deleteConfirmed once on Yes', async () => {
    const fixture = await createRow();
    const emitted = vi.fn();
    fixture.componentInstance.deleteConfirmed.subscribe(emitted);
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    button(fixture, 'Yes')!.click();
    expect(emitted).toHaveBeenCalledOnce();
  });

  it('on No hides the prompt, emits nothing and focuses Delete', async () => {
    const fixture = await createRow();
    const emitted = vi.fn();
    fixture.componentInstance.deleteConfirmed.subscribe(emitted);
    button(fixture, 'Delete')!.click();
    await fixture.whenStable();
    button(fixture, 'No')!.click();
    await fixture.whenStable();
    expect(button(fixture, 'Yes')).toBeUndefined();
    expect(emitted).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(button(fixture, 'Delete'));
  });

  it('shows a name containing HTML as plain text', async () => {
    const fixture = await createRow({ ...HABIT, name: '<b>bold</b>' });
    expect(fixture.nativeElement.textContent).toContain('<b>bold</b>');
    expect(fixture.nativeElement.querySelector('b')).toBeNull();
  });

  describe('streak line', () => {
    function streakLine(fixture: ComponentFixture<HabitRow>): HTMLElement {
      return fixture.nativeElement.querySelector('p.text-gray-500');
    }

    function withStreak(current: number, longest: number): Habit {
      const streak: HabitStreak = { current, longest, lastDate: null, beforeLast: null };
      return { ...HABIT, streak };
    }

    it('shows the current and longest streak under the name', async () => {
      const fixture = await createRow(withStreak(3, 5));
      expect(streakLine(fixture).textContent?.trim()).toBe(
        'Current streak: 3 days · Longest: 5 days',
      );
    });

    it.each([
      [1, 1, 'Current streak: 1 day · Longest: 1 day'],
      [0, 0, 'Current streak: 0 days · Longest: 0 days'],
      [1, 2, 'Current streak: 1 day · Longest: 2 days'],
    ])('words %i and %i as "%s"', async (current, longest, expected) => {
      const fixture = await createRow(withStreak(current, longest));
      expect(streakLine(fixture).textContent?.trim()).toBe(expected);
    });

    it('shows the streak line after the name, in small grey text, with no live region', async () => {
      const fixture = await createRow(withStreak(3, 5));
      const line = streakLine(fixture);
      expect(line.classList.contains('text-sm')).toBe(true);
      expect(line.getAttribute('aria-live')).toBeNull();
      expect(nameElement(fixture).compareDocumentPosition(line)).toBe(
        Node.DOCUMENT_POSITION_FOLLOWING,
      );
    });

    it('does not strike through the streak line when the habit is done', async () => {
      const line = streakLine(await createRow(withStreak(3, 5), true));
      expect(line.classList.contains('line-through')).toBe(false);
    });
  });
});
