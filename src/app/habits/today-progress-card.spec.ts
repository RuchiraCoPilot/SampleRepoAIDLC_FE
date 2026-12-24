import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Habit } from './habit';
import { HABIT_STORAGE, HabitStore } from './habit-store';
import { saveHabits } from './habit-storage';
import { EMPTY_STREAK } from './streak';
import { createMemoryStorage } from './testing/memory-storage';
import { TodayProgressCard } from './today-progress-card';

const TODAY = '2026-12-22';

function habit(name: string, done: boolean): Habit {
  return {
    id: name,
    name,
    createdAt: new Date().toISOString(),
    completedDates: done ? [TODAY] : [],
    streak: EMPTY_STREAK,
  };
}

async function createCard(habits: Habit[]): Promise<ComponentFixture<TodayProgressCard>> {
  const storage = createMemoryStorage();
  saveHabits(storage, habits, new Date());
  TestBed.configureTestingModule({ providers: [{ provide: HABIT_STORAGE, useValue: storage }] });
  const fixture = TestBed.createComponent(TodayProgressCard);
  await fixture.whenStable();
  return fixture;
}

function root(fixture: ComponentFixture<TodayProgressCard>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

describe('TodayProgressCard', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 22, 9, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('shows "1 of 3 done" in a polite live region and a matching progress bar (AC3)', async () => {
    const fixture = await createCard([habit('A', true), habit('B', false), habit('C', false)]);
    expect(root(fixture).querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe(
      '1 of 3 done',
    );
    const bar = root(fixture).querySelector('[role="progressbar"]');
    expect(bar?.getAttribute('aria-valuenow')).toBe('1');
    expect(bar?.getAttribute('aria-valuemax')).toBe('3');
    expect(root(fixture).textContent).toContain('Today');
  });

  it('updates to "2 of 3 done" when another habit is ticked (AC3)', async () => {
    const fixture = await createCard([habit('A', true), habit('B', false), habit('C', false)]);
    TestBed.inject(HabitStore).setDoneToday('B', true);
    await fixture.whenStable();
    expect(root(fixture).querySelector('[aria-live="polite"]')?.textContent?.trim()).toBe(
      '2 of 3 done',
    );
    expect(root(fixture).querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow')).toBe(
      '2',
    );
    expect(root(fixture).textContent).not.toContain('All done for today!');
  });

  it('shows the celebration only when every habit is done', async () => {
    const fixture = await createCard([habit('A', true), habit('B', false)]);
    expect(root(fixture).textContent).not.toContain('All done for today!');
    TestBed.inject(HabitStore).setDoneToday('B', true);
    await fixture.whenStable();
    expect(root(fixture).textContent).toContain('All done for today!');
  });
});
