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

function deleteButton(fixture: ComponentFixture<HabitRow>): HTMLButtonElement | null {
  return fixture.nativeElement.querySelector('button[aria-label="Delete Drink water"]');
}

function card(fixture: ComponentFixture<HabitRow>): HTMLElement {
  return fixture.nativeElement.querySelector('[data-testid="habit-card"]');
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

  it('shows a done card with a Done chip, a struck-through muted name and a tick (AC3)', async () => {
    const notDone = await createRow();
    expect(nameElement(notDone).classList.contains('line-through')).toBe(false);
    expect(notDone.nativeElement.textContent).not.toContain('Done');
    expect(card(notDone).classList).toContain('bg-card');

    const done = await createRow(HABIT, true);
    expect(nameElement(done).classList.contains('line-through')).toBe(true);
    expect(nameElement(done).classList.contains('text-muted')).toBe(true);
    expect(done.nativeElement.textContent).toContain('Done');
    expect(card(done).classList).toContain('bg-accent-soft');
    // the tick overlay is always there; a done row also has the check icon inside its Done chip
    expect(notDone.nativeElement.querySelectorAll('app-icon[name="check"]')).toHaveLength(1);
    expect(done.nativeElement.querySelectorAll('app-icon[name="check"]')).toHaveLength(2);
  });

  it('shows the name and a bin button labelled Delete <name>, with no prompt', async () => {
    const fixture = await createRow();
    expect(fixture.nativeElement.textContent).toContain('Drink water');
    expect(deleteButton(fixture)).not.toBeNull();
    expect(button(fixture, 'Yes')).toBeUndefined();
  });

  it('asks for confirmation after Delete', async () => {
    const fixture = await createRow();
    deleteButton(fixture)!.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Delete "Drink water"?');
    expect(button(fixture, 'Yes')).toBeDefined();
    expect(button(fixture, 'No')).toBeDefined();
    expect(deleteButton(fixture)).toBeNull();
  });

  it('moves focus to No when the prompt appears', async () => {
    const fixture = await createRow();
    document.body.appendChild(fixture.nativeElement);
    deleteButton(fixture)!.focus();
    deleteButton(fixture)!.click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(button(fixture, 'No'));
  });

  it('emits deleteConfirmed once on Yes', async () => {
    const fixture = await createRow();
    const emitted = vi.fn();
    fixture.componentInstance.deleteConfirmed.subscribe(emitted);
    deleteButton(fixture)!.click();
    await fixture.whenStable();
    button(fixture, 'Yes')!.click();
    expect(emitted).toHaveBeenCalledOnce();
  });

  it('on No hides the prompt, emits nothing and focuses Delete', async () => {
    const fixture = await createRow();
    const emitted = vi.fn();
    fixture.componentInstance.deleteConfirmed.subscribe(emitted);
    deleteButton(fixture)!.click();
    await fixture.whenStable();
    button(fixture, 'No')!.click();
    await fixture.whenStable();
    expect(button(fixture, 'Yes')).toBeUndefined();
    expect(emitted).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(deleteButton(fixture));
  });

  it('shows a name containing HTML as plain text', async () => {
    const fixture = await createRow({ ...HABIT, name: '<b>bold</b>' });
    expect(fixture.nativeElement.textContent).toContain('<b>bold</b>');
    expect(fixture.nativeElement.querySelector('b')).toBeNull();
  });

  describe('streak badge', () => {
    function badge(fixture: ComponentFixture<HabitRow>): string {
      const element = fixture.nativeElement.querySelector('[data-testid="streak-badge"]');
      return element.textContent.replace(/\s+/g, ' ').trim();
    }

    function longest(fixture: ComponentFixture<HabitRow>): string {
      return fixture.nativeElement
        .querySelector('[data-testid="longest-streak"]')
        .textContent.replace(/\s+/g, ' ')
        .trim();
    }

    function withStreak(current: number, longestRun: number): Habit {
      const streak: HabitStreak = {
        current,
        longest: longestRun,
        lastDate: null,
        beforeLast: null,
      };
      return { ...HABIT, streak };
    }

    it('shows the current streak in a badge and the longest streak under it (AC2)', async () => {
      const fixture = await createRow(withStreak(3, 5));
      expect(badge(fixture)).toBe('Current streak: 3 days');
      expect(longest(fixture)).toBe('Longest: 5 days');
      expect(
        fixture.nativeElement
          .querySelector('[data-testid="streak-badge"] .sr-only')
          .textContent.trim(),
      ).toBe('Current streak:');
    });

    it.each([
      [1, 1, 'Current streak: 1 day', 'Longest: 1 day'],
      [0, 0, 'Current streak: 0 days', 'Longest: 0 days'],
      [1, 2, 'Current streak: 1 day', 'Longest: 2 days'],
    ])(
      'words %i and %i as "%s" and "%s"',
      async (current, longestRun, expectedBadge, expectedLongest) => {
        const fixture = await createRow(withStreak(current, longestRun));
        expect(badge(fixture)).toBe(expectedBadge);
        expect(longest(fixture)).toBe(expectedLongest);
      },
    );

    it('greys the flame at 0 and colours it above 0, with no live region', async () => {
      const zero = await createRow(withStreak(0, 4));
      expect(
        zero.nativeElement.querySelector('[data-testid="streak-badge"] app-icon').classList,
      ).toContain('text-muted');
      const some = await createRow(withStreak(2, 4));
      expect(
        some.nativeElement.querySelector('[data-testid="streak-badge"] app-icon').classList,
      ).toContain('text-streak');
      expect(some.nativeElement.querySelector('[aria-live]')).toBeNull();
    });

    it('does not strike through the badge when the habit is done', async () => {
      const fixture = await createRow(withStreak(3, 5), true);
      expect(
        fixture.nativeElement
          .querySelector('[data-testid="streak-badge"]')
          .classList.contains('line-through'),
      ).toBe(false);
    });
  });

  describe('tick animation', () => {
    it('pops only after being ticked in this visit, and stops when unticked', async () => {
      const fixture = await createRow();
      expect(checkbox(fixture).classList).not.toContain('motion-safe:animate-pop');
      checkbox(fixture).click();
      fixture.componentRef.setInput('isDone', true);
      await fixture.whenStable();
      expect(checkbox(fixture).classList).toContain('motion-safe:animate-pop');
      checkbox(fixture).click();
      fixture.componentRef.setInput('isDone', false);
      await fixture.whenStable();
      expect(checkbox(fixture).classList).not.toContain('motion-safe:animate-pop');
    });

    it('does not pop a habit that is already done when the row is created', async () => {
      expect(checkbox(await createRow(HABIT, true)).classList).not.toContain(
        'motion-safe:animate-pop',
      );
    });
  });

  it('shows a name containing HTML as plain text in the label, the button label and the confirm', async () => {
    const fixture = await createRow({ ...HABIT, name: '<b>bold</b>' });
    const bin = fixture.nativeElement.querySelector('button[aria-label="Delete <b>bold</b>"]');
    expect(bin).not.toBeNull();
    bin.click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Delete "<b>bold</b>"?');
    expect(fixture.nativeElement.querySelector('b')).toBeNull();
  });
});
