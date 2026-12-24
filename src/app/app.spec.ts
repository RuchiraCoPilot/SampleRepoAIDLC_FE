import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { Habit } from './habits/habit';
import { HABIT_STORAGE, HabitStore } from './habits/habit-store';
import { saveHabits } from './habits/habit-storage';
import { EMPTY_STREAK } from './habits/streak';
import { createMemoryStorage } from './habits/testing/memory-storage';

async function createApp(path: string, habits: Habit[] = []) {
  const storage = createMemoryStorage();
  if (habits.length > 0) {
    saveHabits(storage, habits, new Date());
  }
  TestBed.configureTestingModule({
    imports: [App],
    providers: [provideRouter(routes), { provide: HABIT_STORAGE, useValue: storage }],
  });
  const fixture = TestBed.createComponent(App);
  await TestBed.inject(Router).navigateByUrl(path);
  await fixture.whenStable();
  return fixture;
}

function read(): Habit {
  return {
    id: 'Read',
    name: 'Read',
    createdAt: new Date().toISOString(),
    completedDates: [],
    streak: EMPTY_STREAK,
  };
}

describe('App', () => {
  afterEach(() => document.documentElement.removeAttribute('data-theme'));

  it('shows the habits page at /', async () => {
    const fixture = await createApp('/');
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-habits-page')).not.toBeNull();
    expect(compiled.querySelector('h1')?.textContent).toContain('Habits');
    expect(compiled.querySelector('app-heatmap-page')).toBeNull();
    expect(document.title).toBe('Habits');
  });

  it('shows the calendar page at /calendar', async () => {
    const fixture = await createApp('/calendar');
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('app-heatmap-page')).not.toBeNull();
    expect(compiled.querySelector('h1')?.textContent).toContain('Calendar');
    expect(document.title).toBe('Calendar');
  });

  it('sends an unknown address to the habits page', async () => {
    const fixture = await createApp('/nowhere');
    expect((fixture.nativeElement as HTMLElement).querySelector('app-habits-page')).not.toBeNull();
    expect(TestBed.inject(Router).url).toBe('/');
  });

  it('marks the current page in the nav', async () => {
    const onHabits = await createApp('/');
    const links = Array.from(
      (onHabits.nativeElement as HTMLElement).querySelectorAll('nav[aria-label="Main"] a'),
    );
    expect(links.map((link) => link.textContent?.trim())).toEqual(['Habits', 'Calendar']);
    expect(links[0].getAttribute('aria-current')).toBe('page');
    expect(links[1].hasAttribute('aria-current')).toBe(false);
    expect(links[0].classList).toContain('font-bold');
    expect(links[0].classList).toContain('bg-accent');
    expect(links[1].classList).not.toContain('font-bold');
    expect(links[1].classList).not.toContain('bg-accent');

    TestBed.resetTestingModule();
    const onCalendar = await createApp('/calendar');
    const calendarLinks = Array.from(
      (onCalendar.nativeElement as HTMLElement).querySelectorAll('nav[aria-label="Main"] a'),
    );
    expect(calendarLinks[0].hasAttribute('aria-current')).toBe(false);
    expect(calendarLinks[1].getAttribute('aria-current')).toBe('page');
    expect(calendarLinks[1].classList).toContain('font-bold');
    expect(calendarLinks[1].classList).toContain('bg-accent');
  });

  it('shows the app name and the light/dark button on both pages (AC1)', async () => {
    for (const path of ['/', '/calendar']) {
      TestBed.resetTestingModule();
      const compiled = (await createApp(path)).nativeElement as HTMLElement;
      expect(compiled.querySelector('header')?.textContent).toContain('Habit Tracker');
      expect(compiled.querySelector('header button[aria-label="Dark mode"]')).not.toBeNull();
      expect(compiled.querySelectorAll('h1')).toHaveLength(1);
    }
  });

  it('keeps the header in name, nav, switch order for the keyboard', async () => {
    const header = (await createApp('/')).nativeElement.querySelector('header') as HTMLElement;
    const order = Array.from(header.querySelectorAll('span, nav, app-theme-toggle')).map(
      (element) => element.tagName.toLowerCase(),
    );
    expect(order.indexOf('nav')).toBeGreaterThan(order.indexOf('span'));
    expect(order.indexOf('app-theme-toggle')).toBeGreaterThan(order.indexOf('nav'));
  });

  it('shows a habit checked off on the habits page on the calendar', async () => {
    const fixture = await createApp('/', [read()]);
    const compiled = fixture.nativeElement as HTMLElement;
    compiled.querySelector<HTMLInputElement>('input[type="checkbox"]')?.click();
    await fixture.whenStable();
    const links = Array.from(compiled.querySelectorAll<HTMLElement>('nav a'));
    links.find((link) => link.textContent?.trim() === 'Calendar')?.click();
    await fixture.whenStable();
    const today = TestBed.inject(HabitStore).today();
    expect(compiled.querySelector(`[data-date="${today}"]`)?.getAttribute('data-level')).toBe('3');
  });
});
